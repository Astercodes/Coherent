import { Router } from "express";
import { asc, count, desc, eq } from "drizzle-orm";
import {
  db,
  arenaSessionsTable,
  dissectorAnalysesTable,
  missionCompletionsTable,
  missionsTable,
  simulationSessionsTable,
  simulationsTable,
  vaultItemsTable,
} from "@workspace/db";
import { loadProgress } from "../lib/progress";
import { formatMission } from "./missions";

const router = Router();

router.get("/summary", async (_req, res): Promise<void> => {
  const latest = 6;
  const [progress, [vaultCount], sessions, missionLog, arena, dissections, missions, simulations] = await Promise.all([
    loadProgress(),
    db.select({ count: count() }).from(vaultItemsTable),
    db
      .select({
        id: simulationSessionsTable.id,
        status: simulationSessionsTable.status,
        createdAt: simulationSessionsTable.createdAt,
        title: simulationsTable.title,
      })
      .from(simulationSessionsTable)
      .innerJoin(simulationsTable, eq(simulationSessionsTable.simulationId, simulationsTable.id))
      .orderBy(desc(simulationSessionsTable.createdAt))
      .limit(latest),
    db
      .select({ id: missionCompletionsTable.id, createdAt: missionCompletionsTable.createdAt, title: missionsTable.title })
      .from(missionCompletionsTable)
      .innerJoin(missionsTable, eq(missionCompletionsTable.missionId, missionsTable.id))
      .orderBy(desc(missionCompletionsTable.createdAt))
      .limit(latest),
    db.select().from(arenaSessionsTable).orderBy(desc(arenaSessionsTable.createdAt)).limit(latest),
    db
      .select({ id: dissectorAnalysesTable.id, createdAt: dissectorAnalysesTable.createdAt, text: dissectorAnalysesTable.inputText })
      .from(dissectorAnalysesTable)
      .orderBy(desc(dissectorAnalysesTable.createdAt))
      .limit(latest),
    db.select().from(missionsTable).orderBy(asc(missionsTable.id)),
    db.select().from(simulationsTable).orderBy(asc(simulationsTable.id)),
  ]);

  const recentActivity = [
    ...sessions.map((s) => ({
      id: s.id,
      type: "simulation",
      title: s.title,
      description: s.status === "completed" ? "Completed simulation" : "Simulation in progress",
      createdAt: s.createdAt,
    })),
    ...missionLog.map((m) => ({ ...m, type: "mission", description: "Logged a mission" })),
    ...arena.map((a) => ({
      id: a.id,
      type: "simulation",
      title: a.scenarioTitle,
      description: a.isCompleted ? "Finished an Arena round" : "Arena round in progress",
      createdAt: a.createdAt,
    })),
    ...dissections.map((d) => ({
      id: d.id,
      type: "dissector",
      title: d.text.slice(0, 80),
      description: "Dissected a text",
      createdAt: d.createdAt,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, latest);

  const nextMission = missions.find((m) => !progress.completedMissionIds.has(m.id)) ?? missions[0];
  const nextSimulation = simulations.find((s) => !progress.practicedCategories.has(s.category)) ?? simulations[0];

  res.json({
    ...progress.scores,
    streakDays: progress.streakDays,
    totalSimulations: progress.totalSimulations,
    totalMissions: progress.totalMissions,
    totalPatternsLearned: Number(vaultCount?.count ?? 0),
    recentActivity,
    recommendedMission: nextMission && formatMission(nextMission),
    recommendedSimulation: nextSimulation && { ...nextSimulation, completedAt: null, lastScore: null },
  });
});

export default router;
