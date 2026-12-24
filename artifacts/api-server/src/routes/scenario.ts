import { Router } from "express";
import { db } from "@workspace/db";
import { patternsTable } from "@workspace/db";
import { SearchScenarioBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/search", async (req, res): Promise<void> => {
  const body = SearchScenarioBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { situation } = body.data;

  const allPatterns = await db.select().from(patternsTable);
  const patternNames = allPatterns.map(p => p.name).join(", ");

  const prompt = `You are a communication strategy expert. A user has described a real-life situation they need help navigating.

Situation: "${situation}"

Available communication patterns: ${patternNames}

Analyze the situation and return a JSON object with exactly these fields:
{
  "recommendedPatternNames": ["PatternName1", "PatternName2", "PatternName3"],
  "strategySequence": "Pattern1 → Pattern2 → Pattern3",
  "vocabularySuggestions": ["word1", "word2", "word3", "word4", "word5"],
  "toneSuggestion": "brief description of the ideal tone for this situation",
  "stepByStepGuide": [
    "Step 1: ...",
    "Step 2: ...",
    "Step 3: ...",
    "Step 4: ...",
    "Step 5: ..."
  ]
}

- recommendedPatternNames: exactly 3 patterns from the available list that best fit this situation
- strategySequence: those 3 patterns joined with →
- vocabularySuggestions: 5 specific words or phrases that will be powerful in this situation
- toneSuggestion: 4-8 words describing the ideal communication tone
- stepByStepGuide: exactly 5 concrete, actionable steps tailored to this specific situation

Return ONLY the JSON object, no other text.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 600,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });
  const json = completion.choices[0]?.message?.content?.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error("The model returned no strategy");
  const {
    recommendedPatternNames = [],
    strategySequence = "",
    vocabularySuggestions = [],
    toneSuggestion = "",
    stepByStepGuide = [],
  } = JSON.parse(json) as {
    recommendedPatternNames?: string[];
    strategySequence?: string;
    vocabularySuggestions?: string[];
    toneSuggestion?: string;
    stepByStepGuide?: string[];
  };

  // Fetch full pattern objects for the recommended names
  const recommendedPatterns = allPatterns
    .filter(p => recommendedPatternNames.includes(p.name))
    .map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      formula: p.formula,
      useCases: p.useCases,
      exampleSentences: p.exampleSentences,
      context: p.context,
      difficulty: p.difficulty,
      masteryLevel: p.masteryLevel,
      usageCount: p.usageCount,
    }));

  res.json({
    situation,
    recommendedPatterns,
    strategySequence,
    vocabularySuggestions,
    toneSuggestion,
    stepByStepGuide,
  });
});

export default router;
