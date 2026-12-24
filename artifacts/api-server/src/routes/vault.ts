import { Router } from "express";
import { db } from "@workspace/db";
import {
  patternsTable, vocabularyTable, vaultItemsTable,
  vaultCollectionsTable, vaultCollectionItemsTable, vaultDrillHistoryTable,
} from "@workspace/db";
import { eq, desc, count, and } from "drizzle-orm";
import { AiNotConfiguredError, openai } from "@workspace/integrations-openai-ai-server";
import {
  ListVaultPatternsQueryParams,
  GetVaultPatternParams,
  ListVaultVocabularyQueryParams,
} from "@workspace/api-zod";

const router = Router();

// ─── Pattern Library ──────────────────────────────────────────────────────────

router.get("/patterns", async (req, res): Promise<void> => {
  const params = ListVaultPatternsQueryParams.safeParse(req.query);
  const query = params.success ? params.data : {};
  let all = await db.select().from(patternsTable);
  if (query.context) all = all.filter((p) => p.context === query.context);
  if (query.difficulty) all = all.filter((p) => p.difficulty === query.difficulty);
  if (query.q) {
    const q = query.q.toLowerCase();
    all = all.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.formula.toLowerCase().includes(q),
    );
  }
  res.json(all.map((p) => ({
    id: p.id, name: p.name, description: p.description, formula: p.formula,
    useCases: p.useCases, exampleSentences: p.exampleSentences, context: p.context,
    difficulty: p.difficulty, masteryLevel: p.masteryLevel, usageCount: p.usageCount,
  })));
});

router.get("/patterns/:id", async (req, res): Promise<void> => {
  const params = GetVaultPatternParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [pattern] = await db.select().from(patternsTable).where(eq(patternsTable.id, params.data.id)).limit(1);
  if (!pattern) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    id: pattern.id, name: pattern.name, description: pattern.description, formula: pattern.formula,
    useCases: pattern.useCases, exampleSentences: pattern.exampleSentences, context: pattern.context,
    difficulty: pattern.difficulty, masteryLevel: pattern.masteryLevel, usageCount: pattern.usageCount,
  });
});

router.get("/vocabulary", async (req, res): Promise<void> => {
  const params = ListVaultVocabularyQueryParams.safeParse(req.query);
  const query = params.success ? params.data : {};
  let all = await db.select().from(vocabularyTable);
  if (query.context) all = all.filter((v) => v.context === query.context);
  res.json(all.map((v) => ({
    id: v.id, word: v.word, type: v.type, definition: v.definition,
    exampleUsage: v.exampleUsage, context: v.context, masteryLevel: v.masteryLevel, frequency: v.frequency,
  })));
});

// ─── Vault Stats ──────────────────────────────────────────────────────────────

router.get("/stats", async (req, res): Promise<void> => {
  const [patternCount] = await db.select({ count: count() }).from(patternsTable);
  const [vocabCount] = await db.select({ count: count() }).from(vocabularyTable);
  const [itemCount] = await db.select({ count: count() }).from(vaultItemsTable);
  const [collectionCount] = await db.select({ count: count() }).from(vaultCollectionsTable);

  const patterns = await db.select().from(patternsTable);
  const mastered = patterns.filter((p) => p.masteryLevel >= 80).length;
  const avgMastery = patterns.length > 0
    ? Math.round(patterns.reduce((sum, p) => sum + p.masteryLevel, 0) / patterns.length)
    : 0;

  const contextCounts: Record<string, number> = {};
  for (const p of patterns) contextCounts[p.context] = (contextCounts[p.context] ?? 0) + 1;
  const topContexts = Object.entries(contextCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([ctx]) => ctx);

  const items = await db.select().from(vaultItemsTable);
  const categoryCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  for (const it of items) {
    categoryCounts[it.category] = (categoryCounts[it.category] ?? 0) + 1;
    typeCounts[it.type] = (typeCounts[it.type] ?? 0) + 1;
  }
  const favCount = items.filter(i => i.isFavorite).length;
  const neverPracticedCount = items.filter(i => i.usageCount === 0).length;

  const ALL_CATEGORIES = ["interview", "workplace", "leadership", "conflict", "negotiation", "networking", "casual", "high_stakes"];
  const gaps = ALL_CATEGORIES.filter(c => !categoryCounts[c] || categoryCounts[c] < 3);

  res.json({
    totalPatterns: Number(patternCount?.count ?? 0),
    masteredPatterns: mastered,
    totalVocabulary: Number(vocabCount?.count ?? 0),
    averageMastery: avgMastery,
    topContexts,
    totalVaultItems: Number(itemCount?.count ?? 0),
    favoritesCount: favCount,
    collectionsCount: Number(collectionCount?.count ?? 0),
    neverPracticedCount,
    categoryCounts,
    typeCounts,
    gaps,
  });
});

// ─── Vault Items CRUD ─────────────────────────────────────────────────────────

router.get("/items", async (req, res): Promise<void> => {
  const { category, type, favorites, q, collectionId } = req.query as Record<string, string>;

  if (collectionId) {
    const colId = Number(collectionId);
    if (isNaN(colId)) { res.status(400).json({ error: "Invalid collectionId" }); return; }
    const rows = await db
      .select({ item: vaultItemsTable })
      .from(vaultCollectionItemsTable)
      .innerJoin(vaultItemsTable, eq(vaultCollectionItemsTable.vaultItemId, vaultItemsTable.id))
      .where(eq(vaultCollectionItemsTable.collectionId, colId))
      .orderBy(vaultCollectionItemsTable.sortOrder, vaultCollectionItemsTable.id);
    res.json(rows.map(r => r.item));
    return;
  }

  let items = await db.select().from(vaultItemsTable).orderBy(desc(vaultItemsTable.createdAt));
  if (category) items = items.filter(i => i.category === category);
  if (type) items = items.filter(i => i.type === type);
  if (favorites === "true") items = items.filter(i => i.isFavorite);
  if (q) {
    const lq = q.toLowerCase();
    items = items.filter(i =>
      i.name.toLowerCase().includes(lq) ||
      i.content.toLowerCase().includes(lq) ||
      i.explanation.toLowerCase().includes(lq) ||
      i.examples.some((e: string) => e.toLowerCase().includes(lq)) ||
      i.secondaryTags.some((t: string) => t.toLowerCase().includes(lq)) ||
      i.sourcePerson.toLowerCase().includes(lq)
    );
  }
  res.json(items);
});

router.post("/items", async (req, res): Promise<void> => {
  const { dissectionId, items } = req.body as {
    dissectionId?: number;
    items: Array<{
      type: "pattern" | "vocabulary" | "template" | "phrase" | "connector" | "structure" | "tone_shift";
      name: string;
      content: string;
      formula?: string;
      explanation?: string;
      examples?: string[];
      practicePrompt?: string;
      category: string;
      secondaryTags?: string[];
      tone?: string;
      sourcePerson?: string;
      difficulty?: string;
      languageCategory?: string;
      formality?: string;
    }>;
  };
  if (!items?.length) { res.status(400).json({ error: "No items to save" }); return; }

  const saved = await db.insert(vaultItemsTable).values(
    items.map(it => ({
      dissectionId: dissectionId ?? null,
      type: it.type,
      name: it.name,
      content: it.content,
      formula: it.formula ?? "",
      explanation: it.explanation ?? "",
      examples: it.examples ?? [],
      practicePrompt: it.practicePrompt ?? "",
      category: it.category,
      secondaryTags: it.secondaryTags ?? [],
      tone: it.tone ?? "neutral",
      sourcePerson: it.sourcePerson ?? "",
      difficulty: it.difficulty ?? "intermediate",
      languageCategory: it.languageCategory ?? "",
      formality: it.formality ?? "hybrid",
    }))
  ).returning();

  res.json({ saved: saved.length, items: saved });
});

router.patch("/items/:id/favorite", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [item] = await db.select().from(vaultItemsTable).where(eq(vaultItemsTable.id, id)).limit(1);
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  const [updated] = await db
    .update(vaultItemsTable).set({ isFavorite: !item.isFavorite })
    .where(eq(vaultItemsTable.id, id)).returning();
  res.json(updated);
});

router.patch("/items/:id/practice", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [item] = await db.select().from(vaultItemsTable).where(eq(vaultItemsTable.id, id)).limit(1);
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  const [updated] = await db
    .update(vaultItemsTable)
    .set({ usageCount: item.usageCount + 1, lastReviewedAt: new Date() })
    .where(eq(vaultItemsTable.id, id)).returning();
  res.json(updated);
});

router.delete("/items/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(vaultItemsTable).where(eq(vaultItemsTable.id, id));
  res.json({ deleted: true });
});

// ─── Collections ──────────────────────────────────────────────────────────────

router.get("/collections", async (req, res): Promise<void> => {
  const [collections, filed] = await Promise.all([
    db.select().from(vaultCollectionsTable).orderBy(desc(vaultCollectionsTable.isPinned), vaultCollectionsTable.createdAt, vaultCollectionsTable.id),
    db.select({ collectionId: vaultCollectionItemsTable.collectionId, itemId: vaultCollectionItemsTable.vaultItemId }).from(vaultCollectionItemsTable),
  ]);
  const itemIds = new Map<number, number[]>();
  for (const f of filed) itemIds.set(f.collectionId, [...(itemIds.get(f.collectionId) ?? []), f.itemId]);
  res.json(collections.map(c => ({ ...c, itemIds: itemIds.get(c.id) ?? [], itemCount: itemIds.get(c.id)?.length ?? 0 })));
});

router.post("/collections", async (req, res): Promise<void> => {
  const { name, description, emoji, color } = req.body as {
    name?: string; description?: string; emoji?: string; color?: string;
  };
  if (!name?.trim()) { res.status(400).json({ error: "Name required" }); return; }
  const [created] = await db.insert(vaultCollectionsTable).values({
    name: name.trim(),
    description: description ?? "",
    emoji: emoji ?? "📁",
    color: color ?? "orange",
  }).returning();
  res.json({ ...created, itemIds: [], itemCount: 0 });
});

router.patch("/collections/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { name, description, emoji, color, isPinned } = req.body as {
    name?: string; description?: string; emoji?: string; color?: string; isPinned?: boolean;
  };
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (emoji !== undefined) updates.emoji = emoji;
  if (color !== undefined) updates.color = color;
  if (isPinned !== undefined) updates.isPinned = isPinned;
  const [updated] = await db.update(vaultCollectionsTable).set(updates).where(eq(vaultCollectionsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/collections/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(vaultCollectionsTable).where(eq(vaultCollectionsTable.id, id));
  res.json({ deleted: true });
});

router.post("/collections/:id/items", async (req, res): Promise<void> => {
  const collectionId = Number(req.params.id);
  const { vaultItemId } = req.body as { vaultItemId?: number };
  if (isNaN(collectionId) || !vaultItemId) { res.status(400).json({ error: "Invalid params" }); return; }

  const existing = await db.select().from(vaultCollectionItemsTable).where(
    and(
      eq(vaultCollectionItemsTable.collectionId, collectionId),
      eq(vaultCollectionItemsTable.vaultItemId, vaultItemId)
    )
  ).limit(1);

  if (existing.length > 0) { res.json({ alreadyExists: true }); return; }

  const [row] = await db.insert(vaultCollectionItemsTable).values({ collectionId, vaultItemId }).returning();
  res.json(row);
});

router.delete("/collections/:id/items/:itemId", async (req, res): Promise<void> => {
  const collectionId = Number(req.params.id);
  const vaultItemId = Number(req.params.itemId);
  if (isNaN(collectionId) || isNaN(vaultItemId)) { res.status(400).json({ error: "Invalid params" }); return; }
  await db.delete(vaultCollectionItemsTable).where(
    and(
      eq(vaultCollectionItemsTable.collectionId, collectionId),
      eq(vaultCollectionItemsTable.vaultItemId, vaultItemId)
    )
  );
  res.json({ deleted: true });
});

// ─── Discovery Feed ───────────────────────────────────────────────────────────

router.get("/discovery", async (req, res): Promise<void> => {
  const items = await db.select().from(vaultItemsTable).orderBy(desc(vaultItemsTable.createdAt));
  const now = Date.now();
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;

  const neverPracticed = items.filter(i => i.usageCount === 0).slice(0, 6);
  const needsReview = items.filter(i =>
    i.usageCount > 0 &&
    (!i.lastReviewedAt || (now - new Date(i.lastReviewedAt).getTime()) > fourteenDays)
  ).slice(0, 6);
  const mostUsed = [...items].sort((a, b) => b.usageCount - a.usageCount).filter(i => i.usageCount > 0).slice(0, 4);

  const ALL_TYPES = ["pattern", "phrase", "connector", "structure", "tone_shift", "vocabulary"];
  const typeCounts: Record<string, number> = {};
  for (const it of items) typeCounts[it.type] = (typeCounts[it.type] ?? 0) + 1;
  const missingTypes = ALL_TYPES.filter(t => !typeCounts[t] || typeCounts[t] < 2);

  const randomPick = items.length > 0 ? items[Math.floor(Math.random() * Math.min(items.length, 20))] : null;

  res.json({ neverPracticed, needsReview, mostUsed, missingTypes, randomPick, total: items.length });
});

// ─── NLP Search ───────────────────────────────────────────────────────────────

router.post("/search", async (req, res): Promise<void> => {
  const { q } = req.body as { q?: string };
  if (!q?.trim()) { res.status(400).json({ error: "Query required" }); return; }

  const allItems = await db.select().from(vaultItemsTable).orderBy(desc(vaultItemsTable.createdAt));
  if (allItems.length === 0) { res.json([]); return; }

  const index = allItems.map((it) => ({
    idx: allItems.indexOf(it),
    id: it.id,
    type: it.type,
    name: it.name,
    content: it.content.slice(0, 100),
    tags: it.secondaryTags.join(" "),
    category: it.category,
    tone: it.tone,
    sourcePerson: it.sourcePerson,
  }));

  const prompt = `A user searches their communication vault: "${q}"

Vault items (JSON):
${JSON.stringify(index, null, 0).slice(0, 5000)}

Return a JSON array of item IDs ordered by relevance. At most 20. Only meaningfully relevant.
Example: [12, 7, 3, 15]
Return ONLY the JSON array.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 200,
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("No array");
    const rankedIds = JSON.parse(match[0]) as number[];
    const idSet = new Set(rankedIds);
    const idToItem = new Map(allItems.map(it => [it.id, it]));
    const ranked = rankedIds.map(id => idToItem.get(id)).filter(Boolean);
    const lq = q.toLowerCase();
    const extras = allItems.filter(it => !idSet.has(it.id) && (
      it.name.toLowerCase().includes(lq) || it.content.toLowerCase().includes(lq)
    ));
    res.json([...ranked, ...extras].slice(0, 20));
  } catch {
    const lq = q.toLowerCase();
    res.json(allItems.filter(it =>
      it.name.toLowerCase().includes(lq) ||
      it.content.toLowerCase().includes(lq) ||
      it.explanation.toLowerCase().includes(lq) ||
      it.secondaryTags.some((t: string) => t.toLowerCase().includes(lq)) ||
      it.sourcePerson.toLowerCase().includes(lq)
    ).slice(0, 20));
  }
});

// ─── Swap Mode ────────────────────────────────────────────────────────────────

router.post("/swap", async (req, res): Promise<void> => {
  const { text } = req.body as { text?: string };
  if (!text?.trim()) { res.status(400).json({ error: "Text required" }); return; }

  const allItems = await db.select().from(vaultItemsTable).limit(120);
  if (allItems.length === 0) { res.json({ suggestions: [], message: "Vault is empty — add items first" }); return; }

  const itemIndex = allItems.map(it => ({
    id: it.id,
    type: it.type,
    name: it.name,
    content: it.content.slice(0, 150),
    tone: it.tone,
    category: it.category,
  }));

  const prompt = `You are a communication intelligence assistant. A user wants to upgrade their writing using items from their personal Communication Vault.

USER'S TEXT:
"${text.slice(0, 1500)}"

THEIR VAULT ITEMS (JSON):
${JSON.stringify(itemIndex, null, 0).slice(0, 4000)}

Analyze the user's text. Identify up to 5 weak, generic, or low-impact phrases that could be improved using vault items.

Return ONLY valid JSON with this exact shape:
{"swaps": [
  {
    "weakPhrase": "the exact phrase from the user's text",
    "replacement": "the improved version",
    "vaultItemId": 123,
    "vaultItemName": "name of the vault item used",
    "type": "phrase|pattern|structure|connector|vocabulary|tone_shift|template",
    "reason": "one sentence explaining why this is stronger"
  }
]}

Rules:
- Only suggest replacements that genuinely use or are inspired by vault items
- weakPhrase must be a verbatim substring of the user's text
- If no vault items apply, return {"swaps": []}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 800,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) { res.json({ suggestions: [] }); return; }
    const { swaps } = JSON.parse(match[0]) as { swaps?: unknown[] };
    res.json({ suggestions: swaps ?? [] });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Swap mode failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ─── Scenario Mode ────────────────────────────────────────────────────────────

router.post("/scenario", async (req, res): Promise<void> => {
  const { mode, scenario, response } = req.body as {
    mode?: "generate" | "evaluate";
    scenario?: string;
    response?: string;
  };

  if (mode === "generate") {
    const categories = [
      "Pitch your idea to a skeptical investor in 60 seconds",
      "Handle a disagreement with your manager in a team meeting",
      "Respond to a difficult question during a live presentation",
      "Negotiate a raise with your employer",
      "Mediate a conflict between two colleagues",
      "Introduce yourself at a high-stakes networking event",
      "Deliver critical feedback to a team member who is underperforming",
      "Respond to criticism of your work in a group setting",
      "Convince a resistant stakeholder to adopt a new initiative",
      "Apologize professionally for a mistake that impacted the team",
      "Present a complex idea simply to a non-expert audience",
      "Set a clear boundary with a colleague in a diplomatic way",
    ];
    const randomScenario = categories[Math.floor(Math.random() * categories.length)];

    const prompt = `Generate a rich, realistic communication scenario based on this premise: "${randomScenario}"

Return ONLY valid JSON with this shape:
{
  "scenario": "2-3 sentence detailed description of the exact situation",
  "context": "Professional | Social | High-Stakes | Networking | Conflict | Leadership",
  "challenge": "What makes this communication challenge difficult",
  "hint": "One strategic tip without giving away the answer"
}`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 400,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON");
      res.json(JSON.parse(match[0]));
    } catch (err) {
      if (err instanceof AiNotConfiguredError) throw err;
      req.log.error({ err }, "Scenario generate failed");
      res.status(500).json({ error: "Generation failed" });
    }
    return;
  }

  if (mode === "evaluate") {
    if (!scenario?.trim() || !response?.trim()) {
      res.status(400).json({ error: "scenario and response required" }); return;
    }

    const allItems = await db.select().from(vaultItemsTable).limit(80);
    const vaultContext = allItems.length > 0
      ? `\n\nUSER'S VAULT ITEMS (for reference):\n${JSON.stringify(allItems.map(it => ({ id: it.id, type: it.type, name: it.name, content: it.content.slice(0, 80) })), null, 0).slice(0, 3000)}`
      : "";

    const prompt = `You are a communication coach evaluating a user's response to a real-world scenario.

SCENARIO: ${scenario}

USER'S RESPONSE:
"${response.slice(0, 1500)}"
${vaultContext}

Evaluate the response across 4 dimensions (0–100 each):
- coherence: logical flow and clarity
- structure: use of frameworks and sequencing
- persuasion: impact and influence effectiveness
- tone: emotional appropriateness and authenticity

Return ONLY valid JSON:
{
  "overallScore": 75,
  "scores": {
    "coherence": 80,
    "structure": 70,
    "persuasion": 75,
    "tone": 75
  },
  "feedback": "2-3 sentence overall assessment",
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"],
  "vaultSuggestions": ["vault item name or technique that could have helped"]
}`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 600,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON");
      res.json(JSON.parse(match[0]));
    } catch (err) {
      if (err instanceof AiNotConfiguredError) throw err;
      req.log.error({ err }, "Scenario evaluate failed");
      res.status(500).json({ error: "Evaluation failed" });
    }
    return;
  }

  res.status(400).json({ error: "mode must be 'generate' or 'evaluate'" });
});

// ─── Drill History ────────────────────────────────────────────────────────────

router.get("/items/:id/drill/history", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const history = await db
    .select()
    .from(vaultDrillHistoryTable)
    .where(eq(vaultDrillHistoryTable.vaultItemId, id))
    .orderBy(desc(vaultDrillHistoryTable.createdAt))
    .limit(20);
  res.json(history);
});

// ─── Smart Collection Suggestions ────────────────────────────────────────────

function getFallbackSuggestions(item: typeof vaultItemsTable.$inferSelect): string[] {
  const s: string[] = [];
  const cat = item.category;
  const tags = item.secondaryTags.map((t: string) => t.toLowerCase());
  if (cat === "leadership")   { s.push("Leadership Communication", "Executive Presence"); }
  if (cat === "negotiation")  { s.push("Negotiation Toolkit", "High-Stakes Conversations"); }
  if (cat === "conflict")     { s.push("Conflict Resolution", "Difficult Conversations"); }
  if (cat === "interview")    { s.push("Interview Preparation", "Career Conversations"); }
  if (cat === "workplace")    { s.push("Professional Communication", "Team Communication"); }
  if (cat === "networking")   { s.push("Networking Scripts", "First Impressions"); }
  if (cat === "casual")       { s.push("Everyday Communication", "Social Language"); }
  if (cat === "high_stakes")  { s.push("High-Pressure Responses", "Executive Communication"); }
  if (item.type === "phrase")     { s.push("Power Phrases"); }
  if (item.type === "connector")  { s.push("Transition Toolkit"); }
  if (item.type === "structure")  { s.push("Communication Frameworks"); }
  if (item.type === "tone_shift") { s.push("Tone Mastery"); }
  if (tags.some((t: string) => t.includes("story")))     { s.push("Storytelling Frameworks"); }
  if (tags.some((t: string) => t.includes("empathy")))   { s.push("Emotional Intelligence"); }
  if (tags.some((t: string) => t.includes("persuasion"))) { s.push("Persuasion Toolkit"); }
  if (item.sourcePerson) { s.push(`${item.sourcePerson} Style`); }
  s.push("Daily Practice", "Quick Reference");
  return [...new Set(s)].slice(0, 6);
}

router.post("/items/:id/suggest-collections", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [item] = await db.select().from(vaultItemsTable).where(eq(vaultItemsTable.id, id)).limit(1);
  if (!item) { res.status(404).json({ error: "Not found" }); return; }

  const prompt = `You are a communication intelligence expert. Analyze this vault item and suggest exactly 6 collection names.

ITEM:
Type: ${item.type}
Name: ${item.name}
Content: "${item.content.slice(0, 200)}"
Category: ${item.category}
Tone: ${item.tone}
Tags: ${item.secondaryTags.join(", ")}
Formality: ${item.formality}
Difficulty: ${item.difficulty}
Source: ${item.sourcePerson || "Unknown"}

Suggest 6 contextual, specific collection names based on the communication situations this item serves.
Examples of good collection names: "Executive Presence", "Investor Pitches", "High-Pressure Responses", "Conflict De-escalation", "Strategic Openings", "Diplomatic Deflections".

Return ONLY a JSON array of exactly 6 strings:
["Name 1", "Name 2", "Name 3", "Name 4", "Name 5", "Name 6"]`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 200,
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("No array");
    const suggestedNames = (JSON.parse(match[0]) as string[]).slice(0, 6);
    res.json({ suggestedNames });
  } catch {
    res.json({ suggestedNames: getFallbackSuggestions(item) });
  }
});

// ─── Practice Drill ───────────────────────────────────────────────────────────

router.post("/items/:id/drill", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { mode, scenario, response, voiceStyle, audioData } = req.body as {
    mode?: "generate" | "evaluate";
    scenario?: string;
    response?: string;
    voiceStyle?: string;
    audioData?: string | null;
  };

  const [item] = await db.select().from(vaultItemsTable).where(eq(vaultItemsTable.id, id)).limit(1);
  if (!item) { res.status(404).json({ error: "Not found" }); return; }

  if (mode === "generate") {
    const prompt = `Create a focused, realistic communication drill for this vault item.

VAULT ITEM:
Type: ${item.type}
Name: ${item.name}
Content: "${item.content}"
${item.formula ? `Formula: ${item.formula}` : ""}
Category: ${item.category}
Tone: ${item.tone}

The drill MUST require the user to use this specific item (or a natural variation) in their response.

Return ONLY valid JSON:
{
  "scenario": "A vivid, realistic 2-sentence situation requiring this item",
  "instruction": "Clear task telling user exactly what to do",
  "tip": "One tactical tip for making this feel natural (max 15 words)"
}`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 300,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) { res.status(500).json({ error: "Generation failed" }); return; }
      res.json(JSON.parse(match[0]));
    } catch (err) {
      if (err instanceof AiNotConfiguredError) throw err;
      req.log.error({ err }, "Drill generate failed");
      res.status(500).json({ error: "Generation failed" });
    }
    return;
  }

  if (mode === "evaluate") {
    if (!scenario?.trim() || !response?.trim()) {
      res.status(400).json({ error: "scenario and response required" }); return;
    }

    const prompt = `Evaluate this communication drill response.

VAULT ITEM being practiced:
Type: ${item.type}  
Name: "${item.name}"
Content: "${item.content}"

DRILL SCENARIO: ${scenario}
USER RESPONSE: "${response.slice(0, 800)}"

Evaluate specifically whether the user used this vault item (or a natural variation) effectively.

Return ONLY valid JSON:
{
  "score": 78,
  "usedCorrectly": true,
  "naturalness": "natural",
  "feedback": "Specific 1-2 sentence assessment of how they used the item",
  "encouragement": "Short motivating sentence (10 words max)"
}

naturalness must be exactly one of: "natural" | "forced" | "missing"`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 250,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) { res.status(500).json({ error: "Evaluation failed" }); return; }
      const result = JSON.parse(match[0]) as {
        score: number; usedCorrectly: boolean; naturalness: string;
        feedback: string; encouragement: string;
      };

      const newMastery = Math.min(100, Math.round((item.masteryScore * 0.6) + (result.score * 0.4)));
      await db.update(vaultItemsTable)
        .set({ usageCount: item.usageCount + 1, lastReviewedAt: new Date(), masteryScore: newMastery })
        .where(eq(vaultItemsTable.id, id));

      await db.insert(vaultDrillHistoryTable).values({
        vaultItemId: id,
        scenario: scenario ?? "",
        response: response ?? "",
        score: result.score,
        feedback: result.feedback,
        encouragement: result.encouragement,
        naturalness: result.naturalness,
        masteryScoreAfter: newMastery,
        voiceStyle: voiceStyle ?? "natural",
        audioData: audioData ?? null,
      });

      res.json({ ...result, newMasteryScore: newMastery });
    } catch (err) {
      if (err instanceof AiNotConfiguredError) throw err;
      req.log.error({ err }, "Drill evaluate failed");
      res.status(500).json({ error: "Evaluation failed" });
    }
    return;
  }

  res.status(400).json({ error: "mode must be 'generate' or 'evaluate'" });
});

export default router;

