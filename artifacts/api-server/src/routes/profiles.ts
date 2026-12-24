import { Router } from "express";
import { db } from "@workspace/db";
import {
  communicatorProfilesTable,
  communicatorPatternsTable,
  communicatorContentTable,
  vaultItemsTable,
} from "@workspace/db";
import { and, eq, ilike, or, desc, sql } from "drizzle-orm";
import { AiNotConfiguredError, openai } from "@workspace/integrations-openai-ai-server";

import { deleteFileIfUnused } from "../lib/files";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatProfile(p: typeof communicatorProfilesTable.$inferSelect) {
  return {
    id: p.id, name: p.name, slug: p.slug, category: p.category, country: p.country,
    styleSummary: p.styleSummary, strengths: p.strengths,
    signatureTraits: p.signatureTraits, overviewText: p.overviewText,
    toneProfile: p.toneProfile, patternCount: p.patternCount,
    contentCount: p.contentCount, isCustom: p.isCustom, createdAt: p.createdAt,
  };
}

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => (/^[A-Z]{2}$/.test(code) ? countryNames.of(code) ?? code : "unknown");

/**
 * The people worth showing the model for a search: those whose words match, then
 * one for every strength, so that a search in other words still has a good choice.
 */
function shortlist(everyone: (typeof communicatorProfilesTable.$inferSelect)[], query: string, size = 90) {
  if (everyone.length <= size) return everyone;
  // Compares the start of words, so "Nigerian storyteller" finds Nigeria and storytelling.
  const stem = (word: string) => word.slice(0, 5);
  const words = (text: string) => (text.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map(stem);
  const wanted = new Set(words(query));
  const score = (p: (typeof everyone)[number]) => {
    const has = new Set(words(`${p.name} ${countryName(p.country)} ${p.category} ${p.styleSummary} ${p.overviewText} ${p.strengths.join(" ")} ${p.signatureTraits.join(" ")}`));
    return [...wanted].filter((w) => has.has(w)).length;
  };
  const matching = everyone.map((p) => ({ p, n: score(p) })).filter(({ n }) => n > 0).sort((a, b) => b.n - a.n || b.p.patternCount - a.p.patternCount).slice(0, 50).map(({ p }) => p);
  const picked = new Set(matching);
  const strengths = new Set(matching.flatMap((p) => p.strengths));
  for (const p of [...everyone].sort((a, b) => b.patternCount - a.patternCount)) {
    if (picked.size >= size) break;
    if (p.strengths.some((s) => !strengths.has(s))) { picked.add(p); p.strengths.forEach((s) => strengths.add(s)); }
  }
  return [...picked];
}

// ─── List & Search ────────────────────────────────────────────────────────────

router.get("/", async (req, res): Promise<void> => {
  const { category, country, q } = req.query as { category?: string; country?: string; q?: string };
  const t = communicatorProfilesTable;
  // There are thousands of people, so the list leaves out what only a profile shows.
  const profiles = await db
    .select({
      id: t.id, name: t.name, slug: t.slug, category: t.category, country: t.country, styleSummary: t.styleSummary,
      tone: sql<string>`${t.toneProfile}->>'primary'`, patternCount: t.patternCount, isCustom: t.isCustom,
    })
    .from(t)
    .where(and(
      category && category !== "all" ? eq(t.category, category) : undefined,
      country ? eq(t.country, country) : undefined,
      q ? or(ilike(t.name, `%${q}%`), ilike(t.styleSummary, `%${q}%`)) : undefined,
    ))
    .orderBy(t.name);
  res.json(profiles);
});

router.post("/search", async (req, res): Promise<void> => {
  const { query: userQuery, country } = req.body as { query?: string; country?: string };
  if (!userQuery?.trim()) { res.status(400).json({ error: "query is required" }); return; }

  const everyone = await db.select().from(communicatorProfilesTable)
    .where(country ? eq(communicatorProfilesTable.country, country) : undefined).orderBy(communicatorProfilesTable.name);
  const allProfiles = shortlist(everyone, userQuery);
  const profileSummaries = allProfiles.map(p =>
    `id:${p.id} slug:${p.slug} name:${p.name} category:${p.category} country:${countryName(p.country)} style:"${p.styleSummary}" strengths:${p.strengths.join(",")} traits:${p.signatureTraits.join(",")}`
  ).join("\n");

  const prompt = `User wants: "${userQuery}"

Here are the communication experts. Return the best matches as JSON:
{
  "results": [
    {"slug": "slug-here", "reason": "1 sentence why this matches the query"}
  ]
}

Return top 6 matches maximum, ordered by relevance. ONLY return the JSON.

Profiles:
${profileSummaries}`;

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
    if (!objMatch) { res.json({ results: [] }); return; }
    const parsed = JSON.parse(objMatch[0]) as { results: Array<{ slug: string; reason: string }> };
    const slugs = (parsed.results ?? []).map(r => r.slug);
    const matched = allProfiles.filter(p => slugs.includes(p.slug));
    const ordered = slugs.map(slug => matched.find(p => p.slug === slug)).filter(Boolean);
    const reasons = Object.fromEntries((parsed.results ?? []).map(r => [r.slug, r.reason]));
    res.json({
      results: ordered.map(p => ({ ...formatProfile(p!), tone: p!.toneProfile.primary, matchReason: reasons[p!.slug] ?? "" }))
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Profile search failed");
    res.json({ results: [] });
  }
});

// ─── Single Profile ───────────────────────────────────────────────────────────

router.get("/:slug", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const [patterns, content] = await Promise.all([
    db.select().from(communicatorPatternsTable)
      .where(eq(communicatorPatternsTable.profileId, profile.id))
      .orderBy(communicatorPatternsTable.createdAt),
    db.select().from(communicatorContentTable)
      .where(eq(communicatorContentTable.profileId, profile.id))
      .orderBy(desc(communicatorContentTable.isSystem), communicatorContentTable.createdAt),
  ]);

  res.json({
    ...formatProfile(profile),
    patterns: patterns.map(p => ({
      id: p.id, type: p.type, name: p.name, content: p.content,
      formula: p.formula, explanation: p.explanation, examples: p.examples,
      practicePrompt: p.practicePrompt, tags: p.tags, vaultItemId: p.vaultItemId,
      createdAt: p.createdAt,
    })),
    content: content.map(c => ({
      id: c.id, title: c.title, sourceType: c.sourceType, url: c.url,
      description: c.description, isSystem: c.isSystem, isExtracted: c.isExtracted,
      addedBy: c.addedBy, createdAt: c.createdAt,
    })),
  });
});

// ─── Import Content ───────────────────────────────────────────────────────────

router.post("/:slug/import", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const { title, sourceType, url, description, sourceText } = req.body as {
    title?: string; sourceType?: string; url?: string; description?: string; sourceText?: string;
  };

  if (!title?.trim()) { res.status(400).json({ error: "title is required" }); return; }

  const [content] = await db.insert(communicatorContentTable).values({
    profileId: profile.id,
    title: title.trim(),
    sourceType: sourceType ?? "article",
    url: url?.trim() || null,
    description: description?.trim() || "",
    sourceText: sourceText?.trim() || null,
    isSystem: false,
    isExtracted: false,
  }).returning();

  await db.update(communicatorProfilesTable)
    .set({ contentCount: sql`${communicatorProfilesTable.contentCount} + 1` })
    .where(eq(communicatorProfilesTable.id, profile.id));

  res.status(201).json({
    id: content.id, title: content.title, sourceType: content.sourceType,
    url: content.url, description: content.description, isSystem: content.isSystem,
    isExtracted: content.isExtracted, createdAt: content.createdAt,
  });
});

// ─── Extract Patterns from Content ───────────────────────────────────────────

router.post("/:slug/content/:contentId/extract", async (req, res): Promise<void> => {
  const { slug, contentId } = req.params;
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const cid = parseInt(contentId, 10);
  const [content] = await db.select().from(communicatorContentTable)
    .where(eq(communicatorContentTable.id, cid)).limit(1);
  if (!content) { res.status(404).json({ error: "Content not found" }); return; }
  if (!content.sourceText) { res.status(400).json({ error: "No source text to extract from" }); return; }

  const prompt = `You are a communication intelligence expert analyzing ${profile.name}'s communication style.

Communication style: ${profile.styleSummary}

Analyze this text and extract 4-6 communication patterns, phrases, or structures:
"${content.sourceText.slice(0, 2000)}"

Return JSON:
{
  "items": [
    {
      "type": "pattern|phrase|structure|connector|tone_shift",
      "name": "3-5 word descriptive name",
      "content": "what this element does (1-2 sentences)",
      "formula": "structural notation or empty string",
      "explanation": "why this works psychologically (2 sentences)",
      "examples": ["example 1", "example 2", "example 3"],
      "practicePrompt": "specific practice challenge",
      "tags": ["tag1", "tag2", "tag3"]
    }
  ]
}

Return ONLY the JSON.`;

  type ExtractItem = { type: string; name: string; content: string; formula: string; explanation: string; examples: string[]; practicePrompt: string; tags: string[] };

  let items: ExtractItem[] = [];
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
      const parsed = JSON.parse(objMatch[0]) as { items?: ExtractItem[] };
      items = Array.isArray(parsed.items) ? parsed.items : [];
    }
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Pattern extraction failed");
    res.status(500).json({ error: "Extraction failed" }); return;
  }

  const savedPatterns = [];
  for (const item of items) {
    const vaultType = ["pattern","phrase","structure","connector","tone_shift"].includes(item.type)
      ? item.type as "pattern" | "phrase" | "structure" | "connector" | "tone_shift"
      : "pattern";

    const [vaultItem] = await db.insert(vaultItemsTable).values({
      type: vaultType,
      name: item.name,
      content: item.content,
      formula: item.formula ?? "",
      explanation: item.explanation ?? "",
      examples: item.examples ?? [],
      practicePrompt: item.practicePrompt ?? "",
      category: "workplace",
      secondaryTags: [...(item.tags ?? []), profile.slug, profile.category],
      tone: "semi-formal",
    }).returning();

    const [pattern] = await db.insert(communicatorPatternsTable).values({
      profileId: profile.id,
      type: item.type,
      name: item.name,
      content: item.content,
      formula: item.formula ?? "",
      explanation: item.explanation ?? "",
      examples: item.examples ?? [],
      practicePrompt: item.practicePrompt ?? "",
      category: "workplace",
      tags: [...(item.tags ?? []), profile.slug],
      vaultItemId: vaultItem.id,
    }).returning();

    savedPatterns.push(pattern);
  }

  await db.update(communicatorContentTable)
    .set({ isExtracted: true })
    .where(eq(communicatorContentTable.id, cid));

  await db.update(communicatorProfilesTable)
    .set({ patternCount: sql`${communicatorProfilesTable.patternCount} + ${savedPatterns.length}` })
    .where(eq(communicatorProfilesTable.id, profile.id));

  res.json({ extracted: savedPatterns.length, savedToVault: savedPatterns.length });
});

// ─── Extract Assets by Category (AI) ─────────────────────────────────────────

router.post("/:slug/content/:contentId/extract-assets", async (req, res): Promise<void> => {
  const { slug, contentId } = req.params;
  const { categoryId } = req.body as { categoryId?: string };
  if (!categoryId) { res.status(400).json({ error: "categoryId is required" }); return; }

  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const cid = parseInt(contentId, 10);
  const [content] = await db.select().from(communicatorContentTable)
    .where(eq(communicatorContentTable.id, cid)).limit(1);
  if (!content) { res.status(404).json({ error: "Content not found" }); return; }

  const CAT_MAP: Record<string, { label: string; promptDesc: string; withContext: boolean; contextLabel: string }> = {
    vocabulary:  { label: "Vocabulary",               promptDesc: "high-impact power words with their meaning and use in context",                                         withContext: false, contextLabel: "" },
    phrases:     { label: "Signature Phrases",        promptDesc: "verbatim signature phrases this communicator repeatedly uses",                                          withContext: false, contextLabel: "" },
    quotes:      { label: "Quotes",                   promptDesc: "notable memorable quotes",                                                                              withContext: true,  contextLabel: "occasion or speech where this was said" },
    openings:    { label: "Openings",                 promptDesc: "how this communicator begins speeches or conversations — opening hooks and techniques",                  withContext: true,  contextLabel: "type of setting (speech, interview, meeting)" },
    closings:    { label: "Closings",                 promptDesc: "how this communicator ends and lands their message — closing techniques",                               withContext: true,  contextLabel: "type of setting" },
    connectors:  { label: "Connectors",               promptDesc: "transition and linking words or short phrases used to connect ideas smoothly",                          withContext: false, contextLabel: "" },
    structures:  { label: "Sentence Structures",      promptDesc: "sentence framework templates using [PLACEHOLDER] slots for the variable parts",                        withContext: false, contextLabel: "" },
    patterns:    { label: "Communication Patterns",   promptDesc: "named multi-step communication techniques (e.g., Empathy + Evidence + Solution)",                      withContext: false, contextLabel: "" },
    tone_shifts: { label: "Tone Shifts",              promptDesc: "moments where emotional register shifts (e.g., Calm → Urgent when making the key ask)",                withContext: true,  contextLabel: "why this shift happens" },
    frameworks:  { label: "Storytelling Frameworks",  promptDesc: "narrative structure blueprints (e.g., Problem → Struggle → Turning Point → Victory → Lesson)",        withContext: false, contextLabel: "" },
    analogies:   { label: "Analogies",                promptDesc: "memorable comparisons or analogies used to make complex ideas concrete",                                withContext: true,  contextLabel: "what concept this analogy explains" },
    reframing:   { label: "Reframing Techniques",     promptDesc: "how they flip perspective or reframe problems as opportunities (e.g., Failure → Feedback)",           withContext: false, contextLabel: "" },
    questions:   { label: "Powerful Questions",       promptDesc: "questions used to shift thinking, challenge assumptions, or open up possibility",                      withContext: true,  contextLabel: "when or why they ask this" },
    objections:  { label: "Objection Handling",       promptDesc: "how they respond to pushback, resistance, or hard challenges",                                         withContext: true,  contextLabel: "type of objection being handled" },
    emotional:   { label: "Emotional Triggers",       promptDesc: "emotional states deliberately invoked and how they create that movement in the audience",              withContext: true,  contextLabel: "when they invoke this emotion" },
    moves:       { label: "Signature Moves",          promptDesc: "unique repeatable communication signatures that define their style",                                    withContext: true,  contextLabel: "when or how they typically use this" },
    blueprints:  { label: "Communication Blueprints", promptDesc: "full communication sequences from open to close — complete multi-step templates",                      withContext: false, contextLabel: "" },
  };

  const cat = CAT_MAP[categoryId];
  if (!cat) { res.status(400).json({ error: "Invalid categoryId" }); return; }

  const hasText = content.sourceText && content.sourceText.length > 50;
  const textSection = hasText ? `\n\nResource excerpt:\n"${content.sourceText!.slice(0, 2000)}"` : "";
  const exShape = cat.withContext
    ? `{ "content": "...", "context": "${cat.contextLabel}" }`
    : `{ "content": "..." }`;

  const prompt = `You are a communication intelligence expert specialising in ${profile.name}'s style.

Communicator: ${profile.name} (${profile.category})
Style summary: ${profile.styleSummary}
Signature traits: ${profile.signatureTraits.join(", ")}

Resource being studied: "${content.title}" (type: ${content.sourceType})${textSection}
${!hasText ? `\nNote: Use your expert knowledge of ${profile.name}'s documented speeches, writings, and public communication.` : ""}

Task: Extract 4–6 authentic examples of "${cat.label}" — specifically: ${cat.promptDesc}.
Make each example distinct, high-quality, and true to ${profile.name}'s documented style.
Keep each one under 60 words. Never return an empty list: if you can't recall exact words, paraphrase how they do it.

Return ONLY this JSON (no explanation, no markdown):
{
  "suggestions": [${exShape}, ...]
}`;

  try {
    // The model sometimes answers with an empty list or broken JSON, and a second go usually works.
    let suggestions: Array<{ content?: string; context?: string }> = [];
    for (let attempt = 0; attempt < 2 && !suggestions.length; attempt++) {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        max_completion_tokens: 3000,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      const raw = completion.choices[0]?.message?.content ?? "";
      try {
        const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? "{}") as { suggestions?: typeof suggestions };
        suggestions = parsed.suggestions ?? [];
      } catch (err) {
        if (attempt) throw err;
      }
    }
    res.json({ suggestions: suggestions.slice(0, 6).map(s => ({ content: s.content ?? "", context: s.context ?? "" })) });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Asset extraction failed");
    res.status(500).json({ error: "Extraction failed" });
  }
});

// ─── Style Comparison (GPT) ───────────────────────────────────────────────────

router.post("/:slug/compare", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const { userText } = req.body as { userText?: string };

  if (!userText?.trim()) { res.status(400).json({ error: "userText is required" }); return; }
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const patterns = await db.select().from(communicatorPatternsTable)
    .where(eq(communicatorPatternsTable.profileId, profile.id));

  const prompt = `Compare this user's text to ${profile.name}'s communication style.

${profile.name}'s style: ${profile.styleSummary}
Signature traits: ${profile.signatureTraits.join(", ")}
Key patterns: ${patterns.slice(0, 4).map(p => p.name).join(", ")}

User's text:
"${userText.slice(0, 1000)}"

Return JSON:
{
  "similarityScore": 0-100,
  "strengths": ["strength 1", "strength 2"],
  "gaps": ["gap 1", "gap 2"],
  "topMatchingTrait": "the one thing they do most like ${profile.name}",
  "topImprovementArea": "the most important thing to develop to match ${profile.name}",
  "advice": "2-3 sentences of specific advice"
}

Return ONLY the JSON.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 800,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });
    const raw = (completion.choices[0]?.message?.content ?? "")
      .replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const objMatch = raw.match(/\{[\s\S]*\}/);
    if (!objMatch) { res.json({ similarityScore: 0, advice: "Unable to compare." }); return; }
    const result = JSON.parse(objMatch[0]);
    res.json({ communicator: { name: profile.name, slug: profile.slug }, ...result });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Style compare failed");
    res.status(500).json({ error: "Comparison failed" });
  }
});

// ─── Create Custom Profile ───────────────────────────────────────────────────

router.post("/", async (req, res): Promise<void> => {
  const { name, category, country, styleSummary, strengths, signatureTraits, overviewText } = req.body as {
    name?: string; category?: string; country?: string; styleSummary?: string;
    strengths?: string[]; signatureTraits?: string[]; overviewText?: string;
  };
  if (!name?.trim()) { res.status(400).json({ error: "name is required" }); return; }
  if (!category?.trim()) { res.status(400).json({ error: "category is required" }); return; }
  if (!styleSummary?.trim()) { res.status(400).json({ error: "styleSummary is required" }); return; }

  // Generate a unique slug
  const baseSlug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let slug = baseSlug;
  let suffix = 1;
  while (true) {
    const [existing] = await db.select({ id: communicatorProfilesTable.id })
      .from(communicatorProfilesTable).where(eq(communicatorProfilesTable.slug, slug)).limit(1);
    if (!existing) break;
    slug = `${baseSlug}-${suffix++}`;
  }

  try {
    const [profile] = await db.insert(communicatorProfilesTable).values({
      name: name.trim(),
      slug,
      category: category.trim(),
      country: country && /^[A-Z]{2}$/.test(country) ? country : "",
      styleSummary: styleSummary.trim(),
      strengths: Array.isArray(strengths) ? strengths.filter(Boolean) : [],
      signatureTraits: Array.isArray(signatureTraits) ? signatureTraits.filter(Boolean) : [],
      overviewText: overviewText?.trim() ?? "",
      toneProfile: { primary: "", secondary: "", arc: [], formality: "semi-formal", energy: "medium" },
      isCustom: true,
    }).returning();
    res.status(201).json(formatProfile(profile));
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    req.log.error({ err }, "Create profile failed");
    res.status(500).json({ error: "Failed to create profile" });
  }
});

// ─── Delete Custom Profile ────────────────────────────────────────────────────

router.delete("/:slug", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }
  if (!profile.isCustom) { res.status(403).json({ error: "Only custom profiles can be deleted" }); return; }
  await db.delete(communicatorProfilesTable).where(eq(communicatorProfilesTable.id, profile.id));
  res.json({ ok: true });
});

// ─── Voice Chat / Language Partner ────────────────────────────────────────────

router.post("/:slug/voice-chat", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const { scenario, scenarioLabel, history, userMessage } = req.body as {
    scenario?: string;
    scenarioLabel?: string;
    history?: Array<{ role: "user" | "assistant"; content: string }>;
    userMessage?: string;
  };

  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const patterns = await db.select().from(communicatorPatternsTable)
    .where(eq(communicatorPatternsTable.profileId, profile.id)).limit(5);

  const tone = profile.toneProfile as { primary?: string; secondary?: string; formality?: string; energy?: string } | null;
  const patternList = patterns.map(p => `- ${p.name}: ${p.content}`).join("\n");

  const systemPrompt = `You are a practice partner modelled on the public speaking style of ${profile.name}, the renowned ${profile.category} communicator.

About them: ${profile.overviewText ?? profile.styleSummary}
Communication style: ${profile.styleSummary}
${profile.signatureTraits.length > 0 ? `Signature traits: ${profile.signatureTraits.join(", ")}` : ""}${tone ? `\nTone: ${tone.primary ?? ""} primary, ${tone.secondary ?? ""} secondary, ${tone.formality ?? ""} formality, ${tone.energy ?? ""} energy` : ""}${patternList ? `\n\nYour signature communication patterns:\n${patternList}` : ""}

Scenario: ${scenarioLabel ?? scenario ?? "Free conversation"}
${scenario ? `Context: ${scenario}` : ""}

RULES:
- Speak in the style of ${profile.name} throughout.
- Use their communication style, patterns, and vocabulary.
- Keep each response to 2–4 sentences — conversational, not monologues.
- Be engaging, challenging, and authentic to ${profile.name}'s known style.
- Do not present invented statements as real quotes from ${profile.name}. If the user sincerely asks, say you are an AI practice partner.
- If this is the opening message (no prior user turn), set the scene and begin naturally.`;

  const messages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
    { role: "system", content: systemPrompt },
    ...(history ?? []),
    ...(userMessage?.trim() ? [{ role: "user" as const, content: userMessage.trim() }] : []),
  ];

  const completion = await openai.chat.completions.create({
    model: "gpt-4.1",
    max_completion_tokens: 300,
    messages,
  });

  const reply = completion.choices[0]?.message?.content?.trim();
  if (!reply) throw new Error("The model returned no reply");
  res.json({ reply });
});

// ─── Add Pattern Manually ─────────────────────────────────────────────────────

router.post("/:slug/patterns", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const { type, name, content, formula, explanation, examples, practicePrompt, tags, saveToVault } = req.body as {
    type?: string; name?: string; content?: string; formula?: string;
    explanation?: string; examples?: string[]; practicePrompt?: string; tags?: string[]; saveToVault?: boolean;
  };
  if (!name?.trim()) { res.status(400).json({ error: "name is required" }); return; }
  if (!content?.trim()) { res.status(400).json({ error: "content is required" }); return; }

  const validTypes = ["pattern","phrase","structure","connector","tone_shift","vocabulary","template"] as const;
  const patternType = validTypes.includes(type as typeof validTypes[number]) ? type as string : "pattern";

  let vaultItemId: number | null = null;
  if (saveToVault) {
    try {
      const [vaultItem] = await db.insert(vaultItemsTable).values({
        type: patternType as typeof validTypes[number],
        name: name.trim(),
        content: content.trim(),
        formula: formula?.trim() ?? "",
        explanation: explanation?.trim() ?? "",
        examples: Array.isArray(examples) ? examples.filter(Boolean) : [],
        practicePrompt: practicePrompt?.trim() ?? "",
        category: "workplace",
        tone: "semi-formal",
        sourcePerson: profile.name,
        secondaryTags: [...(Array.isArray(tags) ? tags : []), profile.slug, profile.category],
      }).returning();
      vaultItemId = vaultItem.id;
    } catch { /* vault save optional, don't block */ }
  }

  const [pattern] = await db.insert(communicatorPatternsTable).values({
    profileId: profile.id,
    type: patternType,
    name: name.trim(),
    content: content.trim(),
    formula: formula?.trim() ?? "",
    explanation: explanation?.trim() ?? "",
    examples: Array.isArray(examples) ? examples.filter(Boolean) : [],
    practicePrompt: practicePrompt?.trim() ?? "",
    category: "workplace",
    tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
    vaultItemId,
  }).returning();

  await db.update(communicatorProfilesTable)
    .set({ patternCount: sql`${communicatorProfilesTable.patternCount} + 1` })
    .where(eq(communicatorProfilesTable.id, profile.id));

  res.status(201).json({
    id: pattern.id, type: pattern.type, name: pattern.name, content: pattern.content,
    formula: pattern.formula, explanation: pattern.explanation, examples: pattern.examples,
    practicePrompt: pattern.practicePrompt, tags: pattern.tags, vaultItemId: pattern.vaultItemId,
  });
});

// ─── Delete Pattern ───────────────────────────────────────────────────────────

router.delete("/:slug/patterns/:patternId", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const patternId = parseInt(req.params.patternId, 10);
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }
  const [deleted] = await db.delete(communicatorPatternsTable)
    .where(and(eq(communicatorPatternsTable.id, patternId), eq(communicatorPatternsTable.profileId, profile.id)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  await db.update(communicatorProfilesTable)
    .set({ patternCount: sql`GREATEST(0, ${communicatorProfilesTable.patternCount} - 1)` })
    .where(eq(communicatorProfilesTable.id, profile.id));
  res.json({ ok: true });
});

// ─── Delete Content Item ──────────────────────────────────────────────────────

router.delete("/:slug/content/:contentId", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const contentId = parseInt(req.params.contentId, 10);
  const [profile] = await db.select().from(communicatorProfilesTable)
    .where(eq(communicatorProfilesTable.slug, slug)).limit(1);
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }
  const [deleted] = await db.delete(communicatorContentTable)
    .where(and(eq(communicatorContentTable.id, contentId), eq(communicatorContentTable.profileId, profile.id)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  await deleteFileIfUnused(deleted.url);
  await db.update(communicatorProfilesTable)
    .set({ contentCount: sql`GREATEST(0, ${communicatorProfilesTable.contentCount} - 1)` })
    .where(eq(communicatorProfilesTable.id, profile.id));
  res.json({ ok: true });
});

export default router;
