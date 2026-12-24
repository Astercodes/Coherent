import type { Kind } from "@/components/practice/kinds";
import type { Analysis, Detail } from "./look";
import { phraseDetail, patternDetail, connectorDetail, vocabularyDetail } from "./details";

export type Piece = { text: string; detail?: Detail };
type Mark = { start: number; end: number; detail: Detail };

/** Matches a quote whatever happened to its spaces, quotation marks and case on the way through the model. */
function matcher(quote: string, wholeWords: boolean) {
  const bare = quote.trim().replace(/^["“”'‘’…. ]+|["“”…. ]+$/g, "");
  if (bare.length < 2) return null;
  const pattern = bare
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/['‘’]/g, "['‘’]")
    .replace(/["“”]/g, '["“”]')
    .replace(/\s+/g, "\\s+");
  return new RegExp(wholeWords ? `(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])` : pattern, "giu");
}

/** Cuts the original text wherever something was found in it. A shorter find sits on top of a longer one. */
export function cutText(text: string, result: Analysis, only: Kind | null): { pieces: Piece[]; found: Set<Kind> } {
  const marks: Mark[] = [];
  const add = (quote: string, detail: Detail, wholeWords = false) => {
    const re = matcher(quote, wholeWords);
    if (re) for (const m of text.matchAll(re)) marks.push({ start: m.index, end: m.index + m[0].length, detail });
  };
  for (const p of result.extractedPhrases ?? []) add(p.phrase, phraseDetail(p));
  for (const p of result.detectedPatterns) add(p.excerpt, patternDetail(p));
  for (const c of result.extractedConnectors ?? []) add(c, connectorDetail(c), true);
  for (const w of result.extractedVocabulary) add(w, vocabularyDetail(w), true);

  const found = new Set(marks.map((m) => m.detail.kind));
  const owner = new Array<Detail | undefined>(text.length);
  const drawn = marks.filter((m) => !only || m.detail.kind === only);
  for (const m of drawn.sort((a, b) => b.end - b.start - (a.end - a.start))) owner.fill(m.detail, m.start, m.end);

  const pieces: Piece[] = [];
  for (let i = 0, from = 0; i < text.length; i++) {
    if (i + 1 === text.length || owner[i + 1] !== owner[i]) {
      pieces.push({ text: text.slice(from, i + 1), detail: owner[i] });
      from = i + 1;
    }
  }
  return { pieces, found };
}
