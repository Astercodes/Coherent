import { Router } from "express";
import { YoutubeTranscript } from "youtube-transcript";
import { db } from "@workspace/db";
import {
  libraryCategoriesTable,
  libraryResourcesTable,
  libraryHighlightsTable,
  libraryMinedItemsTable,
  libraryLedgerTable,
  observatorySessionsTable,
  vaultItemsTable,
} from "@workspace/db";

import { eq, desc, ilike, and, or, sql } from "drizzle-orm";
import { AiNotConfiguredError, openai, transcribeWithTimestamps } from "@workspace/integrations-openai-ai-server";

import { deleteFileIfUnused, fileIdFromUrl, fileUrl, findFile, readFile } from "../lib/files";
import { extensionOf, extractText, isMedia } from "../lib/extract-text";

const router = Router();

// ─── Formatters ──────────────────────────────────────────────────────────────

function fmtCategory(c: typeof libraryCategoriesTable.$inferSelect) {
  return { id: c.id, name: c.name, slug: c.slug, groupName: c.groupName, icon: c.icon, isDefault: c.isDefault, sortOrder: c.sortOrder };
}

function fmtResource(r: typeof libraryResourcesTable.$inferSelect & { minedCount?: number }) {
  return {
    id: r.id, title: r.title, type: r.type, categoryId: r.categoryId,
    tags: r.tags, source: r.source, url: r.url, description: r.description,
    progressStatus: r.progressStatus, progressPosition: r.progressPosition,
    lastStudiedAt: r.lastStudiedAt, observatorySessionId: r.observatorySessionId,
    notes: r.notes, transcript: r.transcript, transcriptSegments: r.transcriptSegments ?? null,
    fileUrl: r.fileUrl,
    isArchived: r.isArchived, archivedAt: r.archivedAt,
    minedCount: r.minedCount ?? 0,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  };
}

function fmtHighlight(h: typeof libraryHighlightsTable.$inferSelect) {
  return { id: h.id, resourceId: h.resourceId, text: h.text, color: h.color, context: h.context, createdAt: h.createdAt };
}

function fmtMinedItem(m: typeof libraryMinedItemsTable.$inferSelect) {
  return {
    id: m.id, resourceId: m.resourceId, vaultItemId: m.vaultItemId,
    type: m.type, name: m.name, content: m.content, explanation: m.explanation,
    formula: m.formula, timestampSeconds: m.timestampSeconds, context: m.context,
    createdAt: m.createdAt,
  };
}

// ─── Categories ──────────────────────────────────────────────────────────────

router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(libraryCategoriesTable).orderBy(libraryCategoriesTable.sortOrder);
  res.json(cats.map(fmtCategory));
});

router.post("/categories", async (req, res): Promise<void> => {
  const { name, groupName, icon } = req.body as Record<string, string | undefined>;
  if (!name?.trim()) { res.status(400).json({ error: "name required" }); return; }
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now();
  const [cat] = await db.insert(libraryCategoriesTable).values({
    name: name.trim(),
    slug,
    groupName: groupName?.trim() ?? "Custom",
    icon: icon?.trim() ?? "📁",
    isDefault: false,
    sortOrder: 100 + Date.now() % 1000,
  }).returning();
  res.status(201).json(fmtCategory(cat));
});

router.patch("/categories/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { name, icon, groupName } = req.body as Record<string, string | undefined>;
  const updates: Partial<{ name: string; icon: string; groupName: string }> = {};
  if (name?.trim()) updates.name = name.trim();
  if (icon?.trim()) updates.icon = icon.trim();
  if (groupName?.trim()) updates.groupName = groupName.trim();
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "Nothing to update" }); return; }
  const [cat] = await db.update(libraryCategoriesTable).set(updates)
    .where(eq(libraryCategoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtCategory(cat));
});

router.delete("/categories/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(libraryCategoriesTable).where(eq(libraryCategoriesTable.id, id));
  res.json({ ok: true });
});

// ─── Resources ───────────────────────────────────────────────────────────────

router.get("/resources", async (req, res): Promise<void> => {
  const { q, categoryId, type, status, archived } = req.query as Record<string, string | undefined>;
  const conditions = [];

  // By default hide archived; show only archived when ?archived=true
  if (archived === "true") {
    conditions.push(eq(libraryResourcesTable.isArchived, true));
  } else {
    conditions.push(eq(libraryResourcesTable.isArchived, false));
  }

  if (categoryId) conditions.push(eq(libraryResourcesTable.categoryId, parseInt(categoryId, 10)));
  if (type && ["video","audio","text","document"].includes(type)) {
    conditions.push(eq(libraryResourcesTable.type, type as "video"|"audio"|"text"|"document"));
  }
  if (status && ["not_started","in_progress","completed"].includes(status)) {
    conditions.push(eq(libraryResourcesTable.progressStatus, status as "not_started"|"in_progress"|"completed"));
  }
  if (q) {
    conditions.push(or(
      ilike(libraryResourcesTable.title, `%${q}%`),
      ilike(libraryResourcesTable.description, `%${q}%`),
      ilike(libraryResourcesTable.source, `%${q}%`),
    )!);
  }

  const resources = await db.select({
    id: libraryResourcesTable.id,
    title: libraryResourcesTable.title,
    type: libraryResourcesTable.type,
    categoryId: libraryResourcesTable.categoryId,
    tags: libraryResourcesTable.tags,
    source: libraryResourcesTable.source,
    url: libraryResourcesTable.url,
    description: libraryResourcesTable.description,
    progressStatus: libraryResourcesTable.progressStatus,
    progressPosition: libraryResourcesTable.progressPosition,
    lastStudiedAt: libraryResourcesTable.lastStudiedAt,
    observatorySessionId: libraryResourcesTable.observatorySessionId,
    notes: libraryResourcesTable.notes,
    transcript: libraryResourcesTable.transcript,
    transcriptSegments: libraryResourcesTable.transcriptSegments,
    fileUrl: libraryResourcesTable.fileUrl,
    isArchived: libraryResourcesTable.isArchived,
    archivedAt: libraryResourcesTable.archivedAt,
    createdAt: libraryResourcesTable.createdAt,
    updatedAt: libraryResourcesTable.updatedAt,
    minedCount: sql<number>`(SELECT COUNT(*)::int FROM library_mined_items WHERE resource_id = ${libraryResourcesTable.id})`,
  }).from(libraryResourcesTable)
    .where(and(...conditions))
    .orderBy(desc(libraryResourcesTable.updatedAt));

  res.json(resources.map(r => fmtResource(r)));
});

// ─── Single Resource ─────────────────────────────────────────────────────────

router.get("/resources/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [resource] = await db.select().from(libraryResourcesTable)
    .where(eq(libraryResourcesTable.id, id)).limit(1);
  if (!resource) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtResource(resource));
});

router.post("/resources", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  const { title, type, categoryId, tags, source, url, description, notes } = body as {
    title?: string; type?: string; categoryId?: number; tags?: string[];
    source?: string; url?: string; description?: string; notes?: string;
  };
  if (!title?.trim()) { res.status(400).json({ error: "title required" }); return; }
  const validTypes = ["video","audio","text","document"] as const;
  const resourceType = validTypes.includes(type as typeof validTypes[number]) ? (type as typeof validTypes[number]) : "text";
  const [resource] = await db.insert(libraryResourcesTable).values({
    title: title.trim(),
    type: resourceType,
    categoryId: categoryId ?? null,
    tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
    source: (source ?? "").trim(),
    url: (url ?? "").trim() || null,
    description: (description ?? "").trim(),
    notes: (notes ?? "").trim(),
  }).returning();
  res.status(201).json(fmtResource(resource));
});

router.patch("/resources/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const body = req.body as Record<string, unknown>;
  const updates: Partial<{
    title: string; type: "video"|"audio"|"text"|"document"; categoryId: number | null;
    tags: string[]; source: string; url: string | null; description: string;
    progressStatus: "not_started"|"in_progress"|"completed"; progressPosition: number;
    lastStudiedAt: Date; observatorySessionId: number | null; notes: string;
    transcript: string | null; updatedAt: Date;
  }> = { updatedAt: new Date() };
  if (typeof body.title === "string") updates.title = body.title.trim();
  if (typeof body.description === "string") updates.description = body.description;
  if (typeof body.source === "string") updates.source = body.source;
  if (typeof body.url === "string") updates.url = body.url || null;
  if (typeof body.notes === "string") updates.notes = body.notes;
  if (typeof body.transcript === "string") updates.transcript = body.transcript || null;
  if (typeof body.categoryId === "number") updates.categoryId = body.categoryId;
  if (body.categoryId === null) updates.categoryId = null;
  if (Array.isArray(body.tags)) updates.tags = body.tags;
  if (typeof body.progressPosition === "number") updates.progressPosition = body.progressPosition;
  if (typeof body.observatorySessionId === "number") updates.observatorySessionId = body.observatorySessionId;
  const validStatuses = ["not_started","in_progress","completed"] as const;
  if (validStatuses.includes(body.progressStatus as typeof validStatuses[number])) {
    updates.progressStatus = body.progressStatus as typeof validStatuses[number];
    if (body.progressStatus === "in_progress" || body.progressStatus === "completed") {
      updates.lastStudiedAt = new Date();
    }
  }
  const [resource] = await db.update(libraryResourcesTable).set(updates)
    .where(eq(libraryResourcesTable.id, id)).returning();
  if (!resource) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtResource(resource));
});

router.delete("/resources/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [deleted] = await db.delete(libraryResourcesTable).where(eq(libraryResourcesTable.id, id)).returning();
  await deleteFileIfUnused(deleted?.fileUrl);
  res.json({ ok: true });
});

// ─── Archive / Restore ────────────────────────────────────────────────────────

router.post("/resources/:id/archive", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [resource] = await db.update(libraryResourcesTable)
    .set({ isArchived: true, archivedAt: new Date(), updatedAt: new Date() })
    .where(eq(libraryResourcesTable.id, id))
    .returning();
  if (!resource) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtResource(resource));
});

router.post("/resources/:id/restore", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [resource] = await db.update(libraryResourcesTable)
    .set({ isArchived: false, archivedAt: null, updatedAt: new Date() })
    .where(eq(libraryResourcesTable.id, id))
    .returning();
  if (!resource) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtResource(resource));
});

// ─── Duplicate ────────────────────────────────────────────────────────────────

router.post("/resources/:id/duplicate", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [original] = await db.select().from(libraryResourcesTable)
    .where(eq(libraryResourcesTable.id, id)).limit(1);
  if (!original) { res.status(404).json({ error: "Not found" }); return; }
  const [copy] = await db.insert(libraryResourcesTable).values({
    title: `${original.title} (copy)`,
    type: original.type,
    categoryId: original.categoryId,
    tags: original.tags,
    source: original.source,
    url: original.url,
    description: original.description,
    notes: original.notes,
    transcript: original.transcript,
    transcriptSegments: original.transcriptSegments,
    fileUrl: original.fileUrl,
  }).returning();
  res.status(201).json(fmtResource(copy));
});

// ─── Move to shelf ────────────────────────────────────────────────────────────

router.post("/resources/:id/move", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { categoryId } = req.body as { categoryId: number | null };
  const [resource] = await db.update(libraryResourcesTable)
    .set({ categoryId: categoryId ?? null, updatedAt: new Date() })
    .where(eq(libraryResourcesTable.id, id))
    .returning();
  if (!resource) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmtResource(resource));
});

// ─── Highlights ──────────────────────────────────────────────────────────────

router.get("/resources/:id/highlights", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const highlights = await db.select().from(libraryHighlightsTable)
    .where(eq(libraryHighlightsTable.resourceId, resourceId))
    .orderBy(desc(libraryHighlightsTable.createdAt));
  res.json(highlights.map(fmtHighlight));
});

router.post("/resources/:id/highlights", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { text, color, context } = req.body as { text?: string; color?: string; context?: string };
  if (!text?.trim()) { res.status(400).json({ error: "text required" }); return; }
  const validColors = ["yellow","blue","green","pink","orange"] as const;
  const highlightColor = validColors.includes(color as typeof validColors[number]) ? (color as typeof validColors[number]) : "yellow";
  const [h] = await db.insert(libraryHighlightsTable).values({
    resourceId,
    text: text.trim(),
    color: highlightColor,
    context: (context ?? "").trim(),
  }).returning();
  res.status(201).json(fmtHighlight(h));
});

router.delete("/highlights/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(libraryHighlightsTable).where(eq(libraryHighlightsTable.id, id));
  res.json({ ok: true });
});

// ─── Mined Items ─────────────────────────────────────────────────────────────

router.get("/resources/:id/mined", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const items = await db.select().from(libraryMinedItemsTable)
    .where(eq(libraryMinedItemsTable.resourceId, resourceId))
    .orderBy(desc(libraryMinedItemsTable.createdAt));
  res.json(items.map(fmtMinedItem));
});

// ─── Mine: GPT extract + save to vault + mined_items ─────────────────────────

router.post("/resources/:id/mine", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { text, resourceTitle } = req.body as { text?: string; resourceTitle?: string };
  if (!text?.trim()) { res.status(400).json({ error: "text required" }); return; }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        {
          role: "system",
          content: `You are a communication intelligence analyst. The user has selected a piece of text from a resource and wants to extract it as a reusable communication asset. Classify it and generate metadata. Respond in JSON only.`,
        },
        {
          role: "user",
          content: `Resource: "${resourceTitle ?? "unknown"}"
Selected text: "${text.trim()}"

Classify this as one of: phrase, connector, structure, vocabulary, tone_shift, pattern
Then generate a short name, explanation of why it's powerful, and a formula (optional, for structures/patterns).

Return JSON: { "type": string, "name": string, "explanation": string, "formula": string, "category": string, "tone": string, "difficulty": "beginner"|"intermediate"|"advanced" }`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
    });

    let parsed: { type?: string; name?: string; explanation?: string; formula?: string; category?: string; tone?: string; difficulty?: string } = {};
    try { parsed = JSON.parse(completion.choices[0]?.message?.content ?? "{}"); } catch { /* noop */ }

    const validTypes = ["phrase","connector","structure","vocabulary","tone_shift","pattern","template"] as const;
    const itemType = validTypes.includes(parsed.type as typeof validTypes[number]) ? parsed.type as typeof validTypes[number] : "phrase";

    // Save to vault
    const [vaultItem] = await db.insert(vaultItemsTable).values({
      type: itemType,
      name: (parsed.name ?? text.slice(0, 60)).trim(),
      content: text.trim(),
      formula: (parsed.formula ?? "").trim(),
      explanation: (parsed.explanation ?? "").trim(),
      examples: [],
      practicePrompt: "",
      category: (parsed.category ?? "communication").trim(),
      tone: (parsed.tone ?? "neutral").trim(),
      difficulty: (parsed.difficulty ?? "intermediate").trim(),
      sourcePerson: (resourceTitle ?? "").trim(),
      languageCategory: "",
      formality: "hybrid",
    }).returning();

    // Save to library_mined_items
    const [minedItem] = await db.insert(libraryMinedItemsTable).values({
      resourceId,
      vaultItemId: vaultItem.id,
      type: itemType,
      name: vaultItem.name,
      content: text.trim(),
      explanation: (parsed.explanation ?? "").trim(),
      formula: (parsed.formula ?? "").trim(),
      context: "",
    }).returning();

    res.status(201).json(fmtMinedItem(minedItem));
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Mine failed");
    res.status(500).json({ error: "Mining failed. Please try again." });
  }
});

// ─── File Upload: extract text + save to resource ────────────────────────────

router.post("/resources/:id/upload", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const file = await findFile((req.body as { fileId?: unknown }).fileId);
  const data = file && (await readFile(file));
  if (!file || !data) { res.status(400).json({ error: "No file uploaded" }); return; }

  const [resource] = await db.select().from(libraryResourcesTable)
    .where(eq(libraryResourcesTable.id, resourceId)).limit(1);
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  const ext = extensionOf(file.name);
  const url = ext === "pdf" || isMedia(ext) ? fileUrl(file) : null;

  let text: string | null = null;
  try {
    text = await extractText(file.name, data);
  } catch (err) {
    req.log.warn({ err }, "Text extraction failed");
  }
  if (!text && !url) {
    await deleteFileIfUnused(fileUrl(file));
    res.status(400).json({ error: "No text could be read from that file. Upload a PDF, DOCX or TXT, or paste the text." }); return;
  }

  await db.update(libraryResourcesTable)
    .set({
      transcript: text || null,
      transcriptSegments: null,
      fileUrl: url,
      description: resource.description.trim() ? resource.description : (text ?? "").slice(0, 500),
      updatedAt: new Date(),
    })
    .where(eq(libraryResourcesTable.id, resourceId));
  await deleteFileIfUnused(resource.fileUrl);
  if (!url) await deleteFileIfUnused(fileUrl(file));

  res.json({ content: (text ?? "").slice(0, 10000), transcript: text ?? "", fileUrl: url, fileName: file.name });
});

// ─── Transcript: GPT-generated outline/summary ────────────────────────────────

router.post("/resources/:id/transcript", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }

  type Segment = { text: string; start: number; end: number };

  try {
    const [resource] = await db.select().from(libraryResourcesTable)
      .where(eq(libraryResourcesTable.id, resourceId)).limit(1);
    if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

    const bodyData = req.body as { url?: string; title?: string; description?: string };
    const effectiveUrl = resource.url || bodyData.url;
    const title = resource.title ?? bodyData.title ?? "Unknown";
    const description = resource.description ?? bodyData.description ?? "";

    // ── 1. YouTube → fetch captions via youtube-transcript ──
    if (effectiveUrl && /youtube\.com|youtu\.be/.test(effectiveUrl)) {
      const ytMatch = effectiveUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      const ytId = ytMatch?.[1];
      if (ytId) {
        req.log.info({ ytId }, "transcript: fetching YouTube captions");
        try {
          // Try English first, fall back to first available language
          type YTItem = { text: string; duration: number; offset: number };
          let items: YTItem[];
          try {
            items = await YoutubeTranscript.fetchTranscript(ytId, { lang: "en" }) as YTItem[];
          } catch {
            items = await YoutubeTranscript.fetchTranscript(ytId) as YTItem[];
          }

          if (!items || items.length === 0) throw new Error("No captions returned");

          // Clean each raw caption fragment
          const cleaned = items.map(item => ({
            text: item.text
              .replace(/\n/g, " ")
              .replace(/&#39;/g, "'")
              .replace(/&amp;/g, "&")
              .replace(/&quot;/g, '"')
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .trim(),
            start: item.offset / 1000,
            end: (item.offset + item.duration) / 1000,
          })).filter(i => i.text.length > 0);

          // Merge fragments into complete sentences.
          // A new segment starts when the accumulated text ends with sentence-ending
          // punctuation OR when word count exceeds MAX_WORDS (avoids run-ons).
          const MAX_WORDS = 30;
          const SENTENCE_END = /[.!?…]["')\]]*\s*$/;
          const segments: Segment[] = [];
          let buf: string[] = [];
          let bufStart = 0;
          let bufEnd = 0;
          let wordCount = 0;

          for (const item of cleaned) {
            if (buf.length === 0) bufStart = item.start;
            buf.push(item.text);
            bufEnd = item.end;
            wordCount += item.text.split(/\s+/).length;

            if (SENTENCE_END.test(item.text) || wordCount >= MAX_WORDS) {
              segments.push({ text: buf.join(" ").replace(/\s{2,}/g, " ").trim(), start: bufStart, end: bufEnd });
              buf = [];
              wordCount = 0;
            }
          }
          // Flush any remaining fragment
          if (buf.length > 0) {
            segments.push({ text: buf.join(" ").replace(/\s{2,}/g, " ").trim(), start: bufStart, end: bufEnd });
          }

          const fullText = segments.map(s => s.text).join(" ");

          await db.update(libraryResourcesTable)
            .set({ transcript: fullText, transcriptSegments: segments, updatedAt: new Date() })
            .where(eq(libraryResourcesTable.id, resourceId));
          req.log.info({ segCount: segments.length }, "transcript: YouTube captions done");
          res.json({ transcript: fullText, segments, type: "timed" });
          return;
        } catch (ytErr) {
          req.log.warn({ ytErr }, "transcript: YouTube captions failed, falling through to GPT");
        }
      }
    }

    // ── 2. Uploaded audio or video → transcribe what was actually said ──
    const upload = await findFile(fileIdFromUrl(resource.fileUrl));
    if (upload && isMedia(extensionOf(upload.name))) {
      const audio = await readFile(upload);
      if (!audio) throw new Error("The uploaded file is incomplete");
      const { text, segments } = await transcribeWithTimestamps(audio);
      await db.update(libraryResourcesTable)
        .set({ transcript: text, transcriptSegments: segments, updatedAt: new Date() })
        .where(eq(libraryResourcesTable.id, resourceId));
      res.json({ transcript: text, segments, type: "timed" });
      return;
    }

    // ── 3. No recording to work from ──
    // Coherent can't hear a Spotify or podcast link. Writing a script for it would put
    // made-up words in a real person's mouth, so ask for the file instead.
    if (resource.type === "audio" || resource.type === "video") {
      res.status(422).json({ error: "There are no captions to read for this link. Upload the audio or video file, or paste the transcript." });
      return;
    }

    const existingText = resource.transcript?.trim() || description.trim();
    if (existingText.length < 40) {
      res.status(422).json({ error: "Add the text or upload the file first, so there is something to outline." });
      return;
    }

    // For text/document resources: plain GPT content analysis
    req.log.info({}, "transcript: falling back to GPT content analysis");
    const completion = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "system",
          content: `You are a communication analyst. Write a study outline of the text you are given: overview, key themes, notable phrases, structure and power words. Quote only words that appear in the text. Format it as readable text with clear sections.`,
        },
        {
          role: "user",
          content: `Title: ${title}\n\nText:\n${existingText.slice(0, 20000)}`,
        },
      ],
      temperature: 0.5,
      max_completion_tokens: 2000,
    });

    const transcript = completion.choices[0]?.message?.content ?? "";
    res.json({ transcript, segments: [], type: "analysis" });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "transcript generation failed");
    res.status(500).json({ error: "Failed to generate transcript", details: err instanceof Error ? err.message : String(err) });
  }
});

// ─── AI Communication Analysis ────────────────────────────────────────────────

router.post("/resources/:id/analysis", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const [resource] = await db.select().from(libraryResourcesTable)
      .where(eq(libraryResourcesTable.id, resourceId)).limit(1);
    if (!resource) { res.status(404).json({ error: "Not found" }); return; }

    const content = resource.transcript || resource.description || "No content available.";
    const completion = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "system",
          content: `You are an expert communication analyst. Deeply analyze the given content for communication intelligence. Return ONLY a JSON object with these exact keys:
- "summary": string (2–3 sentence executive overview)
- "communicationScore": integer 1–100
- "patterns": array of { "name": string, "description": string, "formula": string } (3–5 patterns)
- "persuasion": array of { "technique": string, "example": string, "effect": string } (3–5 techniques)
- "toneAnalysis": string (paragraph describing emotional register, energy, pacing)
- "structuralBreakdown": string (paragraph describing how the content is structured)
- "powerPhrases": array of strings (5–8 verbatim high-impact phrases from the content)`,
        },
        {
          role: "user",
          content: `Title: ${resource.title}\n\nContent:\n${content.slice(0, 6000)}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    res.json(JSON.parse(raw));
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "analysis failed");
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ─── Insight Ledger ───────────────────────────────────────────────────────────

router.get("/resources/:id/ledger", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const notes = await db.select().from(libraryLedgerTable)
    .where(eq(libraryLedgerTable.resourceId, resourceId))
    .orderBy(desc(libraryLedgerTable.createdAt));
  res.json(notes);
});

router.post("/resources/:id/ledger", async (req, res): Promise<void> => {
  const resourceId = parseInt(req.params.id, 10);
  if (isNaN(resourceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { content, tags } = req.body as { content?: string; tags?: string[] };
  if (!content?.trim()) { res.status(400).json({ error: "content required" }); return; }
  const [note] = await db.insert(libraryLedgerTable).values({
    resourceId,
    content: content.trim(),
    tags: Array.isArray(tags) ? tags : [],
  }).returning();
  res.json(note);
});

router.delete("/ledger/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(libraryLedgerTable).where(eq(libraryLedgerTable.id, id));
  res.json({ ok: true });
});

// ─── Start Study Session ─────────────────────────────────────────────────────

router.post("/resources/:id/study", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [resource] = await db.select().from(libraryResourcesTable)
    .where(eq(libraryResourcesTable.id, id)).limit(1);
  if (!resource) { res.status(404).json({ error: "Resource not found" }); return; }

  const sourceTypeMap: Record<string, "video"|"audio"|"text"|"file"> = {
    video: "video", audio: "audio", text: "text", document: "file",
  };
  const obsSourceType = sourceTypeMap[resource.type] ?? "text";

  if (resource.observatorySessionId) {
    const [existing] = await db.select().from(observatorySessionsTable)
      .where(eq(observatorySessionsTable.id, resource.observatorySessionId)).limit(1);
    if (existing) {
      await db.update(libraryResourcesTable).set({
        progressStatus: "in_progress",
        lastStudiedAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(libraryResourcesTable.id, id));
      res.json({ sessionId: existing.id });
      return;
    }
  }

  const [session] = await db.insert(observatorySessionsTable).values({
    title: resource.title,
    description: resource.description || `Library resource: ${resource.title}`,
    sourceType: obsSourceType,
    sourceUrl: resource.fileUrl || resource.url || null,
    sourceText: resource.transcript ?? null,
    sourceFileName: resource.type === "document" ? resource.title : null,
  }).returning();

  await db.update(libraryResourcesTable).set({
    observatorySessionId: session.id,
    progressStatus: "in_progress",
    lastStudiedAt: new Date(),
    updatedAt: new Date(),
  }).where(eq(libraryResourcesTable.id, id));

  res.json({ sessionId: session.id });
});

// ─── Stats ───────────────────────────────────────────────────────────────────

router.get("/stats", async (_req, res): Promise<void> => {
  const notArchived = eq(libraryResourcesTable.isArchived, false);
  const [totalResult, inProgressResult, completedResult, archivedResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(libraryResourcesTable).where(notArchived),
    db.select({ count: sql<number>`count(*)::int` }).from(libraryResourcesTable)
      .where(and(notArchived, eq(libraryResourcesTable.progressStatus, "in_progress"))),
    db.select({ count: sql<number>`count(*)::int` }).from(libraryResourcesTable)
      .where(and(notArchived, eq(libraryResourcesTable.progressStatus, "completed"))),
    db.select({ count: sql<number>`count(*)::int` }).from(libraryResourcesTable)
      .where(eq(libraryResourcesTable.isArchived, true)),
  ]);

  const recentlyStudied = await db.select().from(libraryResourcesTable)
    .where(and(notArchived, eq(libraryResourcesTable.progressStatus, "in_progress")))
    .orderBy(desc(libraryResourcesTable.lastStudiedAt))
    .limit(4);

  res.json({
    total: totalResult[0]?.count ?? 0,
    inProgress: inProgressResult[0]?.count ?? 0,
    completed: completedResult[0]?.count ?? 0,
    archived: archivedResult[0]?.count ?? 0,
    recentlyStudied: recentlyStudied.map(fmtResource),
  });
});

export default router;
