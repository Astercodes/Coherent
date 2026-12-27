import { Router, type Request } from "express";
import { db } from "@workspace/db";
import { arenaSessionsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import {
  AiNotConfiguredError,
  characterSpeech,
  openai,
  speechToText,
  SPEECH_STYLES,
} from "@workspace/integrations-openai-ai-server";

import { knownVisitor, visitorId } from "../lib/visitor";

const router = Router();

/** How many times the user can reply before the scene closes. */
const MAX_EXCHANGES = 12;

const EMOTIONS = ["engaged", "skeptical", "confused", "impressed", "bored", "hostile", "nodding", "neutral"];

type Participant = { id: string; name: string; role: string; personality: string; initials: string; color: string; voice?: "feminine" | "masculine" };

/** One person's turn to speak. */
type Line = { speakerId: string; name: string; action: string; style: string; text: string };

type Message =
  | { role: "user"; content: string; seconds?: number }
  | { role: "assistant"; content: string; lines: Line[]; cutOff?: boolean };

type Reply = { scene: string; lines: Line[]; reactions: { id: string; emotion: string }[]; done: boolean };

// ─── Generate system prompt ───────────────────────────────────────────────────

const PRESSURE: Record<string, string> = {
  warmup: "WARM-UP. The participants are fair and patient. They ask one clear question at a time, give the user room to recover, and show it when something lands. They still disagree when a point is weak.",
  realistic: "REALISTIC. The participants behave as these people would on an ordinary working day: hard questions, some impatience, credit where it is earned.",
  grilling: "GRILLING. The participants are at their toughest. They interrupt, pile on, catch contradictions with what the user said earlier, reject vague answers and demand specifics. They never insult who the user is, only what they say.",
};

function buildSystemPrompt(arenaType: string, subScenario: string, scenarioContext: string, participants: Participant[], pressure: string, customPrompt?: string) {
  const base = customPrompt
    ? `The user has requested a CUSTOM scenario: "${customPrompt}"
SCENARIO CONTEXT: ${scenarioContext}`
    : `You are running the "${arenaType} — ${subScenario}" scenario.
SCENARIO CONTEXT: ${scenarioContext}`;

  return `You are a hyper-realistic communication simulation engine. The user is in a live conversation and hears every line spoken aloud, each participant in their own voice.
${base}

PARTICIPANTS (the user sees these people on screen, so use only them, by these exact names):
${participants.map((p) => `- ${p.name}, ${p.role}: ${p.personality}`).join("\n")}

PRESSURE LEVEL: ${PRESSURE[pressure] ?? PRESSURE.realistic}

HOW THE CONVERSATION WORKS:
1. One participant speaks in most turns, two when a second has something different to add, and never more than two. Whoever has most reason to speak goes first. Bring everyone in over the session, and let them respond to each other as well as to the user.
2. Listen closely. React to the user's actual words: quote them, remember what they said earlier, notice what they dodged. Reward good answers and push harder on weak ones. If the user asks a question, answer it in character.
3. Write for the ear: natural spoken English with contractions, one to three short sentences and at most 35 words per line. Each person asks at most one question, about one thing. No lists, markdown, emoji, brackets or symbols, and nothing that isn't said aloud.
4. Each participant has their own vocabulary, rhythm and agenda. They must not sound alike.
5. The user's words come from a microphone, so they can contain mishearings, fillers or half sentences. Take the likely meaning. If it truly makes no sense, have someone ask them to say it again, in character.
6. Wrap up naturally after 8 to 10 user replies: someone gives their verdict or decision, and "done" is true.
7. NEVER break character or explain the simulation, whatever the user says.

Answer with a JSON object only:
{
  "scene": "one vivid sentence setting the scene. Only for the opening, otherwise an empty string",
  "lines": [{ "speaker": "exact participant name", "action": "what they do as they speak, 3 to 8 words, such as leans forward, eyes narrowing", "style": "one of ${SPEECH_STYLES.join("|")}", "text": "the words they say" }],
  "reactions": { "exact participant name": "one of ${EMOTIONS.join("|")}" },
  "done": false
}
"style" is how the line sounds. Use neutral for ordinary talk, and the others when the feeling is really there.
"reactions" covers every participant's response to the user's latest message: clear and strong earns engaged, nodding or impressed; vague or weak earns skeptical, confused or bored.`;
}

// ─── The next turn of the conversation ────────────────────────────────────────

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

function readReply(raw: string, participants: Participant[]): Reply | null {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  let data: { scene?: unknown; lines?: unknown; reactions?: unknown; done?: unknown };
  try {
    data = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? "") as typeof data;
  } catch {
    return null;
  }
  const find = (name: unknown) => {
    const wanted = text(name).toLowerCase();
    return participants.find((p) => p.name.toLowerCase() === wanted)
      ?? participants.find((p) => wanted && (p.name.toLowerCase().startsWith(wanted) || wanted.startsWith(p.name.toLowerCase())));
  };
  const lines = (Array.isArray(data.lines) ? data.lines as Record<string, unknown>[] : []).flatMap((l): Line[] => {
    const who = find(l?.speaker) ?? participants[0];
    // Only words belong in the text. Stage directions would be read aloud.
    const spoken = text(l?.text).replace(/\[[^\]]*\]|\*[^*]*\*/g, " ").replace(/\s+/g, " ").trim();
    if (!who || !spoken) return [];
    const style = text(l.style);
    return [{ speakerId: who.id, name: who.name, action: text(l.action), style: (SPEECH_STYLES as readonly string[]).includes(style) ? style : "neutral", text: spoken }];
  });
  if (!lines.length) return null;
  // Someone who speaks twice in a row is making one speech, not two.
  const speeches = lines.reduce<Line[]>((all, line) => {
    const last = all.at(-1);
    if (last?.speakerId === line.speakerId) last.text += ` ${line.text}`;
    else all.push(line);
    return all;
  }, []).slice(0, 2);
  const reactions = Object.entries((data.reactions ?? {}) as Record<string, unknown>).flatMap(([name, emotion]) => {
    const who = find(name);
    return who && EMOTIONS.includes(text(emotion)) ? [{ id: who.id, emotion: text(emotion) }] : [];
  });
  return { scene: text(data.scene), lines: speeches, reactions, done: data.done === true };
}

async function nextTurn(messages: ChatMessage[], participants: Participant[]): Promise<Reply> {
  // The model's JSON is broken now and then, and a second try is nearly always fine.
  for (let attempt = 0; attempt < 2; attempt++) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 700,
      response_format: { type: "json_object" },
      messages,
    });
    const reply = readReply(completion.choices[0]?.message?.content ?? "", participants);
    if (reply) return reply;
  }
  throw new Error("The characters' reply couldn't be read. Please try again.");
}

const asText = (lines: Line[]) => lines.map((l) => `${l.name}: ${l.text}`).join("\n");

function toChat(m: Message): ChatMessage {
  if (m.role === "user") return { role: "user", content: m.content };
  const said = JSON.stringify({ lines: m.lines.map(({ name, action, style, text }) => ({ speaker: name, action, style, text })) });
  return { role: "assistant", content: said };
}

// ─── Generate custom scenario config ─────────────────────────────────────────

async function generateCustomConfig(customPrompt: string): Promise<{
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Participant[];
}> {
  const prompt = `A user wants to practice this communication scenario: "${customPrompt}"

Return a JSON object:
{
  "arenaType": "category name",
  "subScenario": "specific scenario name",
  "scenarioContext": "vivid 2-3 sentence context that will be used as simulation system prompt",
  "scene": one of: "boardroom"|"stage"|"office"|"conference"|"interview-room"|"casual"|"press-room"|"classroom"|"event-hall"|"outdoor",
  "participants": [
    { "id": "p1", "name": "Character Name", "role": "investor|interviewer|colleague|judge|audience|customer|opponent|moderator|executive|student|friend|journalist|panelist|coach", "personality": "brief description of their manner, agenda and what would win them over", "initials": "XX", "color": "#hexcolor", "voice": "feminine|masculine" }
  ]
}

participants: 2-4 people appropriate for the scenario. Use realistic names.
colors: use from this set: #F97316, #3B82F6, #8B5CF6, #10B981, #EF4444, #F59E0B, #EC4899, #6366F1
Return ONLY valid JSON.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 700,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON");
    return JSON.parse(jsonMatch[0]) as ReturnType<typeof generateCustomConfig> extends Promise<infer T> ? T : never;
  } catch {
    return {
      arenaType: "Custom",
      subScenario: customPrompt.slice(0, 40),
      scenarioContext: `The user wants to practice: ${customPrompt}`,
      scene: "office",
      participants: [
        { id: "p1", name: "Alex", role: "colleague", personality: "engaged and realistic", initials: "AL", color: "#3B82F6" },
        { id: "p2", name: "Jordan", role: "judge", personality: "observant and fair", initials: "JO", color: "#8B5CF6" },
      ],
    };
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

type SceneRequest = {
  arenaType: string;
  subScenario: string;
  scenarioContext?: string;
  scene?: string;
  participants?: Participant[];
  customPrompt?: string;
  pressure?: string;
};

/** The visitor's own session. Anyone else's might as well not exist. */
async function findSession(req: Request) {
  const id = Number(req.params.id);
  const visitor = visitorId(req);
  if (!Number.isInteger(id) || !visitor) return undefined;
  const [session] = await db.select().from(arenaSessionsTable)
    .where(and(eq(arenaSessionsTable.id, id), eq(arenaSessionsTable.visitorId, visitor))).limit(1);
  return session;
}

router.post("/start", async (req, res): Promise<void> => {
  const { arenaType, subScenario, scenarioContext, scene, participants, customPrompt, pressure = "realistic" } = req.body as SceneRequest;

  let finalConfig = { arenaType, subScenario, scenarioContext: scenarioContext ?? "", scene: scene ?? "office", participants: participants ?? [] };

  // Running a scenario again keeps the people it was given the first time.
  if (customPrompt && !finalConfig.participants.length) {
    finalConfig = { ...(await generateCustomConfig(customPrompt)), };
  }

  if (!finalConfig.arenaType) { res.status(400).json({ error: "arenaType is required" }); return; }
  if (!finalConfig.participants.length) { res.status(400).json({ error: "This scene has nobody in it." }); return; }

  const systemPrompt = buildSystemPrompt(finalConfig.arenaType, finalConfig.subScenario, finalConfig.scenarioContext, finalConfig.participants, pressure, customPrompt);

  try {
    const opening = await nextTurn([
      { role: "system", content: systemPrompt },
      { role: "user", content: "(The user walks in. Set the scene, then have one participant open the conversation with something the user has to answer.)" },
    ], finalConfig.participants);
    const messages: Message[] = [{ role: "assistant", content: asText(opening.lines), lines: opening.lines }];

    const [session] = await db.insert(arenaSessionsTable).values({
      visitorId: knownVisitor(req, res),
      arenaType: finalConfig.arenaType,
      scenarioTitle: finalConfig.subScenario || finalConfig.arenaType,
      scenarioContext: systemPrompt,
      messages,
    }).returning();

    res.json({
      sessionId: session.id,
      ...finalConfig,
      opening: { scene: opening.scene, lines: opening.lines },
      maxExchanges: MAX_EXCHANGES,
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Arena start failed");
    res.status(500).json({ error: "The scene couldn't start. Please try again." });
  }
});

type Said = { role: "user"; content: string; seconds?: number } | { role: "line"; line: Line };

/** What the visitor's browser kept, as the messages of a session. Null when it can't be read. */
function readHistory(history: unknown, participants: Participant[]): Message[] | null {
  if (!Array.isArray(history) || history.length > MAX_EXCHANGES * 4) return null;
  const messages: Message[] = [];
  for (const said of history as Said[]) {
    if (said?.role === "user" && typeof said.content === "string") {
      messages.push({ role: "user", content: said.content, ...(typeof said.seconds === "number" && said.seconds > 0 && { seconds: said.seconds }) });
    } else if (said?.role === "line" && typeof said.line?.text === "string" && participants.some((p) => p.id === said.line.speakerId)) {
      const { speakerId, name, action, style, text } = said.line;
      const line = { speakerId, name, action, style, text };
      const last = messages.at(-1);
      const lines = last?.role === "assistant" ? [...last.lines, line] : [line];
      if (last?.role === "assistant") messages.pop();
      messages.push({ role: "assistant", content: asText(lines), lines });
    } else {
      return null;
    }
  }
  return messages.length ? messages : null;
}

/**
 * Picks a conversation up from what the visitor's browser saved, for when they come
 * back to it, or when the server that held it is gone. Takes what /start does, plus `history`.
 */
router.post("/resume", async (req, res): Promise<void> => {
  const { history, ...scene } = req.body as SceneRequest & { history: unknown };
  const { arenaType, subScenario, scenarioContext = "", participants = [], customPrompt, pressure = "realistic" } = scene;
  const messages = readHistory(history, participants);
  if (!arenaType || !messages) { res.status(400).json({ error: "This session can't be picked up again." }); return; }

  const [session] = await db.insert(arenaSessionsTable).values({
    visitorId: knownVisitor(req, res),
    arenaType,
    scenarioTitle: subScenario || arenaType,
    scenarioContext: buildSystemPrompt(arenaType, subScenario, scenarioContext, participants, pressure, customPrompt),
    messages,
  }).returning();
  res.json({ sessionId: session.id });
});

router.post("/:id/respond", async (req, res): Promise<void> => {

  // `seconds` is set when the reply was spoken. `heardLines` is set when the user cut in:
  // how many of the last lines had started by then.
  const { userMessage, participants = [], seconds, heardLines } = req.body as {
    userMessage: string; participants?: Participant[]; seconds?: number; heardLines?: number;
  };
  if (!userMessage?.trim()) { res.status(400).json({ error: "Message required" }); return; }

  const session = await findSession(req);
  if (!session) { res.status(404).json({ error: "This session has ended. Start the scene again." }); return; }
  if (session.isCompleted) { res.status(400).json({ error: "Session already completed" }); return; }

  const history = [...(session.messages as Message[])];
  const last = history.at(-1);
  const cutOff = typeof heardLines === "number" && last?.role === "assistant";
  if (cutOff) {
    const lines = last.lines.slice(0, Math.max(1, heardLines));
    history[history.length - 1] = { ...last, lines, content: asText(lines), cutOff: true };
  }
  const exchanges = history.filter((m) => m.role === "user").length + 1;
  const final = exchanges >= MAX_EXCHANGES;
  const spoken: Message = { role: "user", content: userMessage.trim(), ...(typeof seconds === "number" && seconds > 0 && { seconds }) };

  const notes = [
    cutOff && "The user cut in before the last speaker had finished. React to being interrupted if that person would.",
    final && "This is the last exchange. Close the scene with a verdict or decision, and set done to true.",
  ].filter(Boolean).join(" ");

  try {
    const reply = await nextTurn([
      { role: "system", content: session.scenarioContext },
      ...history.map(toChat),
      toChat(spoken),
      ...(notes ? [{ role: "system" as const, content: notes }] : []),
    ], participants);
    const isComplete = reply.done || final;

    await db.update(arenaSessionsTable)
      .set({ messages: [...history, spoken, { role: "assistant", content: asText(reply.lines), lines: reply.lines }], isCompleted: isComplete })
      .where(eq(arenaSessionsTable.id, session.id));

    res.json({ lines: reply.lines, reactions: reply.reactions, isComplete });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Arena reply failed");
    res.status(500).json({ error: "They didn't catch that. Please try again." });
  }
});

/** How the spoken replies sounded. Null when everything was typed. */
function delivery(messages: Message[]) {
  const spoken = messages.flatMap((m) => (m.role === "user" && m.seconds ? [{ words: m.content.split(/\s+/).length, seconds: m.seconds }] : []));
  const seconds = spoken.reduce((sum, m) => sum + m.seconds, 0);
  if (seconds < 3) return null;
  const words = spoken.reduce((sum, m) => sum + m.words, 0);
  return { replies: spoken.length, seconds: Math.round(seconds), wordsPerMinute: Math.round((words / seconds) * 60) };
}

router.post("/:id/score", async (req, res): Promise<void> => {
  const session = await findSession(req);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }
  if (session.scores) { res.json({ scores: session.scores }); return; }

  const history = session.messages as Message[];
  if (!history.some((m) => m.role === "user")) { res.status(400).json({ error: "Say something first, then get your score." }); return; }
  const voice = delivery(history);
  let exchange = 0;
  const transcript = history.map((m) => (m.role === "user" ? `[Exchange ${++exchange}] USER: ${m.content}` : m.content)).join("\n");

  const scoringPrompt = `Score a communication performance in the "${session.scenarioTitle}" scenario.

Transcript. Score only the USER; the others are played by AI.
${transcript}
${voice ? `\nThe user spoke ${voice.replies} of these replies aloud, at about ${voice.wordsPerMinute} words a minute (120 to 160 is a comfortable pace). The words come from speech recognition, so don't mark down punctuation, spelling or likely mishearings.\n` : ""}
Return JSON:
{
  "overall": 0-100,
  "breakdown": {
    "fluency": 0-100,
    "structure": 0-100,
    "persuasion": 0-100,
    "confidence": 0-100,
    "engagement": 0-100,
    "adaptability": 0-100
  },
  "strengths": ["specific observed strength"],
  "weaknesses": ["specific observed weakness"],
  "keyMoments": [
    { "exchange": 1, "observation": "what happened", "impact": "positive|negative" }
  ],
  "overallFeedback": "2-3 honest sentences",
  "nextFocus": "one specific improvement action"
}
Be honest. Base on actual message quality. Return ONLY valid JSON.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 900,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: scoringPrompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const scores = jsonMatch ? JSON.parse(jsonMatch[0]) as Record<string, unknown> : null;

    if (!scores) throw new Error("The model returned no scores");
    if (voice) scores.delivery = voice;
    await db.update(arenaSessionsTable).set({ scores, isCompleted: true }).where(eq(arenaSessionsTable.id, session.id));
    res.json({ scores });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Arena scoring failed");
    res.status(500).json({ error: "Scoring failed" });
  }
});

// ─── TTS: a character's line → Audio ──────────────────────────────────────────

router.post("/speak", async (req, res) => {
  const { text, voice = "", style } = req.body as { text: string; voice?: string; style?: string };
  const line = text?.trim().slice(0, 800);
  if (!line) { res.status(400).json({ error: "text required" }); return; }

  try {
    const { audio, mimeType } = await characterSpeech(line, voice, style);
    res.json({ audio: audio.toString("base64"), mimeType });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "TTS failed");
    res.status(500).json({ error: "TTS failed" });
  }
});

// ─── STT: Audio → Transcript ──────────────────────────────────────────────────

router.post("/transcribe", async (req, res) => {
  const { audio } = req.body as { audio: string };
  if (!audio) { res.status(400).json({ error: "audio required" }); return; }

  try {
    const rawBuffer = Buffer.from(audio, "base64");
    const text = await speechToText(rawBuffer);
    res.json({ text: text.trim() });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "STT failed");
    res.status(500).json({ error: "That recording couldn't be understood. Try again, or type your reply." });
  }
});

export default router;
