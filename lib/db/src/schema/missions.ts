import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const missionCategoryEnum = pgEnum("mission_category", [
  "career", "social", "leadership", "negotiation", "networking", "family", "dating", "speaking", "health", "learning"
]);

export const missionDifficultyEnum = pgEnum("mission_difficulty", [
  "beginner", "intermediate", "advanced"
]);

export const missionsTable = pgTable("missions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: missionCategoryEnum("category").notNull(),
  difficulty: missionDifficultyEnum("difficulty").notNull(),
  objectives: text("objectives").array().notNull().default([]),
  recommendedPatterns: text("recommended_patterns").array().notNull().default([]),
  estimatedMinutes: integer("estimated_minutes").notNull().default(15),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const missionOutcomeEnum = pgEnum("mission_outcome", ["successful", "partial", "unsuccessful"]);

export const missionCompletionsTable = pgTable("mission_completions", {
  id: serial("id").primaryKey(),
  missionId: integer("mission_id").notNull().references(() => missionsTable.id),
  whatHappened: text("what_happened").notNull(),
  whatYouSaid: text("what_you_said").notNull(),
  outcome: missionOutcomeEnum("outcome").notNull(),
  reflection: text("reflection").notNull(),
  score: integer("score").notNull().default(0),
  feedback: text("feedback").notNull().default(""),
  patternsUsed: text("patterns_used").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMissionSchema = createInsertSchema(missionsTable).omit({ id: true, createdAt: true });
export const insertMissionCompletionSchema = createInsertSchema(missionCompletionsTable).omit({ id: true, createdAt: true });

export type Mission = typeof missionsTable.$inferSelect;
export type MissionCompletion = typeof missionCompletionsTable.$inferSelect;
export type InsertMission = z.infer<typeof insertMissionSchema>;
