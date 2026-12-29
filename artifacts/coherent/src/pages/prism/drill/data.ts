import { useSyncExternalStore } from "react";
import { FAMILIES, LENSES, type FamilyId } from "@workspace/lenses";
import { TALK_MODES, type TalkMode } from "@/pages/arena/voice/modes";
import type { Participant } from "@/pages/arena/data";
import type { Line } from "@/pages/arena/types";
import { readStored, store } from "@/lib/stored";

export type Kind = "spot" | "use" | "explain" | "mislead";
export const KINDS: { id: Kind; name: string; about: string }[] = [
  { id: "spot", name: "Spot it", about: "Say which model is at work" },
  { id: "use", name: "Use it", about: "Put a model to work on their problem" },
  { id: "explain", name: "Explain it", about: "Say what a model really means" },
  { id: "mislead", name: "Catch it out", about: "Say where a model goes wrong" },
];
const MIX: Kind[] = ["spot", "use", "spot", "mislead", "spot", "explain"];

export const PLACES = ["Work", "Money", "Home and family", "Friends and love", "School", "Health", "The news", "Shopping", "Travel", "Sport"];
export const ROUNDS = [3, 5, 10];
export const MOST_ROUNDS = 20;

export type Setup = { areas: FamilyId[]; place: string; kind: Kind | "mix"; rounds: number; talk: TalkMode };
export type Turn = { lensId: string; kind: Kind };
export type Person = { id: string; name: string; role: string; voice: "feminine" | "masculine" };
export type Scene = { setting: string; people: Person[]; lines: Line[]; choices?: string[] };
export type Judged = { score: number; again: boolean; reply: { who: string; style: string; text: string }; right: string; missing: string; best: string };
export type Outcome = Turn & { score: number; helped: boolean; said: string; ask: string; right: string; missing: string; best: string };

/** The Arena casts its voices from whole characters. */
export const castable = (people: Person[]): Participant[] => people.map((p) => ({ ...p, role: "colleague" as Participant["role"], personality: "", initials: p.name[0], color: "" }));

export const GOT = 80;
export const wordFor = (score: number) => (score >= GOT ? "Got it" : score >= 50 ? "Partly" : "Missed it");

// ── What you've been drilled on, kept in this browser ──
type Known = Record<string, { tries: number; got: boolean }>;
const KEY = "coherent:prism-drills", SETUP = "coherent:prism-drill-setup";
const listeners = new Set<() => void>();
let known: Known | undefined;
const all = () => (known ??= readStored<Known>(KEY, {}));
export const useKnown = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => { listeners.delete(tell); }; }, all);
export function remember(lensId: string, got: boolean) {
  known = { ...all(), [lensId]: { tries: (all()[lensId]?.tries ?? 0) + 1, got } };
  store(KEY, known);
  listeners.forEach((tell) => tell());
}

export function lastSetup(): Setup {
  const s = readStored<Partial<Setup>>(SETUP, {});
  return {
    areas: (Array.isArray(s.areas) ? s.areas : []).filter((id) => FAMILIES.some((f) => f.id === id)),
    place: typeof s.place === "string" ? s.place : "",
    kind: KINDS.find((k) => k.id === s.kind)?.id ?? "mix",
    rounds: Math.min(MOST_ROUNDS, Math.max(1, Math.round(Number(s.rounds) || 5))),
    talk: TALK_MODES.find((m) => m.id === s.talk)?.id ?? "live",
  };
}
export const keepSetup = (setup: Setup) => store(SETUP, setup);

/** Chooses the models. What you missed comes back first, then what you haven't met. */
export function plan({ areas, kind, rounds }: Setup): Turn[] {
  const order = LENSES.filter((l) => !areas.length || areas.includes(l.family))
    .map((l) => { const k = all()[l.id]; return { id: l.id, by: Math.random() + (k ? (k.got ? 0 : 0.6) : 0.35) }; })
    .sort((a, b) => b.by - a.by);
  const from = Math.floor(Math.random() * 2) * 2;
  return order.slice(0, rounds).map(({ id }, i) => ({ lensId: id, kind: kind === "mix" ? MIX[(i + from) % MIX.length] : kind }));
}
/** Everything about one model. */
export const planFor = (lensId: string): Turn[] => (["explain", "use", "mislead"] as const).map((kind) => ({ lensId, kind }));
