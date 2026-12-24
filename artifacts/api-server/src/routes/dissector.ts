import { Router } from "express";
import { db } from "@workspace/db";
import { dissectorAnalysesTable, vaultItemsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { AnalyzeContentBody } from "@workspace/api-zod";
import { AiNotConfiguredError, openai, speechToText } from "@workspace/integrations-openai-ai-server";
import * as cheerio from "cheerio";
import { YoutubeTranscript } from "youtube-transcript";


import { deleteFile, findFile, readFile } from "../lib/files";
import { extractText } from "../lib/extract-text";
import { fetchPublicPage } from "../lib/public-fetch";

const router = Router();

// ─── Types ────────────────────────────────────────────────────────────────────

type AnalysisResult = {
  detectedPatterns: Array<{ name: string; excerpt: string; confidence: number }>;
  extractedPhrases: Array<{ phrase: string; use: string }>;
  extractedConnectors: string[];
  extractedStructures: Array<{ name: string; template: string }>;
  toneShifts: Array<{ from: string; to: string; trigger: string }>;
  extractedVocabulary: string[];
  formulaSequence: string;
  overallTone: string;
  insights: string[];
};

type VaultItemInput = {
  type: "pattern" | "vocabulary" | "phrase" | "connector" | "structure" | "tone_shift";
  name: string;
  content: string;
  formula: string;
  explanation: string;
  examples: string[];
  practicePrompt: string;
  category: string;
  secondaryTags: string[];
  tone: string;
};

// ─── Core extraction ──────────────────────────────────────────────────────────

async function analyzeText(text: string): Promise<AnalysisResult> {
  const prompt = `You are a communication intelligence analyst. Analyze the text and return a JSON object with EXACTLY these fields:

{
  "detectedPatterns": [
    { "name": "pattern name", "excerpt": "quote from text demonstrating it", "confidence": 0-100 }
  ],
  "extractedPhrases": [
    { "phrase": "exact verbatim reusable phrase from text", "use": "when/how to use this phrase" }
  ],
  "extractedConnectors": ["however", "therefore", "as a result", ...],
  "extractedStructures": [
    { "name": "structure name", "template": "[OPENER], [CONTEXT], and therefore [CONCLUSION]" }
  ],
  "toneShifts": [
    { "from": "assertive", "to": "empathetic", "trigger": "brief description of what caused the shift" }
  ],
  "extractedVocabulary": ["word1", "word2", ...],
  "formulaSequence": "Pattern1 → Pattern2 → Pattern3",
  "overallTone": "collaborative|assertive|diplomatic|neutral|empathetic|confrontational",
  "insights": ["insight1", "insight2", "insight3"]
}

Rules:
- detectedPatterns: use ONLY these names: Empathy Bridge, Reframe, Evidence Stack, Alignment Hook, Neutral Framing, Action Step, Future Pacing, Power Pause, Clarifying Question, Validation First. Include 0-5 patterns.
- extractedPhrases: 3-6 reusable phrases/sentences from the text that could be repurposed in other contexts.
- extractedConnectors: 4-10 transition words or linking phrases used (e.g. "however", "what this means is", "building on that").
- extractedStructures: 2-4 sentence framework templates with [PLACEHOLDER] slots extracted from how sentences are constructed.
- toneShifts: 0-3 noticeable shifts in emotional register or communication style, or empty array if none.
- extractedVocabulary: 6-12 high-impact sophisticated words.
- formulaSequence: detected pattern sequence joined with →, or "No clear formula detected".
- insights: 3 specific, actionable observations about communication quality.

Text to analyze:
"""
${text.slice(0, 8000)}
"""

Return ONLY the JSON object, no other text.`;

  const defaults: AnalysisResult = {
    detectedPatterns: [],
    extractedPhrases: [],
    extractedConnectors: [],
    extractedStructures: [],
    toneShifts: [],
    extractedVocabulary: [],
    formulaSequence: "No clear formula detected",
    overallTone: "neutral",
    insights: [],
  };

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 1500,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });
  const raw = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("The model returned no analysis");
  const parsed = JSON.parse(jsonMatch[0]) as Partial<AnalysisResult>;
  return {
    detectedPatterns: parsed.detectedPatterns ?? defaults.detectedPatterns,
    extractedPhrases: parsed.extractedPhrases ?? defaults.extractedPhrases,
    extractedConnectors: parsed.extractedConnectors ?? defaults.extractedConnectors,
    extractedStructures: parsed.extractedStructures ?? defaults.extractedStructures,
    toneShifts: parsed.toneShifts ?? defaults.toneShifts,
    extractedVocabulary: parsed.extractedVocabulary ?? defaults.extractedVocabulary,
    formulaSequence: parsed.formulaSequence ?? defaults.formulaSequence,
    overallTone: parsed.overallTone ?? defaults.overallTone,
    insights: parsed.insights ?? defaults.insights,
  };
}

// ─── Save analysis to DB ──────────────────────────────────────────────────────

async function saveAndRespond(
  res: Parameters<Router>[1],
  inputText: string,
  source: string,
  result: AnalysisResult,
  extractedFrom?: string,
) {
  const [analysis] = await db
    .insert(dissectorAnalysesTable)
    .values({
      inputText: inputText.slice(0, 10000),
      source,
      detectedPatterns: result.detectedPatterns,
      extractedVocabulary: result.extractedVocabulary,
      extractedPhrases: result.extractedPhrases,
      extractedConnectors: result.extractedConnectors,
      extractedStructures: result.extractedStructures,
      toneShifts: result.toneShifts,
      formulaSequence: result.formulaSequence,
      overallTone: result.overallTone,
      insights: result.insights,
    })
    .returning();

  res.json({
    id: analysis.id,
    inputText: analysis.inputText,
    source: analysis.source,
    extractedFrom,
    detectedPatterns: analysis.detectedPatterns as AnalysisResult["detectedPatterns"],
    extractedPhrases: analysis.extractedPhrases as AnalysisResult["extractedPhrases"],
    extractedConnectors: analysis.extractedConnectors,
    extractedStructures: analysis.extractedStructures as AnalysisResult["extractedStructures"],
    toneShifts: analysis.toneShifts as AnalysisResult["toneShifts"],
    extractedVocabulary: analysis.extractedVocabulary,
    formulaSequence: analysis.formulaSequence,
    overallTone: analysis.overallTone,
    insights: analysis.insights,
    createdAt: analysis.createdAt.toISOString(),
  });
}

// ─── Text / Conversation ─────────────────────────────────────────────────────

router.post("/analyze", async (req, res): Promise<void> => {
  const body = AnalyzeContentBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const { text, source } = body.data;
  const result = await analyzeText(text);
  await saveAndRespond(res, text, source ?? "text", result);
});

// ─── URL Extraction ──────────────────────────────────────────────────────────

function isYouTubeUrl(url: string) {
  return /youtube\.com\/watch|youtu\.be\//.test(url);
}

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

router.post("/from-url", async (req, res): Promise<void> => {
  const { url } = req.body as { url?: string };
  if (!url?.trim()) { res.status(400).json({ error: "URL is required" }); return; }

  let extractedText = "";
  let extractedFrom = url;

  try {
    if (isYouTubeUrl(url)) {
      const videoId = extractYouTubeId(url);
      if (!videoId) { res.status(400).json({ error: "Could not extract YouTube video ID" }); return; }
      const transcript = await YoutubeTranscript.fetchTranscript(videoId);
      extractedText = transcript.map(t => t.text).join(" ");
    } else {
      const resp = await fetchPublicPage(url);
      if (!resp.ok) { res.status(400).json({ error: `Could not fetch URL: ${resp.status}` }); return; }
      const html = await resp.text();
      const $ = cheerio.load(html);
      $("script, style, nav, header, footer, iframe, noscript, aside").remove();
      const title = $("title").text().trim();
      if (title) extractedFrom = title;
      const body = $("article, main, [role='main'], .post-content, .entry-content, .content").first();
      extractedText = (body.length ? body.text() : $("body").text())
        .replace(/\s+/g, " ").trim().slice(0, 12000);
    }
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    res.status(400).json({ error: `Failed to extract content: ${err instanceof Error ? err.message : "Unknown error"}` });
    return;
  }

  if (extractedText.trim().length < 50) {
    res.status(400).json({ error: "Not enough text could be extracted. Try a different page or paste the text directly." });
    return;
  }

  const result = await analyzeText(extractedText);
  await saveAndRespond(res, extractedText, "url", result, extractedFrom);
});

// ─── Uploaded files ──────────────────────────────────────────────────────────

/** Loads an upload and removes it from storage, since only the extracted text is kept. */
async function takeUpload(fileId: unknown) {
  const file = await findFile(fileId);
  if (!file) return null;
  const data = await readFile(file);
  await deleteFile(file.id);
  return data && { name: file.name, data };
}

router.post("/from-file", async (req, res): Promise<void> => {
  const file = await takeUpload((req.body as { fileId?: unknown }).fileId);
  if (!file) { res.status(400).json({ error: "No file uploaded" }); return; }

  let text: string | null;
  try {
    text = await extractText(file.name, file.data);
  } catch (err) {
    req.log.warn({ err }, "Text extraction failed");
    res.status(400).json({ error: "That file couldn't be read. Try another copy, or paste the text." }); return;
  }
  if (text === null) { res.status(400).json({ error: "Unsupported file type. Upload a PDF, DOCX, or TXT file." }); return; }
  text = text.replace(/\s+/g, " ").trim();
  if (text.length < 20) { res.status(400).json({ error: "The file appears empty or unreadable." }); return; }

  const result = await analyzeText(text);
  await saveAndRespond(res, text, "file", result, file.name);
});

router.post("/from-audio", async (req, res): Promise<void> => {
  const file = await takeUpload((req.body as { fileId?: unknown }).fileId);
  if (!file) { res.status(400).json({ error: "No audio file uploaded" }); return; }

  let transcript = "";
  try {
    transcript = await speechToText(file.data);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    res.status(400).json({ error: `Transcription failed: ${err instanceof Error ? err.message : "Unknown error"}` }); return;
  }
  if (!transcript.trim()) { res.status(400).json({ error: "No speech detected in the audio file." }); return; }

  const result = await analyzeText(transcript);
  await saveAndRespond(res, transcript, "audio", result, file.name);
});

// ─── Generate vault items from dissection ─────────────────────────────────────

async function generateVaultItems(analysis: {
  id: number;
  inputText: string;
  detectedPatterns: unknown;
  extractedVocabulary: string[];
  extractedPhrases: unknown;
  extractedConnectors: string[];
  extractedStructures: unknown;
  toneShifts: unknown;
  formulaSequence: string;
  overallTone: string;
}): Promise<VaultItemInput[]> {
  const patterns = analysis.detectedPatterns as Array<{ name: string; excerpt: string; confidence: number }>;
  const phrases = analysis.extractedPhrases as Array<{ phrase: string; use: string }>;
  const structures = analysis.extractedStructures as Array<{ name: string; template: string }>;
  const toneShifts = analysis.toneShifts as Array<{ from: string; to: string; trigger: string }>;

  const prompt = `You are a communication intelligence classifier. Generate structured vault items from this dissection.

Source text excerpt: "${analysis.inputText.slice(0, 300)}"

Extraction data:
- Patterns (top 3): ${JSON.stringify(patterns.slice(0, 3).map(p => ({ name: p.name, excerpt: p.excerpt.slice(0, 80) })))}
- Phrases (top 3): ${JSON.stringify((phrases ?? []).slice(0, 3))}
- Connectors (top 4): ${JSON.stringify((analysis.extractedConnectors ?? []).slice(0, 4))}
- Structures (top 2): ${JSON.stringify((structures ?? []).slice(0, 2))}
- Tone Shifts (top 2): ${JSON.stringify((toneShifts ?? []).slice(0, 2))}
- Vocabulary (top 4): ${JSON.stringify((analysis.extractedVocabulary ?? []).slice(0, 4))}
- Formula: ${analysis.formulaSequence}
- Overall Tone: ${analysis.overallTone}

Return a JSON object with an "items" key containing an array of vault items. Each item must have these exact fields:
{
  "items": [
    {
      "type": "pattern|phrase|connector|structure|tone_shift|vocabulary",
      "name": "short memorable name",
      "content": "1-2 sentence description of this element and what it does",
      "formula": "short formula notation or empty string",
      "explanation": "2-3 sentences explaining WHY this works psychologically or communicatively",
      "examples": ["Example sentence 1", "Example sentence 2", "Example sentence 3"],
      "practicePrompt": "A specific scenario-based challenge for practicing this",
      "category": "interview|workplace|leadership|conflict|negotiation|networking|casual|high_stakes",
      "secondaryTags": ["tag1", "tag2"],
      "tone": "formal|semi-formal|informal"
    }
  ]
}

Rules:
- Create one item per detected pattern (type: "pattern")
- Create one item per extracted phrase (type: "phrase")
- Create 2-3 connector items grouped by theme, e.g. "Contrast Connectors" (type: "connector")
- Create one item per extracted structure (type: "structure")
- Create one item per tone shift (type: "tone_shift")
- Create 2-3 vocabulary items for the most impactful words (type: "vocabulary")
- secondaryTags: pick 2-3 from: empathy, persuasion, assertiveness, storytelling, clarity, confidence, diplomacy, strategy, reframing, rapport, transition, structure, tone, impact
- Keep all content specific, practical, and grounded in the source text

Return ONLY the JSON object, no markdown, no extra text.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 6000,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = (completion.choices[0]?.message?.content ?? "")
      .replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    // Try parsing as object with items key first, then bare array
    const objMatch = raw.match(/\{[\s\S]*\}/);
    const arrMatch = raw.match(/\[[\s\S]*\]/);
    let items: VaultItemInput[] = [];
    if (objMatch) {
      const parsed = JSON.parse(objMatch[0]) as { items?: VaultItemInput[] };
      items = Array.isArray(parsed.items) ? parsed.items : (Array.isArray(parsed) ? parsed as unknown as VaultItemInput[] : []);
    } else if (arrMatch) {
      items = JSON.parse(arrMatch[0]) as VaultItemInput[];
    } else {
      throw new Error(`No JSON found. Raw: ${raw.slice(0, 200)}`);
    }
    return items.filter(it => it.type && it.name && it.content);
  } catch (err) {
    console.error("[auto-save] generateVaultItems failed:", err instanceof Error ? err.message : String(err));
    // Minimal fallback
    const fallback: VaultItemInput[] = [];
    for (const p of patterns.slice(0, 2)) {
      fallback.push({
        type: "pattern",
        name: p.name,
        content: p.excerpt.slice(0, 120),
        formula: analysis.formulaSequence,
        explanation: `The ${p.name} pattern was detected with ${p.confidence}% confidence in this text.`,
        examples: [`"${p.excerpt.slice(0, 100)}"`],
        practicePrompt: `Practice using the ${p.name} pattern in a workplace conversation.`,
        category: "workplace",
        secondaryTags: ["communication"],
        tone: "semi-formal",
      });
    }
    for (const word of analysis.extractedVocabulary.slice(0, 3)) {
      fallback.push({
        type: "vocabulary",
        name: word,
        content: `High-impact word detected in ${analysis.overallTone} communication context.`,
        formula: "",
        explanation: `Using "${word}" signals sophistication and precision in professional contexts.`,
        examples: [`Consider using "${word}" when you need to convey authority.`],
        practicePrompt: `Use "${word}" naturally in a professional email or meeting context.`,
        category: "workplace",
        secondaryTags: ["vocabulary", "clarity"],
        tone: "semi-formal",
      });
    }
    return fallback;
  }
}

// ─── Classify for Vault (legacy — kept for compatibility) ─────────────────────

router.post("/:id/classify", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [analysis] = await db
    .select()
    .from(dissectorAnalysesTable)
    .where(eq(dissectorAnalysesTable.id, id))
    .limit(1);

  if (!analysis) { res.status(404).json({ error: "Dissection not found" }); return; }

  const patterns = analysis.detectedPatterns as Array<{ name: string; excerpt: string; confidence: number }>;

  const prompt = `You are a communication intelligence classifier. Given a dissection result, generate a structured vault preview.

Dissection data:
- Detected patterns: ${JSON.stringify(patterns.map(p => p.name))}
- Extracted vocabulary: ${JSON.stringify(analysis.extractedVocabulary)}
- Formula sequence: ${analysis.formulaSequence}
- Overall tone: ${analysis.overallTone}
- Source text (first 400 chars): "${analysis.inputText.slice(0, 400)}"

Return a JSON object:
{
  "category": "one of: interview|workplace|leadership|conflict|negotiation|networking|casual|high_stakes",
  "categoryLabel": "human-readable label",
  "tone": "formal|semi-formal|informal",
  "secondaryTags": ["empathy","persuasion","assertiveness","storytelling","clarity","confidence","diplomacy","strategy","reframing","rapport"],
  "items": [
    { "type": "pattern", "name": "...", "content": "...", "formula": "..." },
    { "type": "vocabulary", "name": "...", "content": "..." },
    { "type": "phrase", "name": "...", "content": "..." }
  ]
}

Include items for: detected patterns, key vocabulary, notable phrases.
Return ONLY the JSON object.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON returned");
    const classified = JSON.parse(jsonMatch[0]) as {
      category: string;
      categoryLabel: string;
      tone: string;
      secondaryTags: string[];
      items: Array<{ type: string; name: string; content: string; formula?: string }>;
    };
    res.json({ dissectionId: id, ...classified });
  } catch {
    res.json({
      dissectionId: id,
      category: "workplace",
      categoryLabel: "Workplace Communication",
      tone: analysis.overallTone === "formal" ? "formal" : "semi-formal",
      secondaryTags: ["communication", "clarity"],
      items: [
        ...patterns.slice(0, 3).map(p => ({ type: "pattern", name: p.name, content: p.excerpt, formula: analysis.formulaSequence })),
        ...analysis.extractedVocabulary.slice(0, 3).map(w => ({ type: "vocabulary", name: w, content: `Power word in ${analysis.overallTone} context` })),
      ],
    });
  }
});

// ─── Auto-save: classify + save all items to Vault ────────────────────────────

router.post("/:id/auto-save", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [analysis] = await db
    .select()
    .from(dissectorAnalysesTable)
    .where(eq(dissectorAnalysesTable.id, id))
    .limit(1);

  if (!analysis) { res.status(404).json({ error: "Dissection not found" }); return; }

  const items = await generateVaultItems(analysis);

  if (!items.length) {
    res.json({ saved: 0, items: [], breakdown: {} });
    return;
  }

  const saved = await db.insert(vaultItemsTable).values(
    items.map(it => ({
      dissectionId: id,
      type: it.type,
      name: it.name,
      content: it.content,
      formula: it.formula ?? "",
      explanation: it.explanation ?? "",
      examples: it.examples ?? [],
      practicePrompt: it.practicePrompt ?? "",
      category: it.category ?? "workplace",
      secondaryTags: it.secondaryTags ?? [],
      tone: it.tone ?? "neutral",
    }))
  ).returning();

  const breakdown: Record<string, number> = {};
  for (const item of saved) breakdown[item.type] = (breakdown[item.type] ?? 0) + 1;

  res.json({ saved: saved.length, breakdown, items: saved });
});

// ─── History ─────────────────────────────────────────────────────────────────

router.get("/history", async (req, res): Promise<void> => {
  const analyses = await db
    .select()
    .from(dissectorAnalysesTable)
    .orderBy(desc(dissectorAnalysesTable.createdAt))
    .limit(20);

  res.json(
    analyses.map((a) => ({
      id: a.id,
      inputText: a.inputText,
      source: a.source,
      detectedPatterns: a.detectedPatterns as Array<{ name: string; excerpt: string; confidence: number }>,
      extractedPhrases: a.extractedPhrases as Array<{ phrase: string; use: string }>,
      extractedConnectors: a.extractedConnectors,
      extractedStructures: a.extractedStructures as Array<{ name: string; template: string }>,
      toneShifts: a.toneShifts as Array<{ from: string; to: string; trigger: string }>,
      extractedVocabulary: a.extractedVocabulary,
      formulaSequence: a.formulaSequence,
      overallTone: a.overallTone,
      insights: a.insights,
      createdAt: a.createdAt.toISOString(),
    }))
  );
});

export default router;
