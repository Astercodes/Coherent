import { Router } from "express";
import { and, asc, count, desc, eq, isNotNull, lte, ne, or, sql } from "drizzle-orm";
import {
  db,
  arenaSessionsTable,
  communicatorProfilesTable,
  dissectorAnalysesTable,
  libraryResourcesTable,
  missionCompletionsTable,
  missionsTable,
  observatorySessionsTable,
  observatoryWisdomTable,
  simulationSessionsTable,
  simulationsTable,
  userGoalsTable,
  vaultDrillHistoryTable,
  vaultItemsTable,
} from "@workspace/db";
import { loadProgress } from "../lib/progress";
import { visitorId } from "../lib/visitor";
import { formatMission } from "./missions";

const router = Router();

const LATEST = 7;

type Area = "simulations" | "arena" | "missions" | "dissector" | "observatory" | "library" | "models" | "vault" | "goals" | "portfolio";
type Item = { id: number; area: Area; title: string; description: string; href: string; score?: number; createdAt: Date };

const newestFirst = (a: Item, b: Item) => b.createdAt.getTime() - a.createdAt.getTime();
/** How many rows match, for counting alongside a total. */
const countWhere = (condition: ReturnType<typeof sql>) => sql<number>`count(*) filter (where ${condition})`.mapWith(Number);

/** The newest things done on every screen that keeps a record. */
async function loadActivity(visitor: string | undefined): Promise<Item[]> {
  const [simulations, missions, arena, dissections, drills, observatory, books, goals, models] = await Promise.all([
    db
      .select({
        id: simulationSessionsTable.id,
        status: simulationSessionsTable.status,
        score: simulationSessionsTable.communicationScore,
        createdAt: simulationSessionsTable.createdAt,
        title: simulationsTable.title,
      })
      .from(simulationSessionsTable)
      .innerJoin(simulationsTable, eq(simulationSessionsTable.simulationId, simulationsTable.id))
      .orderBy(desc(simulationSessionsTable.createdAt))
      .limit(LATEST),
    db
      .select({
        id: missionCompletionsTable.id,
        missionId: missionCompletionsTable.missionId,
        score: missionCompletionsTable.score,
        createdAt: missionCompletionsTable.createdAt,
        title: missionsTable.title,
      })
      .from(missionCompletionsTable)
      .innerJoin(missionsTable, eq(missionCompletionsTable.missionId, missionsTable.id))
      .orderBy(desc(missionCompletionsTable.createdAt))
      .limit(LATEST),
    db.select().from(arenaSessionsTable)
      // What someone rehearses is theirs. Everyone else sees only that the Arena is in use.
      .where(visitor ? eq(arenaSessionsTable.visitorId, visitor) : sql`false`)
      .orderBy(desc(arenaSessionsTable.createdAt)).limit(LATEST),
    db
      .select({ id: dissectorAnalysesTable.id, createdAt: dissectorAnalysesTable.createdAt, text: dissectorAnalysesTable.inputText })
      .from(dissectorAnalysesTable)
      .orderBy(desc(dissectorAnalysesTable.createdAt))
      .limit(LATEST),
    db
      .select({
        id: vaultDrillHistoryTable.id,
        itemId: vaultItemsTable.id,
        title: vaultItemsTable.name,
        score: vaultDrillHistoryTable.score,
        createdAt: vaultDrillHistoryTable.createdAt,
      })
      .from(vaultDrillHistoryTable)
      .innerJoin(vaultItemsTable, eq(vaultDrillHistoryTable.vaultItemId, vaultItemsTable.id))
      .orderBy(desc(vaultDrillHistoryTable.createdAt))
      .limit(LATEST),
    db
      .select({
        id: observatorySessionsTable.id,
        title: observatorySessionsTable.title,
        status: observatorySessionsTable.status,
        updatedAt: observatorySessionsTable.updatedAt,
      })
      .from(observatorySessionsTable)
      .where(ne(observatorySessionsTable.status, "archived"))
      .orderBy(desc(observatorySessionsTable.updatedAt))
      .limit(LATEST),
    db
      .select({
        id: libraryResourcesTable.id,
        title: libraryResourcesTable.title,
        status: libraryResourcesTable.progressStatus,
        lastStudiedAt: libraryResourcesTable.lastStudiedAt,
        updatedAt: libraryResourcesTable.updatedAt,
      })
      .from(libraryResourcesTable)
      .where(and(ne(libraryResourcesTable.progressStatus, "not_started"), eq(libraryResourcesTable.isArchived, false)))
      .orderBy(desc(sql`coalesce(${libraryResourcesTable.lastStudiedAt}, ${libraryResourcesTable.updatedAt})`))
      .limit(LATEST),
    db.select().from(userGoalsTable).orderBy(desc(userGoalsTable.createdAt)).limit(LATEST),
    db
      .select({ id: communicatorProfilesTable.id, slug: communicatorProfilesTable.slug, title: communicatorProfilesTable.name, createdAt: communicatorProfilesTable.createdAt })
      .from(communicatorProfilesTable)
      .where(eq(communicatorProfilesTable.isCustom, true))
      .orderBy(desc(communicatorProfilesTable.createdAt))
      .limit(LATEST),
  ]);

  return [
    ...simulations.map(({ status, score, ...s }) => {
      const finished = status === "completed";
      return {
        ...s,
        area: "simulations" as const,
        description: finished ? "Finished simulation" : "Simulation in progress",
        href: `/simulations/session/${s.id}${finished ? "/feedback" : ""}`,
        score: (finished && score) || undefined,
      };
    }),
    ...missions.map(({ missionId, ...m }) => ({ ...m, area: "missions" as const, description: "Mission logged", href: `/missions/${missionId}` })),
    ...arena.map((a) => ({
      id: a.id,
      area: "arena" as const,
      title: a.scenarioTitle,
      description: a.isCompleted ? "Finished Arena round" : "Arena round started",
      href: "/arena",
      score: (a.scores as { overall?: number } | null)?.overall,
      createdAt: a.createdAt,
    })),
    ...dissections.map((d) => ({
      id: d.id,
      area: "dissector" as const,
      title: d.text.trim().slice(0, 80),
      description: "Text dissected",
      href: "/dissector",
      createdAt: d.createdAt,
    })),
    ...drills.map(({ itemId, ...d }) => ({ ...d, area: "vault" as const, description: "Vault drill", href: `/vault?item=${itemId}` })),
    ...observatory.map((o) => ({
      id: o.id,
      area: "observatory" as const,
      title: o.title,
      description: o.status === "completed" ? "Finished Observatory session" : "Observatory session in progress",
      href: `/observatory/${o.id}`,
      createdAt: o.updatedAt,
    })),
    ...books.map((b) => ({
      id: b.id,
      area: "library" as const,
      title: b.title,
      description: b.status === "completed" ? "Finished in the Library" : "Reading in the Library",
      href: `/library?open=${b.id}`,
      createdAt: b.lastStudiedAt ?? b.updatedAt,
    })),
    ...goals.map((g) => ({
      id: g.id,
      area: "goals" as const,
      title: g.title,
      description: g.isCompleted ? "Goal set, and done" : "Goal set",
      href: "/goals",
      createdAt: g.createdAt,
    })),
    ...models.map(({ slug, ...m }) => ({ ...m, area: "models" as const, description: "Model added", href: `/models/${slug}` })),
  ].sort(newestFirst);
}

/** What was started and can be picked up again. An Arena round can't be, so none are listed. */
async function loadUnfinished(): Promise<Item[]> {
  const each = 2;
  const [simulations, observatory, books, wisdom] = await Promise.all([
    db
      .select({ id: simulationSessionsTable.id, createdAt: simulationSessionsTable.createdAt, title: simulationsTable.title })
      .from(simulationSessionsTable)
      .innerJoin(simulationsTable, eq(simulationSessionsTable.simulationId, simulationsTable.id))
      .where(eq(simulationSessionsTable.status, "active"))
      .orderBy(desc(simulationSessionsTable.createdAt))
      .limit(each),
    db
      .select({ id: observatorySessionsTable.id, title: observatorySessionsTable.title, createdAt: observatorySessionsTable.updatedAt })
      .from(observatorySessionsTable)
      .where(eq(observatorySessionsTable.status, "active"))
      .orderBy(desc(observatorySessionsTable.updatedAt))
      .limit(each),
    db
      .select({
        id: libraryResourcesTable.id,
        title: libraryResourcesTable.title,
        lastStudiedAt: libraryResourcesTable.lastStudiedAt,
        updatedAt: libraryResourcesTable.updatedAt,
      })
      .from(libraryResourcesTable)
      .where(and(eq(libraryResourcesTable.progressStatus, "in_progress"), eq(libraryResourcesTable.isArchived, false)))
      .orderBy(desc(sql`coalesce(${libraryResourcesTable.lastStudiedAt}, ${libraryResourcesTable.updatedAt})`))
      .limit(each),
    db
      .select()
      .from(observatoryWisdomTable)
      .where(lte(observatoryWisdomTable.nextReviewAt, new Date()))
      .orderBy(asc(observatoryWisdomTable.nextReviewAt))
      .limit(1),
  ]);

  return [
    ...simulations.map((s) => ({ ...s, area: "simulations" as const, description: "Carry on the conversation", href: `/simulations/session/${s.id}` })),
    ...observatory.map((o) => ({ ...o, area: "observatory" as const, description: "Carry on studying", href: `/observatory/${o.id}` })),
    ...books.map(({ lastStudiedAt, updatedAt, ...b }) => ({
      ...b,
      area: "library" as const,
      description: "Carry on reading",
      href: `/library?open=${b.id}`,
      createdAt: lastStudiedAt ?? updatedAt,
    })),
    ...wisdom.map((w) => ({
      id: w.id,
      area: "observatory" as const,
      title: w.refinedPrinciple || w.rawInsight,
      description: "Your principle is due for review",
      href: "/observatory",
      createdAt: w.nextReviewAt ?? w.createdAt,
    })),
  ].sort(newestFirst);
}

router.get("/summary", async (req, res): Promise<void> => {
  const [progress, activity, unfinished, missions, simulations, [vault], [vaultPick], [arena], [dissector], [observatory], [library], [models], [goals]] =
    await Promise.all([
      loadProgress(),
      loadActivity(visitorId(req)),
      loadUnfinished(),
      db.select().from(missionsTable).orderBy(asc(missionsTable.id)),
      db.select().from(simulationsTable).orderBy(asc(simulationsTable.id)),
      db
        .select({
          total: count(),
          // The starter items don't count as yours until you do something with one.
          touched: countWhere(sql`${or(eq(vaultItemsTable.isFavorite, true), isNotNull(vaultItemsTable.dissectionId), sql`${vaultItemsTable.usageCount} > 0`)}`),
        })
        .from(vaultItemsTable),
      db
        .select({
          id: vaultItemsTable.id,
          type: vaultItemsTable.type,
          name: vaultItemsTable.name,
          content: vaultItemsTable.content,
          sourcePerson: vaultItemsTable.sourcePerson,
          usageCount: vaultItemsTable.usageCount,
        })
        .from(vaultItemsTable)
        .orderBy(desc(vaultItemsTable.isFavorite), sql`${vaultItemsTable.lastReviewedAt} asc nulls first`, asc(vaultItemsTable.id))
        .limit(1),
      db.select({ total: count() }).from(arenaSessionsTable),
      db.select({ total: count() }).from(dissectorAnalysesTable),
      db.select({ total: count() }).from(observatorySessionsTable).where(ne(observatorySessionsTable.status, "archived")),
      db
        .select({ total: count(), opened: countWhere(sql`${libraryResourcesTable.progressStatus} <> 'not_started'`) })
        .from(libraryResourcesTable)
        .where(eq(libraryResourcesTable.isArchived, false)),
      db.select({ total: count(), custom: countWhere(sql`${communicatorProfilesTable.isCustom}`) }).from(communicatorProfilesTable),
      db.select({ total: count(), done: countWhere(sql`${userGoalsTable.isCompleted}`) }).from(userGoalsTable),
    ]);

  const areas: { area: Area; count: number; total?: number; used: boolean }[] = [
    { area: "simulations", count: progress.totalSimulations, used: activity.some((a) => a.area === "simulations") },
    { area: "arena", count: arena.total, used: arena.total > 0 },
    { area: "missions", count: progress.completedMissionIds.size, total: missions.length, used: progress.totalMissions > 0 },
    { area: "dissector", count: dissector.total, used: dissector.total > 0 },
    { area: "observatory", count: observatory.total, used: observatory.total > 0 },
    { area: "library", count: library.opened, total: library.total, used: library.opened > 0 },
    { area: "models", count: models.total, used: models.custom > 0 },
    { area: "vault", count: vault.total, used: vault.touched + progress.drills > 0 },
    { area: "goals", count: goals.done, total: goals.total, used: goals.total > 0 },
    { area: "portfolio", count: progress.patternUses.length, used: progress.attempts > 0 },
  ];

  const nextMission = missions.find((m) => !progress.completedMissionIds.has(m.id)) ?? missions[0];
  const nextSimulation = simulations.find((s) => !progress.practicedCategories.has(s.category)) ?? simulations[0];

  res.json({
    ...progress.scores,
    weeklyTrend: progress.weeklyTrend,
    streakDays: progress.streakDays,
    week: progress.week,
    totalSimulations: progress.totalSimulations,
    totalMissions: progress.totalMissions,
    totalPatternsLearned: vault.total,
    areas,
    unfinished,
    recentActivity: activity.slice(0, LATEST),
    vaultPick,
    recommendedMission: nextMission && formatMission(nextMission),
    recommendedSimulation: nextSimulation && { ...nextSimulation, completedAt: null, lastScore: null },
  });
});

export default router;
