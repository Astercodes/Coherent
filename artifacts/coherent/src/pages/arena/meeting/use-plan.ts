import { useCallback, useState } from "react";
import { AGENDAS } from "./agendas";
import type { MeetingSetup, PlannedItem } from "./types";

export type Plan = { agenda: PlannedItem[]; minutes: number | null };

const KEY = "coherent:meeting-agenda";
const suggested = (scene: string): MeetingSetup => AGENDAS[scene] ?? { minutes: 10, agenda: [{ title: "", kind: "decide" }] };

function savedChoice() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}

/** Whether you run your meetings with an agenda, and what is on it in each scene. */
export function useMeetingPlan() {
  const [withAgenda, setWithAgenda] = useState(savedChoice);
  const [plans, setPlans] = useState<Record<string, Plan>>({});

  const choose = useCallback((on: boolean) => {
    setWithAgenda(on);
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* Private browsing. */ }
  }, []);

  return {
    withAgenda, choose,
    planFor: (scene: string): Plan => plans[scene] ?? suggested(scene),
    change: (scene: string, next: Partial<Plan>) => setPlans((all) => ({ ...all, [scene]: { ...(all[scene] ?? suggested(scene)), ...next } })),
    isSuggested: (scene: string) => (plans[scene]?.agenda ?? suggested(scene).agenda) === suggested(scene).agenda,
    reset: (scene: string) => setPlans(({ [scene]: _gone, ...others }) => others),
    /** Undefined for an open conversation. */
    setupFor: (scene: string): MeetingSetup | undefined => {
      if (!withAgenda) return undefined;
      const usual = suggested(scene);
      const { agenda, minutes } = plans[scene] ?? usual;
      const items = agenda.map((i) => ({ ...i, title: i.title.trim() })).filter((i) => i.title);
      // What someone is keeping quiet about belongs to the suggested agenda. On your own, it would make no sense.
      const related = items.some((i) => usual.agenda.some((u) => u.title === i.title));
      return { minutes, agenda: items, ...(related && usual.held && { held: usual.held }) };
    },
  };
}

export type MeetingPlan = ReturnType<typeof useMeetingPlan>;

/** Why you can't walk in yet, or null when you can. */
export const agendaMissing = (setup: MeetingSetup | undefined) => (setup && !setup.agenda.length ? "Put something on the agenda" : null);
