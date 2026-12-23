import { Router } from "express";
import { db } from "@workspace/db";
import { arenaSessionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  AiNotConfiguredError,
  openai,
  textToSpeech,
  speechToText,
} from "@workspace/integrations-openai-ai-server";

const router = Router();

type Message = { role: "system" | "user" | "assistant"; content: string };

type ParticipantEmotion = { id: string; emotion: string };

// ─── Generate system prompt ───────────────────────────────────────────────────

type Cast = Array<{ name: string; role: string; personality: string }>;

function buildSystemPrompt(arenaType: string, subScenario: string, scenarioContext: string, participants: Cast, customPrompt?: string) {
  const cast = participants.length
    ? `\n\nPARTICIPANTS (the user sees these people on screen, so use only them, by these exact names):\n${participants.map((p) => `- ${p.name}, ${p.role}: ${p.personality}`).join("\n")}`
    : "";
  const base = customPrompt
    ? `You are a hyper-realistic communication simulation engine.
The user has requested a CUSTOM scenario: "${customPrompt}"
Generate and play ALL participants with distinct, realistic personalities for this scenario.`
    : `You are a hyper-realistic communication simulation engine running the "${arenaType} — ${subScenario}" scenario.
SCENARIO CONTEXT: ${scenarioContext}`;

  return `${base}${cast}

SIMULATION RULES:
1. Play ALL non-user participants with distinct, fully-realised personalities
2. Start each response with an emotion reaction in [brackets]: [NAME leans forward, eyes narrowing]
3. Make pressure REAL — tension, interruptions, hard questions, silence
4. Keep each response punchy: 2-4 sentences max per character turn
5. After 6-8 user exchanges, wrap up naturally with token: <SESSION_COMPLETE>
6. NEVER break character. NEVER explain the simulation. Stay fully immersed.
7. Participants should react differently based on quality of user's response — reward good answers, push harder on weak ones

Start with an atmospheric opening scene (1-2 vivid sentences) then immediately apply pressure.`;
}

// ─── Generate custom scenario config ─────────────────────────────────────────

async function generateCustomConfig(customPrompt: string): Promise<{
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Array<{ id: string; name: string; role: string; personality: string; initials: string; color: string }>;
}> {
  const prompt = `A user wants to practice this communication scenario: "${customPrompt}"

Return a JSON object:
{
  "arenaType": "category name",
  "subScenario": "specific scenario name",
  "scenarioContext": "vivid 2-3 sentence context that will be used as simulation system prompt",
  "scene": one of: "boardroom"|"stage"|"office"|"conference"|"interview-room"|"casual"|"press-room"|"classroom"|"event-hall"|"outdoor",
  "participants": [
    { "id": "p1", "name": "Character Name", "role": "investor|interviewer|colleague|judge|audience|customer|opponent|moderator|executive|student|friend|journalist|panelist|coach", "personality": "brief trait description", "initials": "XX", "color": "#hexcolor" }
  ]
}

participants: 2-4 people appropriate for the scenario. Use realistic names.
colors: use from this set: #F97316, #3B82F6, #8B5CF6, #10B981, #EF4444, #F59E0B, #EC4899, #6366F1
Return ONLY valid JSON.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 500,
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

// ─── Score a single response for reactions ────────────────────────────────────

async function scoreResponseForReactions(
  userMessage: string,
  participantIds: string[],
): Promise<ParticipantEmotion[]> {
  const prompt = `A user said in a communication simulation: "${userMessage.slice(0, 300)}"

Rate each participant's emotional reaction. Return JSON array:
[{ "id": "${participantIds[0] ?? "p1"}", "emotion": "engaged|skeptical|confused|impressed|bored|hostile|nodding|neutral" }, ...]

Include one object per participant id: ${participantIds.join(", ")}
Base reactions on: clarity, confidence, empathy, structure, persuasion of the message.
A strong clear message → engaged/nodding/impressed. Weak/vague → skeptical/confused/bored.
Return ONLY valid JSON array.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 150,
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const arrMatch = raw.match(/\[[\s\S]*\]/);
    if (!arrMatch) throw new Error("No array");
    return JSON.parse(arrMatch[0]) as ParticipantEmotion[];
  } catch {
    return participantIds.map(id => ({ id, emotion: "neutral" }));
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

router.post("/start", async (req, res): Promise<void> => {
  const { arenaType, subScenario, scenarioContext, scene, participants, customPrompt } = req.body as {
    arenaType: string;
    subScenario: string;
    scenarioContext?: string;
    scene?: string;
    participants?: Array<{ id: string; name: string; role: string; personality: string; initials: string; color: string }>;
    customPrompt?: string;
  };

  let finalConfig = { arenaType, subScenario, scenarioContext: scenarioContext ?? "", scene: scene ?? "office", participants: participants ?? [] };

  if (customPrompt) {
    finalConfig = { ...(await generateCustomConfig(customPrompt)), };
  }

  if (!finalConfig.arenaType) { res.status(400).json({ error: "arenaType is required" }); return; }

  const systemPrompt = buildSystemPrompt(finalConfig.arenaType, finalConfig.subScenario, finalConfig.scenarioContext, finalConfig.participants, customPrompt);

  const messages: Message[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: "Start the simulation with an atmospheric opening scene, then apply pressure immediately." },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 350,
      messages,
    });
    const opening = completion.choices[0]?.message?.content ?? "The room falls silent as all eyes turn to you.";
    const sessionMessages: Message[] = [{ role: "assistant", content: opening }];

    const [session] = await db.insert(arenaSessionsTable).values({
      arenaType: finalConfig.arenaType,
      scenarioTitle: finalConfig.subScenario || finalConfig.arenaType,
      scenarioContext: systemPrompt,
      messages: sessionMessages,
    }).returning();

    res.json({
      sessionId: session.id,
      ...finalConfig,
      opening,
      messageCount: 0,
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    res.status(500).json({ error: `Failed to start: ${err instanceof Error ? err.message : "Unknown"}` });
  }
});

router.post("/:id/respond", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { userMessage, participantIds } = req.body as { userMessage: string; participantIds?: string[] };
  if (!userMessage?.trim()) { res.status(400).json({ error: "Message required" }); return; }

  const [session] = await db.select().from(arenaSessionsTable).where(eq(arenaSessionsTable.id, id)).limit(1);
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }
  if (session.isCompleted) { res.status(400).json({ error: "Session already completed" }); return; }

  const history = session.messages as Message[];
  const userMsgCount = history.filter(m => m.role === "user").length;

  const newHistory: Message[] = [
    { role: "system", content: session.scenarioContext },
    ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: userMessage },
  ];

  try {
    const [completionRes, reactionsRes] = await Promise.all([
      openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 350,
        messages: newHistory,
      }),
      participantIds?.length
        ? scoreResponseForReactions(userMessage, participantIds)
        : Promise.resolve([]),
    ]);

    const aiResponse = completionRes.choices[0]?.message?.content ?? "[Silence.]";
    const isComplete = aiResponse.includes("<SESSION_COMPLETE>") || userMsgCount >= 7;
    const cleanResponse = aiResponse.replace("<SESSION_COMPLETE>", "").trim();

    const updatedMessages: Message[] = [
      ...history,
      { role: "user", content: userMessage },
      { role: "assistant", content: cleanResponse },
    ];

    await db.update(arenaSessionsTable)
      .set({ messages: updatedMessages, isCompleted: isComplete })
      .where(eq(arenaSessionsTable.id, id));

    res.json({ response: cleanResponse, isComplete, messageCount: userMsgCount + 1, reactions: reactionsRes });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    res.status(500).json({ error: `Failed: ${err instanceof Error ? err.message : "Unknown"}` });
  }
});

router.post("/:id/score", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [session] = await db.select().from(arenaSessionsTable).where(eq(arenaSessionsTable.id, id)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }
  if (session.scores) { res.json({ scores: session.scores }); return; }

  const history = session.messages as Message[];
  const userMessages = history.filter(m => m.role === "user").map(m => m.content);

  const scoringPrompt = `Score a communication performance in the "${session.scenarioTitle}" scenario.

User responses:
${userMessages.map((m, i) => `${i + 1}. "${m}"`).join("\n")}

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
      max_completion_tokens: 700,
      messages: [{ role: "user", content: scoringPrompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const scores = jsonMatch ? JSON.parse(jsonMatch[0]) as Record<string, unknown> : null;

    if (!scores) throw new Error("The model returned no scores");
    await db.update(arenaSessionsTable).set({ scores, isCompleted: true }).where(eq(arenaSessionsTable.id, id));
    res.json({ scores });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Arena scoring failed");
    res.status(500).json({ error: "Scoring failed" });
  }
});

router.get("/sessions", async (req, res): Promise<void> => {
  const sessions = await db.select().from(arenaSessionsTable).orderBy(desc(arenaSessionsTable.createdAt)).limit(20);
  type SessionMsg = { role: string };
  res.json(sessions.map(s => ({
    id: s.id,
    arenaType: s.arenaType,
    scenarioTitle: s.scenarioTitle,
    isCompleted: s.isCompleted,
    scores: s.scores,
    messageCount: (s.messages as SessionMsg[]).filter(m => m.role === "user").length,
    createdAt: s.createdAt.toISOString(),
  })));
});

// ─── TTS: Text → Audio ────────────────────────────────────────────────────────

router.post("/speak", async (req, res) => {
  const { text, voice = "alloy" } = req.body as { text: string; voice?: string };
  if (!text) { res.status(400).json({ error: "text required" }); return; }

  const validVoices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
  const safeVoice = validVoices.includes(voice) ? voice : "alloy";

  // Strip stage direction brackets, truncate to 800 chars
  const cleanText = text.replace(/^\[([^\]]+)\]\s*/, "").trim().slice(0, 800);
  if (!cleanText) { res.status(400).json({ error: "empty text" }); return; }

  try {
    const buffer = await textToSpeech(cleanText, safeVoice as "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer");
    const audio = buffer.toString("base64");
    res.json({ audio, mimeType: "audio/wav" });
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
    res.status(500).json({ error: "Transcription failed" });
  }
});

export default router;
