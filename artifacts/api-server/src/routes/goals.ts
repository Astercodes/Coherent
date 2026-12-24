import { Router } from "express";
import { db } from "@workspace/db";
import { userGoalsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { horizon } = req.query as { horizon?: string };
  let goals = await db.select().from(userGoalsTable).orderBy(desc(userGoalsTable.createdAt));
  if (horizon) goals = goals.filter(g => g.horizon === horizon);
  res.json(goals);
});

router.post("/", async (req, res): Promise<void> => {
  const { horizon, type, title, description, category, targetValue, dueDate } = req.body as {
    horizon: string; type: string; title: string; description?: string;
    category?: string; targetValue?: number; dueDate?: string;
  };
  if (!title?.trim()) { res.status(400).json({ error: "Title is required" }); return; }
  const [goal] = await db.insert(userGoalsTable).values({
    horizon: horizon ?? "weekly",
    type: type ?? "domain",
    title,
    description: description ?? "",
    category: category ?? "general",
    targetValue: targetValue ?? 1,
    dueDate: dueDate ? new Date(dueDate) : undefined,
  }).returning();
  res.json(goal);
});

router.patch("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { currentValue, isCompleted, title, description } = req.body as {
    currentValue?: number; isCompleted?: boolean; title?: string; description?: string;
  };
  const updates: Partial<typeof userGoalsTable.$inferInsert> = {};
  if (currentValue !== undefined) updates.currentValue = currentValue;
  if (isCompleted !== undefined) updates.isCompleted = isCompleted;
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  const [updated] = await db.update(userGoalsTable).set(updates).where(eq(userGoalsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(userGoalsTable).where(eq(userGoalsTable.id, id));
  res.json({ deleted: true });
});

router.get("/stats", async (req, res): Promise<void> => {
  const goals = await db.select().from(userGoalsTable);
  const total = goals.length;
  const completed = goals.filter(g => g.isCompleted).length;
  const byHorizon: Record<string, { total: number; completed: number }> = {};
  for (const g of goals) {
    if (!byHorizon[g.horizon]) byHorizon[g.horizon] = { total: 0, completed: 0 };
    byHorizon[g.horizon].total++;
    if (g.isCompleted) byHorizon[g.horizon].completed++;
  }
  res.json({ total, completed, completionRate: total > 0 ? Math.round((completed / total) * 100) : 0, byHorizon });
});

router.post("/diagnose", async (req, res): Promise<void> => {
  const { weakness } = req.body as { weakness?: string };
  if (!weakness?.trim()) { res.status(400).json({ error: "Weakness description is required" }); return; }

  const prompt = `You are a communication coach. A user described their weakness: "${weakness}"

Analyze this and return a JSON object:
{
  "deficiencyType": "fluency|structure|confidence|pattern|vocabulary",
  "deficiencyLabel": "human-readable label",
  "summary": "1-2 sentence diagnosis",
  "weeklyPlan": [
    {
      "week": 1,
      "focus": "title",
      "learn": ["pattern or skill name"],
      "practice": ["specific action"],
      "goal": "measurable outcome"
    }
  ],
  "recommendedCategories": ["conflict","workplace","leadership"],
  "suggestedGoals": [
    { "horizon": "weekly", "type": "domain|scenario|performance", "title": "...", "category": "..." }
  ]
}

weeklyPlan: 3 weeks. suggestedGoals: 2-3 ready-to-add goals.
Return ONLY valid JSON.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 1500,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });
  const raw = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("The model returned no diagnosis");
  res.json(JSON.parse(jsonMatch[0]));
});

export default router;
