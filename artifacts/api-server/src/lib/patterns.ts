/** The core patterns the coach tracks, with the wording that signals each one. */
const CORE_PATTERNS: Record<string, RegExp> = {
  "Empathy Bridge": /\b(understand|feel|hear you|appreciate|empathi[sz]e|sounds like)\b/i,
  Reframe: /\b(perspective|instead of|another way|reframe|look at it)\b/i,
  "Evidence Stack": /\b(data|research|for example|specifically|evidence|results?)\b/i,
  "Alignment Hook": /\b(both|together|shared|common|agree|we all|same goal)\b/i,
  "Neutral Framing": /\b(i noticed?|observed?|it seems|it appears|from what i see)\b/i,
  "Action Step": /\b(next step|let's|by when|follow.?up|by (monday|tuesday|wednesday|thursday|friday|tomorrow))\b/i,
  "Future Pacing": /\b(imagine|envision|picture this|what if|could be)\b/i,
  "Clarifying Question": /\b(what do you mean|can you clarify|help me understand|what specifically)\b/i,
  "Validation First": /\b(valid|fair point|you're right|i hear|that makes sense)\b/i,
};

export const CORE_PATTERN_NAMES = Object.keys(CORE_PATTERNS);

export function detectPatterns(text: string): string[] {
  return CORE_PATTERN_NAMES.filter((name) => CORE_PATTERNS[name].test(text));
}
