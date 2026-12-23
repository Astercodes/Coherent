import { Router } from "express";
import { asc, desc, eq } from "drizzle-orm";
import { db, missionCompletionsTable, missionsTable, type Mission, type MissionCompletion } from "@workspace/db";
import { ListMissionsQueryParams, GetMissionParams, CompleteMissionParams, CompleteMissionBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { detectPatterns } from "../lib/patterns";

const router = Router();

export function formatMission(mission: Mission, completion?: MissionCompletion) {
  return {
    ...mission,
    completedAt: completion?.createdAt ?? null,
    outcome: completion?.outcome ?? null,
  };
}

router.get("/", async (req, res): Promise<void> => {
  const { data: query } = ListMissionsQueryParams.safeParse(req.query);
  const [missions, completions] = await Promise.all([
    db.select().from(missionsTable).orderBy(asc(missionsTable.id)),
    db.select().from(missionCompletionsTable).orderBy(asc(missionCompletionsTable.createdAt)),
  ]);
  const latest = new Map(completions.map((c) => [c.missionId, c]));
  res.json(
    missions.filter((m) => !query?.category || m.category === query.category).map((m) => formatMission(m, latest.get(m.id))),
  );
});

router.get("/:id", async (req, res): Promise<void> => {
  const params = GetMissionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [mission] = await db.select().from(missionsTable).where(eq(missionsTable.id, params.data.id)).limit(1);
  if (!mission) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const [completion] = await db
    .select()
    .from(missionCompletionsTable)
    .where(eq(missionCompletionsTable.missionId, mission.id))
    .orderBy(desc(missionCompletionsTable.createdAt))
    .limit(1);
  res.json(formatMission(mission, completion));
});

router.post("/:id/complete", async (req, res): Promise<void> => {
  const params = CompleteMissionParams.safeParse(req.params);
  const body = CompleteMissionBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [mission] = await db.select().from(missionsTable).where(eq(missionsTable.id, params.data.id)).limit(1);
  if (!mission) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const report = body.data;
  const patternsUsed = detectPatterns(report.whatYouSaid);
  // Used as they are when the coach is unavailable, so a report is never lost.
  let score = { successful: 80, partial: 60, unsuccessful: 40 }[report.outcome];
  let feedback = "Your report is saved. Coach feedback wasn't available this time, so the score reflects the outcome you chose.";

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 400,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: `You are a communication coach. Score this report of a real conversation against the mission's objectives. Be honest and specific, and quote their words.

Mission: ${mission.title}. ${mission.description}
Objectives: ${mission.objectives.join("; ")}
Outcome they chose: ${report.outcome}
What happened: ${report.whatHappened}
What they said: ${report.whatYouSaid}
Their reflection: ${report.reflection}

Return ONLY JSON: { "score": 0-100, "feedback": "2-3 sentences: what worked, and one thing to change next time" }`,
        },
      ],
    });
    const json = completion.choices[0]?.message.content?.match(/\{[\s\S]*\}/)?.[0];
    const parsed = JSON.parse(json ?? "{}") as { score?: unknown; feedback?: unknown };
    if (typeof parsed.score === "number" && typeof parsed.feedback === "string") {
      score = Math.round(Math.min(100, Math.max(0, parsed.score)));
      feedback = parsed.feedback;
    }
  } catch (err) {
    req.log.warn({ err }, "Mission coaching unavailable");
  }

  await db.insert(missionCompletionsTable).values({ missionId: mission.id, ...report, score, feedback, patternsUsed });
  res.json({ missionId: mission.id, score, feedback, patternsUsed, savedToPortfolio: true });
});

export default router;
