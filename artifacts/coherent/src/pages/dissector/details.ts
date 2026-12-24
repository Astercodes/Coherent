import type { Analysis, Detail } from "./look";

export const patternDetail = (p: Analysis["detectedPatterns"][number]): Detail => ({
  kind: "pattern",
  name: p.name,
  content: `Detected with ${p.confidence}% confidence.`,
  explanation: `The ${p.name} pattern shapes how this message lands emotionally and logically.`,
  example: p.excerpt,
  practice: `Use the ${p.name} pattern in a challenging conversation where you need to shift someone's perspective.`,
});

export const phraseDetail = (p: { phrase: string; use: string }): Detail => ({
  kind: "phrase",
  name: p.phrase,
  content: p.use,
  practice: "Adapt this phrase, in your own words, for a conversation you have coming up.",
});

export const connectorDetail = (word: string): Detail => ({
  kind: "connector",
  name: word,
  content: "A transition used to link ideas in this communication.",
  practice: `Use "${word}" to connect two contrasting ideas in a professional message.`,
});

export const structureDetail = (s: { name: string; template: string }): Detail => ({
  kind: "structure",
  name: s.name,
  content: s.template,
  practice: "Fill in this structure for a leadership communication scenario.",
});

export const toneShiftDetail = (t: { from: string; to: string; trigger: string }): Detail => ({
  kind: "tone_shift",
  name: `${t.from} to ${t.to}`,
  content: `What caused it: ${t.trigger}`,
  practice: `Practice intentionally shifting from ${t.from} to ${t.to} in a difficult conversation.`,
});

export const vocabularyDetail = (word: string): Detail => ({
  kind: "vocabulary",
  name: word,
  content: "High-impact vocabulary detected in this communication.",
  practice: `Use "${word}" naturally in three different professional sentences.`,
});
