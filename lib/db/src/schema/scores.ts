import { pgTable, serial, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userScoresTable = pgTable("user_scores", {
  id: serial("id").primaryKey(),
  communicationScore: integer("communication_score").notNull().default(50),
  fluencyScore: integer("fluency_score").notNull().default(50),
  adaptabilityScore: integer("adaptability_score").notNull().default(50),
  patternMasteryScore: integer("pattern_mastery_score").notNull().default(0),
  vocabularyScore: integer("vocabulary_score").notNull().default(50),
  engagementScore: integer("engagement_score").notNull().default(50),
  streakDays: integer("streak_days").notNull().default(0),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scoreTimelineTable = pgTable("score_timeline", {
  id: serial("id").primaryKey(),
  scoreDate: date("score_date").notNull(),
  communicationScore: integer("communication_score").notNull(),
  fluencyScore: integer("fluency_score").notNull(),
  adaptabilityScore: integer("adaptability_score").notNull(),
  engagementScore: integer("engagement_score").notNull(),
});

export const insertUserScoresSchema = createInsertSchema(userScoresTable).omit({ id: true });
export const insertScoreTimelineSchema = createInsertSchema(scoreTimelineTable).omit({ id: true });

export type UserScores = typeof userScoresTable.$inferSelect;
export type ScoreTimeline = typeof scoreTimelineTable.$inferSelect;
export type InsertUserScores = z.infer<typeof insertUserScoresSchema>;
