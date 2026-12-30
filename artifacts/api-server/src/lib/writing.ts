import { list, text } from "./prism";

/** The Writers' Room: reading what the browser sends, and checking what the AI says against the real text. */

export const LIMITS = { brief: 1500, draft: 16_000, own: 1500 };
/** The longest piece a model writer writes. Yours can be longer. */
export const LONGEST_MODEL = 700;
export const SKILLS = ["structure", "clarity", "vocabulary", "flow", "voice", "impact"] as const;
export const KINDS = ["word", "phrase", "pattern"] as const;

/** Like text(), but the line breaks stay. */
export const prose = (v: unknown, max: number) => (typeof v === "string"
  ? v.replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "");

export type Brief = { title: string; desk: string; reader: string; task: string; words: number; own: string };
export type Writer = { name: string; known: string; voice: string; habits: string[] };
export type Tool = { kind: (typeof KINDS)[number]; name: string; quote: string; meaning: string; use: string; example: string };
export type Model = { title: string; structure: { name: string; why: string }; parts: { name: string; does: string; text: string }[] };

export const wordsIn = (s: string) => s.split(/\s+/).filter(Boolean).length;

type Raw = Record<string, unknown>;
const raw = (v: unknown) => (v && typeof v === "object" ? v : {}) as Raw;

export function readBrief(v: unknown): Brief | null {
  const b = raw(v);
  const words = typeof b.words === "number" && Number.isFinite(b.words) ? Math.max(20, Math.min(2000, Math.round(b.words))) : 200;
  const brief = { title: text(b.title, 120), desk: text(b.desk, 80), reader: text(b.reader, 300), task: text(b.task, LIMITS.brief), words, own: prose(b.own, LIMITS.own) };
  return brief.task || brief.own ? brief : null;
}

export function readWriter(v: unknown): Writer | null {
  const w = raw(v);
  const writer = {
    name: text(w.name, 60), known: text(w.known, 300), voice: text(w.voice, 300),
    habits: (Array.isArray(w.habits) ? w.habits : []).map((h) => text(h, 160)).filter(Boolean).slice(0, 4),
  };
  return writer.name && writer.voice ? writer : null;
}

export function readModel(v: unknown): Model | null {
  const m = raw(v);
  const structure = raw(m.structure);
  const parts = list(m.parts).map((p) => ({ name: text(p?.name, 60), does: text(p?.does, 240), text: prose(p?.text, 6000) })).filter((p) => p.name && p.text).slice(0, 10);
  return parts.length ? { title: text(m.title, 120), structure: { name: text(structure.name, 80), why: text(structure.why, 300) }, parts } : null;
}

export const readTools = (v: unknown): Tool[] => list(v).flatMap((t): Tool[] => {
  const kind = KINDS.find((k) => k === t?.kind);
  const tool = { name: text(t?.name, 160), quote: text(t?.quote, 400), meaning: text(t?.meaning, 300), use: text(t?.use, 300), example: text(t?.example, 300) };
  return kind && tool.name ? [{ kind, ...tool }] : [];
}).slice(0, 40);

export const modelText = (m: Model) => m.parts.map((p) => p.text).join("\n\n");

/** The words as they stand in `source`, or nothing if they were never there. Quote marks, dashes, spacing and capitals may differ. */
export function findQuote(source: string, quote: string): string | null {
  const wanted = quote.trim().replace(/^["“'‘]+|["”]+$|[.…]+$/g, "").trim();
  if (wanted.length < 2) return null;
  const loose = wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’‘]/g, "['’‘]").replace(/["“”]/g, "[\"“”]").replace(/[-–—]/g, "[-–—]").replace(/\s+/g, "\\s+");
  // The full stop comes along when they quoted it.
  const end = /[.!?…]["”']?$/.test(quote.trim()) ? "[.!?…]*" : "";
  return source.match(new RegExp(`(?<![\\p{L}\\p{N}])${loose}(?![\\p{L}\\p{N}])${end}`, "iu"))?.[0] ?? null;
}

const RUN = 6;
/** How much of a draft is the model writer's own wording, 0 to 100, going by runs of six words. */
export function borrowed(draft: string, model: string): number {
  const split = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}']+/gu) ?? [];
  const runs = (words: string[]) => words.slice(0, Math.max(0, words.length - RUN + 1)).map((_, i) => words.slice(i, i + RUN).join(" "));
  const theirs = new Set(runs(split(model)));
  const mine = runs(split(draft));
  return mine.length ? Math.round((100 * mine.filter((r) => theirs.has(r)).length) / mine.length) : 0;
}
