import type { Model, Tool } from "./types";

export const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;
export const modelText = (m: Model) => m.parts.map((p) => p.text).join("\n\n");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether a word or phrase is in a text. A word counts in any of its forms, and a phrase in the order of its fixed parts. */
export function isUsed(tool: Tool, text: string): boolean {
  if (tool.kind === "word") {
    const word = tool.name.trim().toLowerCase();
    // "carry" is there in "carried", and "hope" in "hoping".
    const stem = word.length > 4 ? word.replace(/(e|y)$/, "") : word;
    return new RegExp(`(?<![\\p{L}])${escape(stem)}${stem === word ? "\\p{L}{0,4}" : "\\p{L}{0,5}"}(?![\\p{L}])`, "iu").test(text);
  }
  if (tool.kind !== "phrase") return false;
  const fixed = tool.name.split(/…|\.{3}|\[[^\]]*\]/).map((p) => p.replace(/^[\s,.;:]+|[\s,.;:]+$/g, "")).filter((p) => p.length > 1);
  return fixed.length > 0 && new RegExp(fixed.map((p) => escape(p).replace(/['’]/g, "['’]").replace(/\s+/g, "\\s+")).join("[\\s\\S]{1,160}?"), "i").test(text);
}

export type Mark<T> = { from: number; to: number; item: T };

/** Where each quote is in a text. */
export const marksIn = <T extends { quote: string }>(text: string, items: T[]): Mark<T>[] => items.flatMap((item) => {
  // Whole words only, so "promise" isn't marked inside "promised".
  const from = item.quote ? text.search(new RegExp(`(?<![\\p{L}\\p{N}])${escape(item.quote)}(?![\\p{L}\\p{N}])`, "u")) : -1;
  return from < 0 ? [] : [{ from, to: from + item.quote.length, item }];
});

/** Cuts a text wherever a mark begins or ends. `on` lists the marks over a piece, the shortest first. */
export function cut<T>(text: string, marks: Mark<T>[]) {
  const edges = [...new Set([0, text.length, ...marks.flatMap((m) => [m.from, m.to])])].sort((a, b) => a - b);
  return edges.slice(0, -1).map((from, i) => ({
    text: text.slice(from, edges[i + 1]),
    on: marks.filter((m) => m.from <= from && m.to >= edges[i + 1]).sort((a, b) => a.to - a.from - (b.to - b.from)).map((m) => m.item),
  }));
}

/** Shares a draft out over the parts of a structure, a paragraph to each. The last one takes what's left. */
export function shareOut(draft: string, parts: number): string[] {
  const paragraphs = draft.split(/\n{2,}/).filter((p) => p.trim());
  return Array.from({ length: parts }, (_, i) => (i < parts - 1 ? paragraphs[i] ?? "" : paragraphs.slice(i).join("\n\n")));
}
export const joinUp = (sections: string[]) => sections.map((s) => s.trim()).filter(Boolean).join("\n\n");
