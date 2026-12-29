import { findLens, type FamilyId, type Lens } from "@workspace/lenses";
import type { Thought } from "./saved";

/** In the order the light comes apart. */
export const FAMILY_HUES: Record<FamilyId, string> = {
  basics: "#FF5A5F", logic: "#FF6F4E", evidence: "#FF8A3D", odds: "#FFA234", numbers: "#FFB92E",
  mind: "#FAD03F", feel: "#E6E04A", ahead: "#C4E64C", tradeoffs: "#98E557", doing: "#66E07A",
  learning: "#3FDB9C", systems: "#2DD4BF", science: "#36CDE0", money: "#45BFFF", strategy: "#6FACFF",
  people: "#8C9BFF", persuasion: "#A98EFF", outside: "#CB86FF", values: "#E981EE", invent: "#FF86C3",
};
export const hueOf = (lens: Lens | undefined) => (lens ? FAMILY_HUES[lens.family] : "#FFFFFF");

/** In words, how sure someone is of their first answer. */
export const sureWord = (sure: number) =>
  sure >= 95 ? "Certain" : sure >= 78 ? "Sure" : sure >= 60 ? "Fairly sure" : sure > 40 ? "Torn" : sure > 20 ? "Leaning away" : "Changed my mind";
/** The same for a first answer, when there is nothing to move away from yet. */
export const firstWord = (sure: number) => (sure >= 60 ? sureWord(sure) : sure > 30 ? "Not sure" : "Guessing");

export type Stop = { key: string; sure?: number; name: string; hue: string; lens?: Lens };

/** Every stop on the way: the first answer, each lens, the clash and the end. */
export function stopsOf(t: Thought): Stop[] {
  return [
    { key: "start", name: "First answer", hue: "#FFFFFF", sure: t.sure },
    ...t.looks.map((l): Stop => {
      const lens = findLens(l.id);
      return { key: l.id, name: lens?.name ?? "Model", hue: hueOf(lens), lens, sure: l.sure };
    }),
    { key: "clash", name: "The argument", hue: "#FFFFFF", sure: t.clash.sure },
    { key: "end", name: "Now", hue: "#FFFFFF", sure: t.endSure },
  ];
}

/** How far each stop moved them, biggest first. */
export function movesOf(t: Thought) {
  const stops = stopsOf(t).filter((s) => s.sure !== undefined);
  return stops.slice(1).map((s, i) => ({ stop: s, by: s.sure! - stops[i].sure! })).filter((m) => m.by).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
}
