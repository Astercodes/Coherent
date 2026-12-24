import { Router } from "express";
import { db } from "@workspace/db";
import {
  observatorySessionsTable,
  observatoryMinedItemsTable,
  observatoryNotesTable,
  observatoryLabEntriesTable,
  observatoryConceptsTable,
  observatoryWisdomTable,
  observatoryMetricsTable,
  vaultItemsTable,
} from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { AiNotConfiguredError, openai } from "@workspace/integrations-openai-ai-server";

import { fileUrl, deleteFileIfUnused, findFile, readFile } from "../lib/files";
import { extractText, extensionOf } from "../lib/extract-text";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatSession(s: typeof observatorySessionsTable.$inferSelect) {
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    sourceType: s.sourceType,
    sourceUrl: s.sourceUrl,
    sourceText: s.sourceText,
    sourceFileName: s.sourceFileName,
    lastPosition: s.lastPosition,
    activeLayer: s.activeLayer,
    status: s.status,
    minedCount: s.minedCount,
    notesCount: s.notesCount,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

function formatMined(m: typeof observatoryMinedItemsTable.$inferSelect) {
  return {
    id: m.id,
    sessionId: m.sessionId,
    type: m.type,
    name: m.name,
    content: m.content,
    explanation: m.explanation,
    formula: m.formula,
    examples: m.examples,
    practicePrompt: m.practicePrompt,
    timestampSeconds: m.timestampSeconds,
    vaultItemId: m.vaultItemId,
    isAutoDetected: m.isAutoDetected,
    category: m.category,
    secondaryTags: m.secondaryTags,
    createdAt: m.createdAt,
  };
}

function formatNote(n: typeof observatoryNotesTable.$inferSelect) {
  return {
    id: n.id,
    sessionId: n.sessionId,
    content: n.content,
    timestampSeconds: n.timestampSeconds,
    createdAt: n.createdAt,
  };
}

async function upsertMetric(sessionId: number, updates: Partial<{
  observationScore: number;
  reflectionDepth: number;
  conceptMastery: number;
  criticalThinking: number;
  connectionScore: number;
  curiosityIndex: number;
  mentalFlexibility: number;
  retentionScore: number;
  creationScore: number;
  wisdomScore: number;
}>) {
  const setClause: Record<string, unknown> = { updatedAt: new Date() };
  for (const [key, val] of Object.entries(updates)) {
    if (val !== undefined) {
      setClause[key] = val;
    }
  }
  await db.insert(observatoryMetricsTable)
    .values({ sessionId, ...updates })
    .onConflictDoUpdate({
      target: observatoryMetricsTable.sessionId,
      set: setClause,
    });
}

function parseGptJson<T>(content: string): T {
  const clean = content.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) return {} as T;
  return JSON.parse(match[0]) as T;
}

// ─── File Upload → Create Session ─────────────────────────────────────────────

router.post("/upload", async (req, res): Promise<void> => {
  const { fileId, title } = req.body as { fileId?: unknown; title?: unknown };
  const file = await findFile(fileId);
  const data = file && (await readFile(file));
  if (!file || !data) { res.status(400).json({ error: "No file uploaded" }); return; }

  let text: string | null;
  try {
    text = await extractText(file.name, data);
  } catch (err) {
    req.log.warn({ err }, "Text extraction failed");
    text = "";
  }
  if (text === null) { res.status(400).json({ error: "Unsupported file type. Upload PDF, DOCX, or TXT." }); return; }

  // Only a PDF is shown as a file. For the rest, the extracted text is the source.
  const url = extensionOf(file.name) === "pdf" ? fileUrl(file) : null;
  if (!url && !text) { res.status(400).json({ error: "That file couldn't be read. Try pasting the text." }); return; }

  const [session] = await db.insert(observatorySessionsTable).values({
    title: (typeof title === "string" && title.trim()) || file.name,
    description: "",
    sourceType: "file",
    sourceUrl: url,
    sourceText: text || null,
    sourceFileName: file.name,
  }).returning();
  if (!url) await deleteFileIfUnused(fileUrl(file));

  res.status(201).json({ session: formatSession(session), extractedText: text, fileUrl: url });
});

// ─── Sessions ─────────────────────────────────────────────────────────────────

router.get("/sessions", async (_req, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(observatorySessionsTable)
    .orderBy(desc(observatorySessionsTable.updatedAt));
  res.json(sessions.map(formatSession));
});

router.post("/sessions", async (req, res): Promise<void> => {
  const { title, description, sourceType, sourceUrl, sourceText, sourceFileName } =
    req.body as Record<string, string | undefined>;

  if (!title?.trim()) { res.status(400).json({ error: "title is required" }); return; }
  const validSourceTypes = ["video", "audio", "text", "file"] as const;
  if (!validSourceTypes.includes(sourceType as typeof validSourceTypes[number])) {
    res.status(400).json({ error: "Invalid sourceType" }); return;
  }

  const [session] = await db.insert(observatorySessionsTable).values({
    title: title.trim(),
    description: description?.trim() ?? "",
    sourceType: sourceType as typeof validSourceTypes[number],
    sourceUrl: sourceUrl?.trim() || null,
    sourceText: sourceText?.trim() || null,
    sourceFileName: sourceFileName?.trim() || null,
  }).returning();

  res.status(201).json(formatSession(session));
});

router.get("/sessions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, id)).limit(1);
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  const [mined, notes] = await Promise.all([
    db.select().from(observatoryMinedItemsTable)
      .where(eq(observatoryMinedItemsTable.sessionId, id))
      .orderBy(desc(observatoryMinedItemsTable.createdAt)),
    db.select().from(observatoryNotesTable)
      .where(eq(observatoryNotesTable.sessionId, id))
      .orderBy(desc(observatoryNotesTable.createdAt)),
  ]);

  res.json({
    ...formatSession(session),
    minedItems: mined.map(formatMined),
    notes: notes.map(formatNote),
  });
});

router.patch("/sessions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const body = req.body as Record<string, unknown>;
  const updates: Partial<{
    lastPosition: number;
    activeLayer: "raw" | "patterns" | "phrases" | "structures" | "tone";
    status: "active" | "completed" | "archived";
    title: string;
    description: string;
    updatedAt: Date;
  }> = { updatedAt: new Date() };

  if (typeof body.lastPosition === "number") updates.lastPosition = body.lastPosition;
  if (typeof body.title === "string") updates.title = body.title;
  if (typeof body.description === "string") updates.description = body.description;
  const validLayers = ["raw", "patterns", "phrases", "structures", "tone"] as const;
  if (validLayers.includes(body.activeLayer as typeof validLayers[number])) {
    updates.activeLayer = body.activeLayer as typeof validLayers[number];
  }
  const validStatuses = ["active", "completed", "archived"] as const;
  if (validStatuses.includes(body.status as typeof validStatuses[number])) {
    updates.status = body.status as typeof validStatuses[number];
  }

  const [updated] = await db.update(observatorySessionsTable)
    .set(updates)
    .where(eq(observatorySessionsTable.id, id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(formatSession(updated));
});

router.delete("/sessions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [deleted] = await db.delete(observatorySessionsTable).where(eq(observatorySessionsTable.id, id)).returning();
  await deleteFileIfUnused(deleted?.sourceUrl);
  res.status(204).send();
});

// ─── Mining ───────────────────────────────────────────────────────────────────

router.post("/sessions/:id/mine", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { text, timestampSeconds, sessionContext } = req.body as {
    text?: string;
    timestampSeconds?: number;
    sessionContext?: string;
  };

  if (!text?.trim()) { res.status(400).json({ error: "text is required" }); return; }

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  const prompt = `You are a communication intelligence analyst. A user studying communication patterns highlighted this text:

"${text}"

Session context: ${sessionContext ?? session.title}

Extract key communication intelligence. Return a JSON object:
{
  "items": [
    {
      "type": "pattern|phrase|connector|structure|tone_shift|vocabulary",
      "name": "short memorable name (3-5 words)",
      "content": "what this element is and does (1-2 sentences)",
      "formula": "formula notation or empty string",
      "explanation": "why this works psychologically (2-3 sentences)",
      "examples": ["example 1", "example 2", "example 3"],
      "practicePrompt": "specific practice challenge",
      "category": "interview|workplace|leadership|conflict|negotiation|networking|casual|high_stakes",
      "secondaryTags": ["tag1", "tag2"],
      "tone": "formal|semi-formal|informal"
    }
  ]
}

Rules:
- Extract 2-4 high-value items, prefer different types
- Be specific to the actual text highlighted
- secondaryTags: pick from: empathy, persuasion, assertiveness, storytelling, clarity, confidence, diplomacy, strategy, reframing, rapport, transition, structure, tone, impact
- Return ONLY the JSON object, no markdown`;

  type ExtractedItem = {
    type: string; name: string; content: string; formula: string;
    explanation: string; examples: string[]; practicePrompt: string;
    category: string; secondaryTags: string[]; tone: string;
  };

  let extractedItems: ExtractedItem[] = [];

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 3000,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = (completion.choices[0]?.message?.content ?? "")
      .replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const objMatch = raw.match(/\{[\s\S]*\}/);
    if (objMatch) {
      const parsed = JSON.parse(objMatch[0]) as { items?: ExtractedItem[] };
      extractedItems = Array.isArray(parsed.items) ? parsed.items : [];
    }
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Observatory mine GPT failed");
    res.status(502).json({ error: "The analysis didn't come back. Try that highlight again." });
    return;
  }

  const savedMinedItems = [];
  for (const item of extractedItems) {
    const validVaultTypes = ["pattern","vocabulary","template","phrase","connector","structure","tone_shift"] as const;
    const vaultType = validVaultTypes.includes(item.type as typeof validVaultTypes[number])
      ? item.type as typeof validVaultTypes[number]
      : "phrase";

    const [vaultItem] = await db.insert(vaultItemsTable).values({
      type: vaultType,
      name: item.name,
      content: item.content,
      formula: item.formula ?? "",
      explanation: item.explanation ?? "",
      examples: item.examples ?? [],
      practicePrompt: item.practicePrompt ?? "",
      category: item.category ?? "workplace",
      secondaryTags: item.secondaryTags ?? [],
      tone: item.tone ?? "semi-formal",
    }).returning();

    const [minedItem] = await db.insert(observatoryMinedItemsTable).values({
      sessionId,
      type: item.type,
      name: item.name,
      content: item.content,
      explanation: item.explanation ?? "",
      formula: item.formula ?? "",
      examples: item.examples ?? [],
      practicePrompt: item.practicePrompt ?? "",
      timestampSeconds: typeof timestampSeconds === "number" ? timestampSeconds : null,
      vaultItemId: vaultItem.id,
      isAutoDetected: false,
      category: item.category ?? "workplace",
      secondaryTags: item.secondaryTags ?? [],
    }).returning();

    savedMinedItems.push(formatMined(minedItem));
  }

  await db.update(observatorySessionsTable)
    .set({
      minedCount: sql`${observatorySessionsTable.minedCount} + ${savedMinedItems.length}`,
      updatedAt: new Date(),
    })
    .where(eq(observatorySessionsTable.id, sessionId));

  res.status(201).json({ mined: savedMinedItems, savedToVault: savedMinedItems.length });
});

router.delete("/sessions/:id/mined/:minedId", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  const minedId = parseInt(req.params.minedId, 10);
  if (isNaN(sessionId) || isNaN(minedId)) { res.status(400).json({ error: "Invalid ids" }); return; }

  await db.delete(observatoryMinedItemsTable).where(eq(observatoryMinedItemsTable.id, minedId));
  await db.update(observatorySessionsTable)
    .set({
      minedCount: sql`GREATEST(${observatorySessionsTable.minedCount} - 1, 0)`,
      updatedAt: new Date(),
    })
    .where(eq(observatorySessionsTable.id, sessionId));

  res.status(204).send();
});

// ─── Auto-detect ──────────────────────────────────────────────────────────────

router.post("/sessions/:id/auto-detect", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { text } = req.body as { text?: string };
  if (!text || text.length < 50) { res.status(400).json({ error: "Text too short" }); return; }

  const prompt = `Scan this text and identify 4-6 of the most powerful communication moments worth studying.

Text: "${text.slice(0, 1500)}"

Return ONLY this JSON:
{
  "highlights": [
    {
      "text": "exact short quote (under 15 words)",
      "type": "pattern|phrase|connector|structure|tone_shift",
      "reason": "why this is powerful (1 sentence)"
    }
  ]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1000,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = (completion.choices[0]?.message?.content ?? "")
      .replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const objMatch = raw.match(/\{[\s\S]*\}/);
    if (!objMatch) { res.json({ highlights: [] }); return; }
    const parsed = JSON.parse(objMatch[0]) as { highlights: Array<{ text: string; type: string; reason: string }> };
    res.json({ highlights: parsed.highlights ?? [] });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Highlight scan failed");
    res.status(502).json({ error: "The scan didn't come back. Try again." });
  }
});

// ─── Notes ────────────────────────────────────────────────────────────────────

router.post("/sessions/:id/notes", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { content, timestampSeconds } = req.body as { content?: string; timestampSeconds?: number };
  if (!content?.trim()) { res.status(400).json({ error: "content is required" }); return; }

  const [note] = await db.insert(observatoryNotesTable).values({
    sessionId,
    content: content.trim(),
    timestampSeconds: typeof timestampSeconds === "number" ? timestampSeconds : null,
  }).returning();

  await db.update(observatorySessionsTable)
    .set({
      notesCount: sql`${observatorySessionsTable.notesCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(observatorySessionsTable.id, sessionId));

  res.status(201).json(formatNote(note));
});

router.delete("/sessions/:id/notes/:noteId", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  const noteId = parseInt(req.params.noteId, 10);
  if (isNaN(sessionId) || isNaN(noteId)) { res.status(400).json({ error: "Invalid ids" }); return; }

  await db.delete(observatoryNotesTable).where(eq(observatoryNotesTable.id, noteId));
  await db.update(observatorySessionsTable)
    .set({
      notesCount: sql`GREATEST(${observatorySessionsTable.notesCount} - 1, 0)`,
      updatedAt: new Date(),
    })
    .where(eq(observatorySessionsTable.id, sessionId));

  res.status(204).send();
});

// ─── Lab Entries ──────────────────────────────────────────────────────────────

router.get("/sessions/:id/labs", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const entries = await db.select().from(observatoryLabEntriesTable)
    .where(eq(observatoryLabEntriesTable.sessionId, sessionId))
    .orderBy(desc(observatoryLabEntriesTable.createdAt));
  res.json(entries);
});

// ─── Observation Lab ──────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/observation", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, prompt, response: userResponse, context } = req.body as {
    action: string; prompt?: string; response?: string; context?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "generate_questions") {
    const content = context?.trim() || session.sourceText || session.title;
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1000,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `Generate 5 deep observation questions for someone studying this content. Questions should surface hidden patterns, unstated assumptions, missing evidence, and emotional transitions — things most readers miss.

Content: "${content?.slice(0, 1500) ?? ""}"

Return ONLY JSON: { "questions": ["q1","q2","q3","q4","q5"] }` }],
    });
    const parsed = parseGptJson<{ questions?: string[] }>(completion.choices[0]?.message?.content ?? "");
    res.json({ questions: parsed.questions ?? [] });
    return;
  }

  if (action === "save") {
    const [entry] = await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "observation",
      prompt: prompt ?? "", response: userResponse ?? "",
    }).returning();

    await upsertMetric(sessionId, {
      observationScore: Math.min((session.minedCount + 1) * 12, 100),
      curiosityIndex: 15,
    });

    res.json(entry);
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Reflection Lab ───────────────────────────────────────────────────────────

const REFLECTION_PROMPTS = [
  "What stood out most to you in this content — and what was your initial emotional or intellectual reaction?",
  "Why did it stand out? What about it resonated with, challenged, or unsettled your existing beliefs?",
  "Which specific belief, assumption, or mental model of yours changed — or was strongly confirmed — by engaging with this?",
  "How will this insight concretely influence a future decision, conversation, or action you take?",
  "What questions remain unresolved for you? What would you need to explore to answer them?",
];

router.post("/sessions/:id/labs/reflection", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, level, response: userResponse } = req.body as {
    action: string; level?: number; response?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "get_prompt") {
    const lvl = Math.min(Math.max((level ?? 1) - 1, 0), 4);
    res.json({ prompt: REFLECTION_PROMPTS[lvl], level: lvl + 1, total: 5 });
    return;
  }

  if (action === "save") {
    const currentLevel = level ?? 1;
    const [entry] = await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "reflection",
      prompt: REFLECTION_PROMPTS[Math.min(currentLevel - 1, 4)],
      response: userResponse ?? "",
      metadata: { level: currentLevel },
    }).returning();

    await upsertMetric(sessionId, {
      reflectionDepth: Math.min(currentLevel * 20, 100),
      curiosityIndex: Math.min(currentLevel * 10, 100),
    });

    const nextLevel = currentLevel + 1;
    const hasNext = nextLevel <= 5;
    res.json({
      entry,
      nextPrompt: hasNext ? REFLECTION_PROMPTS[nextLevel - 1] : null,
      nextLevel: hasNext ? nextLevel : null,
      completed: !hasNext,
    });
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Socratic Lab ─────────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/socratic", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, statement, prompt, response: userResponse } = req.body as {
    action: string; statement?: string; prompt?: string; response?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "challenge" && statement) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 800,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `You are Socrates. The student claims: "${statement}"

Generate 4 probing Socratic questions that challenge hidden assumptions, surface counterexamples, reveal definitional gaps, and force deeper thinking. Be intellectually relentless but not hostile.

Return ONLY JSON: { "challenges": ["q1","q2","q3","q4"] }` }],
    });
    const parsed = parseGptJson<{ challenges?: string[] }>(completion.choices[0]?.message?.content ?? "");

    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "socratic",
      prompt: statement, response: "", aiResponse: JSON.stringify(parsed.challenges ?? []),
    });

    await upsertMetric(sessionId, {
      criticalThinking: 25,
      mentalFlexibility: 15,
    });

    res.json({ challenges: parsed.challenges ?? [] });
    return;
  }

  if (action === "save") {
    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "socratic",
      prompt: prompt ?? "", response: userResponse ?? "",
    });
    await upsertMetric(sessionId, { criticalThinking: 40 });
    res.json({ ok: true });
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Concept Lab ──────────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/concept", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { context } = req.body as { context?: string };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  const content = context?.trim() || session.sourceText || session.title;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 2000,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: `Extract 4-6 key concepts from this content. Each concept should be clearly defined with examples, connections to related ideas, and practice questions.

Content: "${content?.slice(0, 2000) ?? ""}"

Return ONLY JSON:
{
  "concepts": [
    {
      "name": "Concept Name",
      "definition": "Clear 1-2 sentence definition",
      "examples": ["example 1", "example 2"],
      "connections": ["related concept A", "related concept B"],
      "practiceQuestions": ["How would you apply this to...?", "What happens when...?"]
    }
  ]
}` }],
  });

  type ConceptRaw = { name: string; definition: string; examples: string[]; connections: string[]; practiceQuestions: string[] };
  const parsed = parseGptJson<{ concepts?: ConceptRaw[] }>(completion.choices[0]?.message?.content ?? "");
  const concepts = parsed.concepts ?? [];

  const savedConcepts = [];
  for (const c of concepts) {
    const [saved] = await db.insert(observatoryConceptsTable).values({
      sessionId,
      name: c.name,
      definition: c.definition ?? "",
      examples: c.examples ?? [],
      connections: c.connections ?? [],
      practiceQuestions: c.practiceQuestions ?? [],
    }).returning();
    savedConcepts.push(saved);
  }

  await upsertMetric(sessionId, { conceptMastery: Math.min(concepts.length * 15, 100) });

  res.json({ concepts: savedConcepts });
});

router.get("/sessions/:id/concepts", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const concepts = await db.select().from(observatoryConceptsTable)
    .where(eq(observatoryConceptsTable.sessionId, sessionId))
    .orderBy(desc(observatoryConceptsTable.createdAt));
  res.json(concepts);
});

// ─── Connection Lab ───────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/connection", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { connections } = req.body as { connections?: string };
  if (!connections?.trim()) { res.status(400).json({ error: "connections required" }); return; }

  const [entry] = await db.insert(observatoryLabEntriesTable).values({
    sessionId, labType: "connection",
    prompt: "How does this connect to other knowledge?",
    response: connections,
  }).returning();

  await upsertMetric(sessionId, { connectionScore: 35 });
  res.json(entry);
});

// ─── Challenge Lab ────────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/challenge", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, challenge, response: userResponse, context } = req.body as {
    action: string; challenge?: string; response?: string; context?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "generate") {
    const content = context?.trim() || session.sourceText || session.title;
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `Create 3 thinking challenges based on this content — easy, medium, and hard. These are real-world application scenarios requiring genuine intellectual effort, NOT knowledge quizzes.

Content: "${content?.slice(0, 1500) ?? ""}"

Return ONLY JSON:
{
  "challenges": [
    { "level": "easy", "title": "...", "scenario": "Apply this to: [specific scenario with context and constraints]" },
    { "level": "medium", "title": "...", "scenario": "..." },
    { "level": "hard", "title": "...", "scenario": "..." }
  ]
}` }],
    });
    type ChallengeRaw = { level: string; title: string; scenario: string };
    const parsed = parseGptJson<{ challenges?: ChallengeRaw[] }>(completion.choices[0]?.message?.content ?? "");
    res.json({ challenges: parsed.challenges ?? [] });
    return;
  }

  if (action === "evaluate" && challenge && userResponse) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 500,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `Evaluate this response to a thinking challenge. Score the depth, originality, and practical application.

Challenge: "${challenge}"
Response: "${userResponse}"

Return ONLY JSON: { "score": 75, "feedback": "...", "strengths": "...", "gaps": "..." }` }],
    });
    type EvalRaw = { score?: number; feedback?: string; strengths?: string; gaps?: string };
    const parsed = parseGptJson<EvalRaw>(completion.choices[0]?.message?.content ?? "");

    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "challenge",
      prompt: challenge, response: userResponse,
      aiResponse: parsed.feedback ?? "", score: parsed.score,
    });

    await upsertMetric(sessionId, {
      criticalThinking: Math.min((parsed.score ?? 50) + 10, 100),
    });

    res.json(parsed);
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Reconstruction Lab ───────────────────────────────────────────────────────

router.post("/sessions/:id/labs/reconstruct", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { reconstruction, context } = req.body as { reconstruction?: string; context?: string };
  if (!reconstruction?.trim()) { res.status(400).json({ error: "reconstruction required" }); return; }

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  const content = context?.trim() || session.sourceText || session.title;
  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 800,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: `The user studied this content and reconstructed it from memory without looking.

Original: "${content?.slice(0, 1500) ?? ""}"
Reconstruction: "${reconstruction}"

Evaluate recall accuracy and conceptual understanding. Be encouraging but precise.
Return ONLY JSON: { "score": 75, "accuracy": "...", "missed": ["key idea 1", "key idea 2"], "captured": "...", "nextStep": "..." }` }],
  });

  type ReconRaw = { score?: number; accuracy?: string; missed?: string[]; captured?: string; nextStep?: string };
  const parsed = parseGptJson<ReconRaw>(completion.choices[0]?.message?.content ?? "");

  await db.insert(observatoryLabEntriesTable).values({
    sessionId, labType: "reconstruction",
    prompt: "Reconstruct key ideas from memory",
    response: reconstruction,
    aiResponse: parsed.accuracy ?? "",
    score: parsed.score,
  });

  await upsertMetric(sessionId, { retentionScore: parsed.score ?? 50 });

  res.json(parsed);
});

// ─── Debate Lab ───────────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/debate", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, concept, position, argument: userArg, prompt } = req.body as {
    action: string; concept?: string; position?: string; argument?: string; prompt?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "generate" && concept) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `Generate a balanced, intellectually rigorous debate on this concept.

Concept: "${concept}"

Both sides must be presented with equal strength and real arguments — no strawmen.
Return ONLY JSON:
{
  "pro": { "position": "...", "arguments": ["strong arg 1", "strong arg 2", "strong arg 3"] },
  "con": { "position": "...", "arguments": ["strong arg 1", "strong arg 2", "strong arg 3"] },
  "challenge": "Now defend the side you initially DISAGREED with — in 3-5 sentences."
}` }],
    });
    type DebateRaw = {
      pro?: { position: string; arguments: string[] };
      con?: { position: string; arguments: string[] };
      challenge?: string;
    };
    const parsed = parseGptJson<DebateRaw>(completion.choices[0]?.message?.content ?? "");

    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "debate",
      prompt: concept, response: "", aiResponse: JSON.stringify(parsed),
    });

    await upsertMetric(sessionId, { mentalFlexibility: 35 });

    res.json(parsed);
    return;
  }

  if (action === "respond") {
    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "debate",
      prompt: prompt ?? `Defending ${position ?? "position"}: ${concept ?? ""}`,
      response: userArg ?? "",
    });
    await upsertMetric(sessionId, { mentalFlexibility: 60 });
    res.json({ ok: true });
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Creation Lab ─────────────────────────────────────────────────────────────

const CREATION_PROMPTS: Record<string, string> = {
  framework: "Design an original framework based on the ideas in this content — with named principles, categories, and rules for application.",
  analogy: "Create an original analogy that captures the essence of the main idea — connect it to something universally understood from everyday life.",
  story: "Write a short story or scenario (150-300 words) that illustrates the core lesson from this content through lived experience.",
  model: "Build a mental model — describe its components, the relationships between them, and how it operates as a system.",
};

router.post("/sessions/:id/labs/creation", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { action, type: creationType, creation } = req.body as {
    action: string; type?: string; creation?: string;
  };

  const [session] = await db.select().from(observatorySessionsTable)
    .where(eq(observatorySessionsTable.id, sessionId)).limit(1);
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  if (action === "get_prompt") {
    const cType = (creationType ?? "framework") as string;
    const content = session.sourceText ?? session.title;
    res.json({
      prompt: CREATION_PROMPTS[cType] ?? CREATION_PROMPTS.framework,
      context: content?.slice(0, 400),
      creationType: cType,
    });
    return;
  }

  if (action === "ai_create") {
    const cType = (creationType ?? "framework") as string;
    const { context } = req.body as { context?: string };
    const content = context?.trim() || session.sourceText || session.title;

    const typePrompts: Record<string, string> = {
      framework: "Design an original, well-structured framework based on the key ideas in this content. Give it a memorable name, 3-5 core principles or components, and explain how they interconnect. Make it practical and immediately usable.",
      analogy: "Create a powerful original analogy that illuminates the core insight of this content. Connect it to something universal from everyday life — something anyone would instantly understand. Explain how each part maps.",
      story: "Write a short, vivid story (200-300 words) that embodies the central lesson of this content through lived human experience. Use a specific character in a specific situation. Let the lesson emerge — don't state it.",
      model: "Build a complete mental model from this content. Name it, describe its core components, the relationships between them, what triggers it, and what outcomes it produces. Make it as concrete and visual as possible.",
    };

    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1000,
      messages: [{ role: "user", content: `${typePrompts[cType] ?? typePrompts.framework}

Content to draw from:
"${content?.slice(0, 1500) ?? ""}"

Write the ${cType} directly — no preamble, no meta-commentary. Format it clearly for reading.` }],
    });

    const aiCreation = completion.choices[0]?.message?.content?.trim() ?? "";

    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "creation",
      prompt: typePrompts[cType] ?? "",
      response: aiCreation,
      aiResponse: "ai-generated",
      metadata: { creationType: cType, aiGenerated: true },
    });

    await upsertMetric(sessionId, { creationScore: 70 });
    res.json({ creation: aiCreation });
    return;
  }

  if (action === "evaluate" && creation) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 600,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: `Evaluate this creative intellectual work produced after studying content.

Creation type: ${creationType ?? "framework"}
Creation: "${creation}"

Score originality (0-100), accuracy (0-100), and intellectual depth (0-100). Give specific feedback and one concrete suggestion.
Return ONLY JSON: { "score": 80, "feedback": "...", "originality": "...", "accuracy": "...", "suggestion": "..." }` }],
    });
    type EvalRaw = { score?: number; feedback?: string; originality?: string; accuracy?: string; suggestion?: string };
    const parsed = parseGptJson<EvalRaw>(completion.choices[0]?.message?.content ?? "");

    await db.insert(observatoryLabEntriesTable).values({
      sessionId, labType: "creation",
      prompt: CREATION_PROMPTS[creationType ?? "framework"] ?? "",
      response: creation,
      aiResponse: parsed.feedback ?? "",
      score: parsed.score,
      metadata: { creationType },
    });

    await upsertMetric(sessionId, { creationScore: parsed.score ?? 50 });

    res.json(parsed);
    return;
  }

  res.status(400).json({ error: "Invalid action" });
});

// ─── Wisdom Lab ───────────────────────────────────────────────────────────────

router.post("/sessions/:id/labs/wisdom", async (req, res): Promise<void> => {
  const sessionId = parseInt(req.params.id, 10);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { insight } = req.body as { insight?: string };
  if (!insight?.trim()) { res.status(400).json({ error: "insight required" }); return; }

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 500,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: `Refine this raw insight into a timeless, memorable principle.

Raw insight: "${insight}"

Return ONLY JSON: {
  "principle": "The refined principle — concise, memorable, deeply true (1-2 sentences)",
  "why": "Why this principle endures across contexts and time",
  "reviewQuestion": "A question to revisit in 90 days to test if this principle still holds"
}` }],
  });

  type WisdomRaw = { principle?: string; why?: string; reviewQuestion?: string };
  const parsed = parseGptJson<WisdomRaw>(completion.choices[0]?.message?.content ?? "");

  const [wisdom] = await db.insert(observatoryWisdomTable).values({
    sessionId,
    rawInsight: insight,
    refinedPrinciple: parsed.principle ?? insight,
    why: parsed.why ?? "",
    reviewQuestion: parsed.reviewQuestion ?? "",
    nextReviewAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
  }).returning();

  await db.insert(observatoryLabEntriesTable).values({
    sessionId, labType: "wisdom",
    prompt: "Extract a timeless principle",
    response: insight,
    aiResponse: parsed.principle ?? "",
  });

  await upsertMetric(sessionId, { wisdomScore: 40 });

  res.json({ wisdom, ...parsed });
});

// ─── Wisdom Archive ───────────────────────────────────────────────────────────

router.get("/wisdom", async (_req, res): Promise<void> => {
  const wisdom = await db.select().from(observatoryWisdomTable)
    .orderBy(desc(observatoryWisdomTable.createdAt));
  res.json(wisdom);
});

router.patch("/wisdom/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { refinedPrinciple } = req.body as { refinedPrinciple?: string };
  const [updated] = await db.update(observatoryWisdomTable)
    .set({ refinedPrinciple: refinedPrinciple ?? "", updatedAt: new Date() })
    .where(eq(observatoryWisdomTable.id, id))
    .returning();
  res.json(updated);
});

// ─── Cognitive Metrics ────────────────────────────────────────────────────────

router.get("/metrics", async (_req, res): Promise<void> => {
  const metrics = await db.select().from(observatoryMetricsTable)
    .orderBy(desc(observatoryMetricsTable.updatedAt));

  if (!metrics.length) { res.json({ aggregate: null, bySession: [] }); return; }

  const avg = (key: keyof typeof metrics[0]) =>
    Math.round(metrics.reduce((a, m) => a + ((m[key] as number) || 0), 0) / metrics.length);

  const aggregate = {
    observationScore: avg("observationScore"),
    reflectionDepth: avg("reflectionDepth"),
    conceptMastery: avg("conceptMastery"),
    criticalThinking: avg("criticalThinking"),
    connectionScore: avg("connectionScore"),
    curiosityIndex: avg("curiosityIndex"),
    mentalFlexibility: avg("mentalFlexibility"),
    retentionScore: avg("retentionScore"),
    creationScore: avg("creationScore"),
    wisdomScore: avg("wisdomScore"),
  };

  res.json({ aggregate, bySession: metrics });
});

export default router;
