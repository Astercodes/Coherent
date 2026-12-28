import { useMemo, useState } from "react";
import { REVIEW_SCENE, SUBJECT_ROOM } from "../more-rooms";
import type { SavedSession } from "../saved";
import type { SessionConfig } from "../types";
import { mixFor, type MixItem } from "./plan";
import { FIELDS, type FieldId } from "./topics";

type Kept = { /** Fields left out. */ out: FieldId[]; /** Topics swapped away, and the day it was. */ day: string; swapped: string[] };

const KEY = "coherent:daily-mix";
const NOTHING: Kept = { out: [], day: "", swapped: [] };

function read(): Kept {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Kept>;
    return { out: Array.isArray(kept.out) ? kept.out : [], day: String(kept.day ?? ""), swapped: Array.isArray(kept.swapped) ? kept.swapped : [] };
  } catch {
    return NOTHING;
  }
}

/** Today's mix, and what you've changed about it. */
export function useMix(saved: SavedSession[]) {
  const [kept, setKept] = useState(read);
  const now = Date.now();
  const day = new Date(now).toDateString();
  const swapped = kept.day === day ? kept.swapped : NOTHING.swapped;
  const chosen = useMemo(() => FIELDS.map((f) => f.id).filter((id) => !kept.out.includes(id)), [kept.out]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `now` only matters when the day changes.
  const mix = useMemo(() => mixFor(saved, now, chosen, swapped), [saved, day, chosen, swapped]);

  const change = (next: Kept) => {
    setKept(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Then it lasts until you leave. */ }
  };
  return {
    ...mix,
    chosen,
    /** Another topic from the same field. */
    swap: (topic: string) => change({ ...kept, day, swapped: [...swapped, topic] }),
    /** Leaves a field out, or takes it back in. One always stays. */
    toggle: (id: FieldId) => {
      const out = kept.out.includes(id) ? kept.out.filter((f) => f !== id) : [...kept.out, id];
      if (out.length < FIELDS.length) change({ ...kept, out });
    },
  };
}

export type DailyMix = ReturnType<typeof useMix>;

const LEARN_SCENE = SUBJECT_ROOM.subScenarios.find((s) => s.id === "subject-learn")!;

/** The scene for one topic in the mix. */
export const mixScene = ({ kind, topic }: MixItem) => ({ ...(kind === "new" ? LEARN_SCENE : REVIEW_SCENE), label: topic });

export function mixSession(item: MixItem): Pick<SessionConfig, "arenaType" | "subScenario" | "subject"> {
  const { topic, kind, known } = item;
  return {
    arenaType: kind === "new" ? "Daily mix: new topic" : "Daily mix: review",
    subScenario: topic,
    subject: kind === "new" ? { topic, level: "new", way: "learn" } : { topic, level: "some", way: "review", ideas: known?.ideas ?? [] },
  };
}
