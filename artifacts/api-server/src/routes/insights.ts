import { Router } from "express";
import { db, missionsTable, simulationsTable, vaultItemsTable } from "@workspace/db";
import { asc, eq } from "drizzle-orm";
import { CORE_PATTERN_NAMES } from "../lib/patterns";
import { loadProgress, rankedSkills } from "../lib/progress";

const router = Router();

router.get("/scores", async (_req, res): Promise<void> => {
  const { scores, weeklyTrend, monthlyTrend } = await loadProgress();
  res.json({ ...scores, weeklyTrend, monthlyTrend });
});

router.get("/recommendations", async (_req, res): Promise<void> => {
  const [progress, simulations, missions, [unpracticed]] = await Promise.all([
    loadProgress(),
    db.select().from(simulationsTable).orderBy(asc(simulationsTable.id)),
    db.select().from(missionsTable).orderBy(asc(missionsTable.id)),
    db.select().from(vaultItemsTable).where(eq(vaultItemsTable.usageCount, 0)).limit(1),
  ]);

  const recommendations: { type: string; title: string; reason: string; priority: string; resourceId: number | null }[] = [];

  const newGround = simulations.find((s) => !progress.practicedCategories.has(s.category));
  if (newGround) {
    recommendations.push({
      type: "simulation",
      title: newGround.title,
      reason: progress.totalSimulations
        ? `You haven't practiced ${newGround.category.replace("_", "-")} conversations yet. New ground raises your adaptability.`
        : "Your first simulation gives Coherent something to score.",
      priority: "high",
      resourceId: newGround.id,
    });
  }

  const used = new Set(progress.patternUses.map(([name]) => name));
  const unusedPattern = CORE_PATTERN_NAMES.find((name) => !used.has(name));
  if (progress.attempts && unusedPattern) {
    recommendations.push({
      type: "pattern",
      title: `Try the ${unusedPattern}`,
      reason: "It hasn't shown up in any of your sessions so far.",
      priority: "high",
      resourceId: null,
    });
  }

  const mission = missions.find((m) => !progress.completedMissionIds.has(m.id));
  if (mission) {
    recommendations.push({
      type: "mission",
      title: mission.title,
      reason: "Take what you practiced into a real conversation.",
      priority: "medium",
      resourceId: mission.id,
    });
  }

  if (unpracticed) {
    recommendations.push({
      type: "vocabulary",
      title: `Drill "${unpracticed.name}"`,
      reason: "It's saved in your Vault, but you haven't practiced it.",
      priority: "medium",
      resourceId: null,
    });
  }

  res.json(recommendations.map((r, i) => ({ id: i + 1, ...r })));
});

router.get("/heatmap", async (_req, res): Promise<void> => {
  res.json(rankedSkills(await loadProgress()));
});

export default router;
