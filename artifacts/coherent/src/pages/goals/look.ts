import type { Diagnosis, GoalType, Horizon, NewGoal } from "./data";

export const HUE = "#FF8A3D";

/** From the smallest, fastest gear to the biggest. */
export const HORIZONS: { id: Horizon; label: string; short: string; when: string }[] = [
  { id: "daily", label: "Today", short: "Day", when: "today" },
  { id: "weekly", label: "This week", short: "Week", when: "this week" },
  { id: "monthly", label: "This month", short: "Month", when: "this month" },
  { id: "quarterly", label: "This quarter", short: "Quarter", when: "this quarter" },
  { id: "yearly", label: "This year", short: "Year", when: "this year" },
];
export const horizonLook = (id: Horizon) => HORIZONS.find((h) => h.id === id) ?? HORIZONS[1];

export const TYPES: { id: GoalType; label: string; about: string; hue: string }[] = [
  { id: "domain", label: "Domain", about: "Master a communication area", hue: "#5AA2FF" },
  { id: "scenario", label: "Scenario", about: "Tackle a specific situation", hue: "#4ADE80" },
  { id: "performance", label: "Performance", about: "Hit a measurable target", hue: "#FFC72C" },
];
export const typeLook = (id: string) => TYPES.find((t) => t.id === id) ?? TYPES[0];

const DEFICIENCY_HUES: Record<string, string> = {
  fluency: "#5AA2FF", structure: "#B98CFF", confidence: "#FFC72C", pattern: "#FF6A4A", vocabulary: "#FF7AB8",
};
export const deficiencyHue = (type: string) => DEFICIENCY_HUES[type] ?? "#B98CFF";

/** Suggestions come from the model, so an unknown timeframe or type gets a safe one. Otherwise the goal would never show. */
export const suggested = (goals: Diagnosis["suggestedGoals"]): NewGoal[] =>
  (goals ?? []).filter((g) => g?.title).map((g) => ({
    title: g.title,
    category: g.category || "general",
    horizon: HORIZONS.find((h) => h.id === g.horizon)?.id ?? "weekly",
    type: TYPES.find((t) => t.id === g.type)?.id ?? "domain",
  }));
