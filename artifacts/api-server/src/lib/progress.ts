import { desc, eq, isNotNull } from "drizzle-orm";
import {
  db,
  arenaSessionsTable,
  missionCompletionsTable,
  simulationSessionsTable,
  simulationsTable,
  vaultDrillHistoryTable,
  vaultItemsTable,
} from "@workspace/db";
import { CORE_PATTERN_NAMES } from "./patterns";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Scores follow recent form, so older sessions drop out of the average. */
const RECENT = 10;

type Dimension = "communication" | "fluency" | "adaptability" | "engagement";
type Attempt = { at: Date; patterns: string[] } & Partial<Record<Dimension, number>>;

const mean = (values: number[]) =>
  values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

const defined = (attempts: Attempt[], key: Dimension) =>
  attempts.map((a) => a[key]).filter((v): v is number => typeof v === "number");

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** Consecutive days with practice, ending today or yesterday. */
export function streak(dates: Date[], now = new Date()): number {
  const days = new Set(dates.map(dayOf));
  let cursor = now.getTime();
  if (!days.has(dayOf(now))) cursor -= DAY_MS;
  let count = 0;
  while (days.has(dayOf(new Date(cursor)))) {
    count++;
    cursor -= DAY_MS;
  }
  return count;
}

/**
 * Everything the dashboard, insights and portfolio show, worked out from what the
 * user has actually done. A score of 0 means there is nothing to score yet.
 */
export async function loadProgress() {
  const [simulations, missions, arena, drills, wording] = await Promise.all([
    db
      .select({ session: simulationSessionsTable, category: simulationsTable.category })
      .from(simulationSessionsTable)
      .innerJoin(simulationsTable, eq(simulationSessionsTable.simulationId, simulationsTable.id))
      .where(eq(simulationSessionsTable.status, "completed")),
    db.select().from(missionCompletionsTable),
    db.select().from(arenaSessionsTable).where(isNotNull(arenaSessionsTable.scores)),
    db.select({ at: vaultDrillHistoryTable.createdAt }).from(vaultDrillHistoryTable).orderBy(desc(vaultDrillHistoryTable.createdAt)),
    db.select({ type: vaultItemsTable.type, mastery: vaultItemsTable.masteryScore, used: vaultItemsTable.usageCount }).from(vaultItemsTable),
  ]);

  const attempts: Attempt[] = [
    ...simulations.map(({ session: s }) => ({
      at: s.completedAt ?? s.createdAt,
      patterns: s.patternsDetected ?? [],
      communication: s.communicationScore ?? undefined,
      fluency: s.fluencyScore ?? undefined,
      engagement: s.engagementScore ?? undefined,
    })),
    ...missions.map((m) => ({ at: m.createdAt, patterns: m.patternsUsed, communication: m.score })),
    ...arena.map((a) => {
      const scores = a.scores as { overall?: number; breakdown?: Record<string, number | undefined> };
      return {
        at: a.createdAt,
        patterns: [],
        communication: scores.overall,
        fluency: scores.breakdown?.fluency,
        engagement: scores.breakdown?.engagement,
        adaptability: scores.breakdown?.adaptability,
      };
    }),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  const recent = (key: Dimension, list = attempts) => mean(defined(list, key).slice(-RECENT));

  const patternUses = new Map<string, number>();
  for (const name of attempts.flatMap((a) => a.patterns)) patternUses.set(name, (patternUses.get(name) ?? 0) + 1);

  // Range counts too: handling different kinds of conversation is what adaptability means.
  const categories = new Set(simulations.map((s) => s.category));
  const range = categories.size ? Math.round((categories.size / 9) * 100) : 0;
  const arenaAdaptability = recent("adaptability");

  const practicedWords = wording.filter((w) => ["vocabulary", "phrase", "connector"].includes(w.type) && w.used > 0);

  const scores = {
    communicationScore: recent("communication"),
    fluencyScore: recent("fluency"),
    adaptabilityScore: arenaAdaptability && range ? mean([arenaAdaptability, range]) : arenaAdaptability || range,
    engagementScore: recent("engagement"),
    // Five uses of a pattern counts as knowing it.
    patternMasteryScore: mean(CORE_PATTERN_NAMES.map((name) => Math.min(100, (patternUses.get(name) ?? 0) * 20))),
    vocabularyScore: mean(practicedWords.map((w) => w.mastery)),
  };

  /** Change in the overall score between the last `days` days and the time before that. */
  const trend = (days: number) => {
    const cutoff = Date.now() - days * DAY_MS;
    const before = defined(attempts.filter((a) => a.at.getTime() < cutoff), "communication");
    const after = defined(attempts.filter((a) => a.at.getTime() >= cutoff), "communication");
    return before.length && after.length ? mean(after) - mean(before.slice(-RECENT)) : 0;
  };

  const timeline = [...new Set(attempts.map((a) => dayOf(a.at)))].map((date) => {
    const upTo = attempts.filter((a) => dayOf(a.at) <= date);
    return {
      date,
      communicationScore: recent("communication", upTo),
      fluencyScore: recent("fluency", upTo),
      adaptabilityScore: recent("adaptability", upTo),
      engagementScore: recent("engagement", upTo),
    };
  });

  const practicedAt = [...attempts.map((a) => a.at), ...drills.map((d) => d.at)];
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = dayOf(new Date(Date.now() - (6 - i) * DAY_MS));
    return { date, count: practicedAt.filter((at) => dayOf(at) === date).length };
  });

  return {
    scores,
    weeklyTrend: trend(7),
    monthlyTrend: trend(30),
    timeline,
    streakDays: streak(practicedAt),
    week,
    attempts: attempts.length,
    drills: drills.length,
    totalSimulations: simulations.length,
    totalMissions: missions.length,
    practicedCategories: categories,
    completedMissionIds: new Set(missions.map((m) => m.missionId)),
    /** Most used first. */
    patternUses: [...patternUses.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export type Progress = Awaited<ReturnType<typeof loadProgress>>;

const SKILLS: [keyof Progress["scores"], string][] = [
  ["communicationScore", "Overall communication"],
  ["fluencyScore", "Fluency"],
  ["adaptabilityScore", "Adaptability"],
  ["engagementScore", "Engagement"],
  ["patternMasteryScore", "Pattern mastery"],
  ["vocabularyScore", "Vocabulary"],
];

export function rankedSkills(progress: Progress) {
  return SKILLS.map(([key, skill]) => ({ skill, score: progress.scores[key] }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => ({
      ...s,
      category: s.score >= 70 ? ("strength" as const) : s.score >= 50 ? ("developing" as const) : ("weakness" as const),
    }));
}
