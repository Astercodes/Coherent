import { findLens, type FamilyId, type Lens } from "@workspace/lenses";
import type { Expression } from "@/components/practice/person";
import type { Thought } from "./saved";

export const HUE = "#4ADE80";

export const FAMILY_HUES: Record<FamilyId, string> = {
  basics: "#5AA2FF", ahead: "#FF8A3D", odds: "#FFC72C", evidence: "#2DD4BF", mind: "#FF7AB8",
  tradeoffs: "#FF5C3D", systems: "#35D4EE", people: "#B98CFF", values: "#C6F24E", invent: "#4ADE80",
};
export const hueOf = (lens: Lens | undefined) => (lens ? FAMILY_HUES[lens.family] : "#FFFFFF");

/** In words, how sure someone is of their first answer. */
export const sureWord = (sure: number) =>
  sure >= 95 ? "Certain" : sure >= 78 ? "Sure" : sure >= 60 ? "Fairly sure" : sure > 40 ? "Torn" : sure > 20 ? "Leaning away" : "Changed my mind";
/** The same for a first answer, when there is nothing to move away from yet. */
export const firstWord = (sure: number) => (sure >= 60 ? sureWord(sure) : sure > 30 ? "Not sure" : "Guessing");
export const firstFace = (sure: number): Expression => (sure >= 60 ? sureFace(sure) : "confused");
export const sureFace = (sure: number): Expression =>
  sure >= 95 ? "resolute" : sure >= 78 ? "engaged" : sure >= 60 ? "neutral" : sure > 40 ? "confused" : sure > 20 ? "skeptical" : "impressed";

export type Stop = { key: string; sure?: number; name: string; hue: string; lens?: Lens };

/** Every stop on the way: the first answer, each lens, the clash and the end. */
export function stopsOf(t: Thought): Stop[] {
  return [
    { key: "start", name: "First answer", hue: "#FFFFFF", sure: t.sure },
    ...t.looks.map((l): Stop => {
      const lens = findLens(l.id);
      return { key: l.id, name: lens?.name ?? "Lens", hue: hueOf(lens), lens, sure: l.sure };
    }),
    { key: "clash", name: "The argument", hue: "#FFFFFF", sure: t.clash.sure },
    { key: "end", name: "Where you landed", hue: "#FFFFFF", sure: t.endSure },
  ];
}

/** How far each stop moved them, biggest first. */
export function movesOf(t: Thought) {
  const stops = stopsOf(t).filter((s) => s.sure !== undefined);
  return stops.slice(1).map((s, i) => ({ stop: s, by: s.sure! - stops[i].sure! })).filter((m) => m.by).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
}
