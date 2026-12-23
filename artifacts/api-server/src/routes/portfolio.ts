import { Router } from "express";
import { db, patternsTable } from "@workspace/db";
import { loadProgress, rankedSkills } from "../lib/progress";

const router = Router();

/** How someone comes across when a pattern is the one they reach for most. */
const STYLES: Record<string, string> = {
  "Empathy Bridge": "The empathizer",
  Reframe: "The reframer",
  "Evidence Stack": "The evidence builder",
  "Alignment Hook": "The aligner",
  "Neutral Framing": "The observer",
  "Action Step": "The closer",
  "Future Pacing": "The visionary",
  "Clarifying Question": "The questioner",
  "Validation First": "The listener",
};

router.get("/", async (_req, res): Promise<void> => {
  const progress = await loadProgress();
  const [top, second] = progress.patternUses;
  const skills = rankedSkills(progress);
  const weakest = skills.at(-1);

  res.json({
    communicationScore: progress.scores.communicationScore,
    keyStrengths: [
      ...skills.filter((s) => s.category === "strength").map((s) => s.skill),
      ...progress.patternUses.slice(0, 3).map(([name]) => name),
    ].slice(0, 4),
    recentGrowth: progress.monthlyTrend,
    signatureStyle: top ? (STYLES[top[0]] ?? top[0]) : "Not enough practice yet",
    totalSimulations: progress.totalSimulations,
    totalMissions: progress.totalMissions,
    patternsLearned: progress.patternUses.length,
    aiInsightSummary: top
      ? [
          `You reach for the ${top[0]} most often (${top[1]} ${top[1] === 1 ? "time" : "times"})${second ? `, followed by the ${second[0]}` : ""}.`,
          weakest && skills.length > 1 ? `${weakest.skill} is the area with the most room to grow.` : "",
        ]
          .filter(Boolean)
          .join(" ")
      : "Finish a simulation or log a mission, and your style will start to show here.",
  });
});

router.get("/score-timeline", async (_req, res): Promise<void> => {
  res.json((await loadProgress()).timeline);
});

router.get("/pattern-mastery", async (_req, res): Promise<void> => {
  const [patterns, progress] = await Promise.all([db.select().from(patternsTable), loadProgress()]);
  const uses = new Map(progress.patternUses);
  res.json(
    patterns.map((p) => ({
      id: p.id,
      name: p.name,
      masteryLevel: Math.min(100, (uses.get(p.name) ?? 0) * 20),
      category: p.context,
      connectedTo: p.connectedTo,
    })),
  );
});

export default router;
