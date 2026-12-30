import type { AreaSummary, DashboardSummary } from "@workspace/api-client-react";
import type { Expression } from "@/components/practice/person";
import { NAV_GROUPS, type NavItem } from "@/components/layout/nav";
import type { SceneId } from "./scenes";

export type Room = NavItem & { id: SceneId; hue: string };

const HUES: Record<SceneId, string> = {
  simulations: "#5AA2FF", arena: "#FF4D2E", missions: "#FFC72C", scenario: "#35D4EE",
  dissector: "#FFFFFF", observatory: "#B98CFF", library: "#2DD4BF", models: "#FF7AB8",
  prism: "#4ADE80", writing: "#8F9BFF", vault: "#FFC72C", goals: "#FF8A3D", portfolio: "#FF4D2E",
};

/** The menu, as a building: every group is a floor, and every screen is a room on it. */
export const FLOORS = NAV_GROUPS.flatMap(({ label, items }) =>
  label ? [{ label, rooms: items.map((item): Room => {
    const id = item.href.slice(1) as SceneId;
    return { ...item, id, hue: HUES[id] };
  }) }] : []);

export const ROOMS = FLOORS.flatMap((f) => f.rooms);
export const roomOf = (id: string) => ROOMS.find((r) => r.id === id) ?? ROOMS[0];
export const floorOf = (id: string) => Math.max(0, FLOORS.findIndex((f) => f.rooms.some((r) => r.id === id)));

const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What only this browser keeps count of: plans made, questions thought through and pieces written. */
export type Kept = Partial<Record<SceneId, number>>;

/** What the sign on each room says. Before you've done anything there, most of them invite you in. */
export function signFor(id: SceneId, area: AreaSummary | undefined, kept: Kept): string {
  if (id === "scenario") return kept.scenario ? some(kept.scenario, "plan") : "Plan one";
  if (id === "prism") return kept.prism ? some(kept.prism, "question") : "Think one through";
  if (id === "writing") return kept.writing ? some(kept.writing, "piece") : "Write one";
  const n = area?.count ?? 0;
  const of = area?.total ?? 0;
  switch (id) {
    case "simulations": return n ? `${n} finished` : area?.used ? "In progress" : "Start one";
    case "arena": return n ? some(n, "round") : "Step in";
    case "missions": return `${n} of ${of} done`;
    case "dissector": return n ? some(n, "text") : "Take one apart";
    case "observatory": return n ? some(n, "session") : "Study one";
    case "library": return `${n} of ${of} opened`;
    case "models": return some(n, "person", "people");
    case "vault": return `${n} kept`;
    case "goals": return of ? `${n} of ${of} done` : "Set one";
    case "portfolio": return n ? `${some(n, "pattern")} used` : "No patterns yet";
  }
}

/** One runner for each skill. */
export const SKILLS = [
  { key: "fluencyScore", name: "Fluency", color: "#5AA2FF" },
  { key: "adaptabilityScore", name: "Adaptability", color: "#FFC72C" },
  { key: "engagementScore", name: "Engagement", color: "#FF4D2E" },
  { key: "patternMasteryScore", name: "Patterns", color: "#B98CFF" },
  { key: "vocabularyScore", name: "Vocabulary", color: "#FFFFFF" },
] as const;
export const faceOf = (score: number): Expression => (!score ? "bored" : score >= 80 ? "impressed" : score >= 70 ? "nodding" : score >= 50 ? "neutral" : "confused");

export const isNew = (summary: DashboardSummary) => summary.totalSimulations + summary.totalMissions === 0;
