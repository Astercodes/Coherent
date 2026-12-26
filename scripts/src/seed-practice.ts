import { eq } from "drizzle-orm";
import { db, missionsTable, patternsTable, simulationsTable, vocabularyTable } from "@workspace/db";
import { MISSIONS } from "./data/missions";
import { PATTERNS } from "./data/patterns";
import { SIMULATIONS } from "./data/simulations";
import { VOCABULARY } from "./data/vocabulary";

export async function seedPractice() {
  const added: string[] = [];

  if ((await db.$count(simulationsTable)) === 0) {
    await db.insert(simulationsTable).values(SIMULATIONS);
    added.push(`${SIMULATIONS.length} simulations`);
  }
  // Missions are matched by title, so new ones also reach a database already in use.
  const known = new Set((await db.select({ title: missionsTable.title }).from(missionsTable)).map((m) => m.title));
  const missions = MISSIONS.filter((m) => !known.has(m.title));
  if (missions.length) {
    await db.insert(missionsTable).values(missions);
    added.push(`${missions.length} missions`);
  }
  if ((await db.$count(vocabularyTable)) === 0) {
    await db.insert(vocabularyTable).values(VOCABULARY);
    added.push(`${VOCABULARY.length} vocabulary entries`);
  }
  if ((await db.$count(patternsTable)) === 0) {
    const rows = await db.insert(patternsTable).values(PATTERNS.map(({ related: _, ...pattern }) => pattern)).returning();
    const ids = new Map(rows.map((r) => [r.name, r.id]));
    for (const { name, related } of PATTERNS) {
      const connectedTo = related.flatMap((r) => ids.get(r) ?? []);
      await db.update(patternsTable).set({ connectedTo }).where(eq(patternsTable.name, name));
    }
    added.push(`${PATTERNS.length} patterns`);
  }

  return added.length ? `practice: added ${added.join(", ")}` : "practice: already filled";
}
