import { useSyncExternalStore } from "react";
import { store, readStored } from "@/lib/stored";

export type Look = {
  id: string;
  /** The lens's question, put to this person. */
  ask: string;
  reply?: string;
  sees?: string;
  doubt?: string;
  /** How sure they were afterwards. Set once they've moved on. */
  sure?: number;
};

export type Clash = {
  pair: [string, string];
  lines?: { side: 0 | 1; text: string }[];
  fork?: string;
  /** The lens they sided with, or null for neither. */
  pick?: string | null;
  why?: string;
  sure?: number;
};

export type Habit = "clear" | "evidence" | "otherSide" | "honest";
export type Verdict = {
  shift: string; crux: string; change: string; test: string;
  slip: { quote: string; name: string; why: string } | null;
  scores: Record<Habit, number>;
};

export type Outcome = "right" | "partly" | "wrong";

/** One question's way through the prism. `sure` is always how sure they are of their first answer. */
export type Thought = {
  id: string; startedAt: number; title: string;
  question: string; answer: string; sure: number;
  looks: Look[]; clash: Clash;
  ending?: string; endSure?: number; verdict?: Verdict;
  /** The day to look back at it, as YYYY-MM-DD. */
  checkOn?: string; outcome?: Outcome;
};

/** Thoughts are private, and there are no accounts, so they stay in this browser. */
const KEY = "coherent:prism";
const MOST = 200;
const listeners = new Set<() => void>();
let thoughts: Thought[] | undefined;

const all = () => (thoughts ??= readStored<Thought[]>(KEY, []));
const write = (next: Thought[]) => {
  thoughts = next.slice(0, MOST);
  store(KEY, thoughts);
  listeners.forEach((tell) => tell());
};

export const saveThought = (thought: Thought) => write(all().some((t) => t.id === thought.id) ? all().map((t) => (t.id === thought.id ? thought : t)) : [thought, ...all()]);
export const deleteThought = (id: string) => write(all().filter((t) => t.id !== id));
export const finishedThoughts = () => all().filter((t) => t.verdict).length;

/** Newest first. */
export const useThoughts = () => useSyncExternalStore((tell) => {
  // Another tab may be thinking too.
  const other = (e: StorageEvent) => { if (e.key === KEY) { thoughts = undefined; tell(); } };
  listeners.add(tell);
  window.addEventListener("storage", other);
  return () => { listeners.delete(tell); window.removeEventListener("storage", other); };
}, all);

const two = (n: number) => String(n).padStart(2, "0");
/** A day in this person's own time zone, `days` from now. */
export function dayFromNow(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export const isDue = (t: Thought) => !!t.checkOn && !t.outcome && t.checkOn <= dayFromNow();
export const niceDay = (day: string) => new Date(`${day}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
