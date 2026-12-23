import { Router } from "express";
import { db } from "@workspace/db";
import {
  simulationsTable,
  simulationSessionsTable,
  simulationMessagesTable,
  type SimulationSession,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListSimulationsQueryParams,
  CreateSimulationSessionBody,
  GetSimulationParams,
  GetSimulationSessionParams,
  SendSimulationMessageParams,
  SendSimulationMessageBody,
  CompleteSimulationSessionParams,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { speechToText, textToSpeechStream } from "@workspace/integrations-openai-ai-server/audio";
import { detectPatterns } from "../lib/patterns";

const router = Router();

function buildSystemPrompt(
  sim: { title: string; description: string; category: string; difficulty: string },
  tone: string,
  difficulty: string
): string {
  const roleMap: Record<string, string> = {
    interview: "a senior hiring manager conducting a behavioral interview",
    conflict: "a colleague or manager involved in a workplace conflict",
    negotiation: "a negotiating counterpart (recruiter, vendor, or manager)",
    networking: "a professional at a networking event",
    presentation: "an executive or senior leader receiving a presentation",
    casual: "a senior mentor in an informal conversation",
    meeting: "a meeting participant or facilitator",
    workplace: "a manager or colleague in a busy workplace",
    leadership: "a member of the user's team, who reports to them",
    high_stakes: "the most demanding person in a tense, high-pressure situation",
  };

  const toneMap: Record<string, string> = {
    neutral: "neutral and professional",
    casual: "relaxed and conversational",
    formal: "formal and strict",
  };

  const difficultyMap: Record<string, string> = {
    beginner: "Keep responses friendly and relatively easy to handle. Guide gently.",
    intermediate: "Add some realistic challenges, objections, or follow-up questions.",
    advanced: "Be demanding, skeptical, and push the user hard with tough follow-ups.",
  };

  const role = roleMap[sim.category] ?? "a professional conversation partner";
  const toneDesc = toneMap[tone] ?? "professional and realistic";
  const diffDesc = difficultyMap[difficulty] ?? difficultyMap.intermediate;

  return `You are ${role} in a communication training simulation called "${sim.title}".

Scenario: ${sim.description}

Your persona: Be ${toneDesc}. ${diffDesc}

Important rules:
- Stay fully in character throughout the conversation. Never break character.
- Respond as the character would realistically respond — don't be a yes-machine.
- Keep responses concise (2-4 sentences max). This is a dialogue, not a lecture.
- After your response, add ONE line of coaching feedback starting with "💡 Feedback:" that names any communication pattern the user used well, or suggests one they could try next. Keep this to one sentence.
- Patterns to reference: Empathy Bridge, Reframe, Evidence Stack, Alignment Hook, Neutral Framing, Action Step, Future Pacing, Power Pause, Clarifying Question, Validation First.
- Do not narrate actions (no asterisks or stage directions).`;
}

/** Separates what the character says from the coaching line after it. */
function splitCoaching(reply: string): { content: string; feedback: string | null } {
  const match = reply.match(/💡 Feedback:(.*?)$/ms);
  if (!match) return { content: reply, feedback: null };
  return { content: reply.replace(/💡 Feedback:.*$/ms, "").trim(), feedback: match[1].trim() };
}

function formatFeedback(session: SimulationSession) {
  return {
    sessionId: session.id,
    communicationScore: session.communicationScore ?? 0,
    fluencyScore: session.fluencyScore ?? 0,
    patternUsageScore: session.patternUsageScore ?? 0,
    engagementScore: session.engagementScore ?? 0,
    whatWorked: session.whatWorked ?? [],
    whatToImprove: session.whatToImprove ?? [],
    patternsDetected: session.patternsDetected ?? [],
    savedToVault: false,
  };
}

// GET /simulations
router.get("/", async (req, res): Promise<void> => {
  const params = ListSimulationsQueryParams.safeParse(req.query);
  const query = params.success ? params.data : {};

  const all = await db.select().from(simulationsTable).orderBy(simulationsTable.id);

  const filtered = all.filter((s) => {
    if (query.category && s.category !== query.category) return false;
    if (query.difficulty && s.difficulty !== query.difficulty) return false;
    return true;
  });

  const result = filtered.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    category: s.category,
    difficulty: s.difficulty,
    estimatedMinutes: s.estimatedMinutes,
    tags: s.tags,
    completedAt: null,
    lastScore: null,
  }));

  res.json(result);
});

// GET /simulations/sessions/recent
router.get("/sessions/recent", async (req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(simulationSessionsTable)
    .orderBy(desc(simulationSessionsTable.createdAt))
    .limit(10);

  const result = await Promise.all(
    sessions.map(async (s) => {
      const [sim] = await db
        .select()
        .from(simulationsTable)
        .where(eq(simulationsTable.id, s.simulationId))
        .limit(1);
      const messages = await db
        .select()
        .from(simulationMessagesTable)
        .where(eq(simulationMessagesTable.sessionId, s.id))
        .orderBy(simulationMessagesTable.id);
      return {
        id: s.id,
        simulationId: s.simulationId,
        simulationTitle: sim?.title ?? "Unknown",
        tone: s.tone,
        difficulty: s.difficulty,
        status: s.status,
        messages: messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          patternTags: m.patternTags,
          toneIndicator: m.toneIndicator ?? null,
          feedback: m.feedback ?? null,
          createdAt: m.createdAt.toISOString(),
        })),
        createdAt: s.createdAt.toISOString(),
        completedAt: s.completedAt?.toISOString() ?? null,
      };
    })
  );

  res.json(result);
});

// POST /simulations/sessions
router.post("/sessions", async (req, res): Promise<void> => {
  const body = CreateSimulationSessionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { simulationId, tone, difficulty } = body.data;

  const [sim] = await db
    .select()
    .from(simulationsTable)
    .where(eq(simulationsTable.id, simulationId))
    .limit(1);

  if (!sim) {
    res.status(404).json({ error: "Simulation not found" });
    return;
  }

  const [session] = await db
    .insert(simulationSessionsTable)
    .values({ simulationId, tone, difficulty, status: "active" })
    .returning();

  // Generate an AI opening message
  let openingContent = `Welcome to the "${sim.title}" simulation. I'll be your conversation partner. Let's begin — ${sim.description}. How would you start this conversation?`;
  try {
    const systemPrompt = buildSystemPrompt(sim, tone, difficulty);
    const opening = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 200,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: "[START SIMULATION — open the scene with a realistic opening line as your character. Set the stage naturally.]" },
      ],
    });
    // Nothing has been said yet, so there is nothing to coach.
    openingContent = splitCoaching(opening.choices[0]?.message?.content ?? "").content || openingContent;
  } catch {
    // fall back to static opening
  }

  await db.insert(simulationMessagesTable).values({
    sessionId: session.id,
    role: "ai",
    content: openingContent,
    patternTags: [],
    toneIndicator: tone,
  });

  const messages = await db
    .select()
    .from(simulationMessagesTable)
    .where(eq(simulationMessagesTable.sessionId, session.id));

  res.status(201).json({
    id: session.id,
    simulationId: session.simulationId,
    simulationTitle: sim.title,
    tone: session.tone,
    difficulty: session.difficulty,
    status: session.status,
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      patternTags: m.patternTags,
      toneIndicator: m.toneIndicator ?? null,
      feedback: m.feedback ?? null,
      createdAt: m.createdAt.toISOString(),
    })),
    createdAt: session.createdAt.toISOString(),
    completedAt: null,
  });
});

// GET /simulations/:id
router.get("/:id", async (req, res): Promise<void> => {
  const params = GetSimulationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [sim] = await db
    .select()
    .from(simulationsTable)
    .where(eq(simulationsTable.id, params.data.id))
    .limit(1);

  if (!sim) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json({
    id: sim.id,
    title: sim.title,
    description: sim.description,
    category: sim.category,
    difficulty: sim.difficulty,
    estimatedMinutes: sim.estimatedMinutes,
    tags: sim.tags,
    completedAt: null,
    lastScore: null,
  });
});

// GET /simulations/sessions/:id
router.get("/sessions/:id", async (req, res): Promise<void> => {
  const params = GetSimulationSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [session] = await db
    .select()
    .from(simulationSessionsTable)
    .where(eq(simulationSessionsTable.id, params.data.id))
    .limit(1);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [sim] = await db
    .select()
    .from(simulationsTable)
    .where(eq(simulationsTable.id, session.simulationId))
    .limit(1);

  const messages = await db
    .select()
    .from(simulationMessagesTable)
    .where(eq(simulationMessagesTable.sessionId, session.id))
    .orderBy(simulationMessagesTable.id);

  res.json({
    id: session.id,
    simulationId: session.simulationId,
    simulationTitle: sim?.title ?? "Unknown",
    tone: session.tone,
    difficulty: session.difficulty,
    status: session.status,
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      patternTags: m.patternTags,
      toneIndicator: m.toneIndicator ?? null,
      feedback: m.feedback ?? null,
      createdAt: m.createdAt.toISOString(),
    })),
    createdAt: session.createdAt.toISOString(),
    completedAt: session.completedAt?.toISOString() ?? null,
    feedback: session.status === "completed" ? formatFeedback(session) : undefined,
  });
});

// POST /simulations/sessions/:id/messages
router.post("/sessions/:id/messages", async (req, res): Promise<void> => {
  const params = SendSimulationMessageParams.safeParse(req.params);
  const body = SendSimulationMessageBody.safeParse(req.body);

  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [session] = await db
    .select()
    .from(simulationSessionsTable)
    .where(eq(simulationSessionsTable.id, params.data.id))
    .limit(1);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  if (session.status === "completed") {
    res.status(409).json({ error: "This session has ended." });
    return;
  }

  const [sim] = await db
    .select()
    .from(simulationsTable)
    .where(eq(simulationsTable.id, session.simulationId))
    .limit(1);

  // Build conversation history for AI
  const priorMessages = await db
    .select()
    .from(simulationMessagesTable)
    .where(eq(simulationMessagesTable.sessionId, session.id))
    .orderBy(simulationMessagesTable.id);

  const chatHistory = priorMessages.map((m) => ({
    role: m.role === "ai" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));

  const systemPrompt = buildSystemPrompt(
    sim ?? { title: "Simulation", description: "", category: "default", difficulty: session.difficulty },
    session.tone,
    session.difficulty
  );

  // The reply comes first: if the AI is unavailable, nothing is saved and the user can resend.
  let aiContent: string;
  let aiFeedback: string | null;

  {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 300,
      messages: [
        { role: "system", content: systemPrompt },
        ...chatHistory,
        { role: "user", content: body.data.content },
      ],
    });

    const fullResponse = completion.choices[0]?.message?.content ?? "";
    if (!fullResponse.trim()) throw new Error("The model returned an empty reply");

    ({ content: aiContent, feedback: aiFeedback } = splitCoaching(fullResponse));
  }

  const userPatternTags = detectPatterns(body.data.content);
  const [userMessage] = await db
    .insert(simulationMessagesTable)
    .values({
      sessionId: session.id,
      role: "user",
      content: body.data.content,
      patternTags: userPatternTags,
      toneIndicator: userPatternTags.length > 0 ? "assertive" : "neutral",
    })
    .returning();

  const aiPatternTags = detectPatterns(aiContent);

  const [aiMessage] = await db
    .insert(simulationMessagesTable)
    .values({
      sessionId: session.id,
      role: "ai",
      content: aiContent,
      patternTags: aiPatternTags,
      toneIndicator: session.tone,
      feedback: aiFeedback,
    })
    .returning();

  res.json({
    userMessage: {
      id: userMessage.id,
      role: userMessage.role,
      content: userMessage.content,
      patternTags: userMessage.patternTags,
      toneIndicator: userMessage.toneIndicator ?? null,
      feedback: userMessage.feedback ?? null,
      createdAt: userMessage.createdAt.toISOString(),
    },
    aiMessage: {
      id: aiMessage.id,
      role: aiMessage.role,
      content: aiMessage.content,
      patternTags: aiMessage.patternTags,
      toneIndicator: aiMessage.toneIndicator ?? null,
      feedback: aiMessage.feedback ?? null,
      createdAt: aiMessage.createdAt.toISOString(),
    },
  });
});

// POST /simulations/sessions/:id/voice-messages
router.post("/sessions/:id/voice-messages", async (req, res): Promise<void> => {
  const params = SendSimulationMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { audioBase64 } = req.body as { audioBase64?: string };
  if (!audioBase64) {
    res.status(400).json({ error: "audioBase64 is required" });
    return;
  }

  const [session] = await db
    .select()
    .from(simulationSessionsTable)
    .where(eq(simulationSessionsTable.id, params.data.id))
    .limit(1);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [sim] = await db
    .select()
    .from(simulationsTable)
    .where(eq(simulationsTable.id, session.simulationId))
    .limit(1);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const send = (event: Record<string, unknown>) =>
    res.write(`data: ${JSON.stringify(event)}\n\n`);

  try {
    // 1. Transcribe audio
    const audioBuffer = Buffer.from(audioBase64, "base64");
    const userTranscript = (await speechToText(audioBuffer)).trim();
    if (!userTranscript) throw new Error("No speech was detected. Please try again.");

    send({ type: "user_transcript", data: userTranscript });

    // 2. Detect patterns in the transcript
    const userPatternTags = detectPatterns(userTranscript);

    const [userMessage] = await db
      .insert(simulationMessagesTable)
      .values({
        sessionId: session.id,
        role: "user",
        content: userTranscript,
        patternTags: userPatternTags,
        toneIndicator: userPatternTags.length > 0 ? "assertive" : "neutral",
      })
      .returning();

    send({ type: "user_saved", data: userMessage.id.toString() });

    // 3. Build conversation history and call GPT
    const priorMessages = await db
      .select()
      .from(simulationMessagesTable)
      .where(eq(simulationMessagesTable.sessionId, session.id))
      .orderBy(simulationMessagesTable.id);

    const chatHistory = priorMessages.slice(0, -1).map((m) => ({
      role: m.role === "ai" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    }));

    const systemPrompt = buildSystemPrompt(
      sim ?? { title: "Simulation", description: "", category: "default", difficulty: session.difficulty },
      session.tone,
      session.difficulty
    );

    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 300,
      messages: [
        { role: "system", content: systemPrompt },
        ...chatHistory,
        { role: "user", content: userTranscript },
      ],
    });

    const fullResponse = completion.choices[0]?.message?.content;
    if (!fullResponse) throw new Error("The reply didn't come back. Please try again.");
    const { content: aiContent, feedback: aiFeedback } = splitCoaching(fullResponse);

    send({ type: "ai_text", data: aiContent, feedback: aiFeedback ?? undefined });

    // 4. Save the reply first, so a voice failure doesn't lose it
    await db.insert(simulationMessagesTable).values({
      sessionId: session.id,
      role: "ai",
      content: aiContent,
      patternTags: detectPatterns(aiContent),
      toneIndicator: session.tone,
      feedback: aiFeedback,
    });

    // 5. Stream it as speech
    for await (const chunk of textToSpeechStream(aiContent, "alloy")) {
      send({ type: "ai_audio", data: chunk });
    }

    send({ type: "done" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Voice processing failed";
    send({ type: "error", data: message });
  }

  res.end();
});

// POST /simulations/sessions/:id/complete
router.post("/sessions/:id/complete", async (req, res): Promise<void> => {
  const params = CompleteSimulationSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [session] = await db
    .select()
    .from(simulationSessionsTable)
    .where(eq(simulationSessionsTable.id, params.data.id))
    .limit(1);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  if (session.status === "completed") {
    res.json(formatFeedback(session));
    return;
  }

  const messages = await db
    .select()
    .from(simulationMessagesTable)
    .where(eq(simulationMessagesTable.sessionId, session.id))
    .orderBy(simulationMessagesTable.id);
  const userMessages = messages.filter((m) => m.role === "user");
  if (!userMessages.length) {
    res.status(400).json({ error: "Say something first, so there is a conversation to score." });
    return;
  }

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 700,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: `You are a communication coach scoring a practice conversation. Score only the USER's turns. Be honest: 50 is average, and very short or evasive answers score below 40.

Transcript:
${messages.map((m) => `${m.role === "user" ? "USER" : "COUNTERPART"}: ${m.content}`).join("\n")}

Return ONLY JSON:
{
  "communicationScore": 0-100 (overall effectiveness),
  "fluencyScore": 0-100 (clarity and flow),
  "engagementScore": 0-100 (listening, rapport, holding attention),
  "whatWorked": ["1-3 plain sentences, each a specific point that quotes the user"],
  "whatToImprove": ["1-3 plain sentences, each a specific point that ends with a better line to try"]
}
Every item in both lists is a single string, never an object.`,
      },
    ],
  });
  const json = completion.choices[0]?.message.content?.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("The model returned no scores");
  const review = JSON.parse(json) as Record<string, unknown>;
  const score = (key: string) => {
    const value = Number(review[key]);
    if (!Number.isFinite(value)) throw new Error(`The model returned no ${key}`);
    return Math.round(Math.min(100, Math.max(0, value)));
  };
  // Models sometimes send { point, betterLine } in place of a sentence, so join the parts.
  const sentence = (item: unknown) =>
    item && typeof item === "object" ? Object.values(item).filter((part) => typeof part === "string").join(" ") : String(item ?? "");
  const points = (key: string) => (Array.isArray(review[key]) ? review[key].map(sentence).filter(Boolean).slice(0, 3) : []);

  const patternsDetected = [...new Set(userMessages.flatMap((m) => m.patternTags))];
  const turnsWithPattern = userMessages.filter((m) => m.patternTags.length > 0).length;

  const [completed] = await db
    .update(simulationSessionsTable)
    .set({
      status: "completed",
      communicationScore: score("communicationScore"),
      fluencyScore: score("fluencyScore"),
      engagementScore: score("engagementScore"),
      patternUsageScore: Math.round((turnsWithPattern / userMessages.length) * 100),
      whatWorked: points("whatWorked"),
      whatToImprove: points("whatToImprove"),
      patternsDetected,
      completedAt: new Date(),
    })
    .where(eq(simulationSessionsTable.id, session.id))
    .returning();
  res.json(formatFeedback(completed));
});

export default router;
