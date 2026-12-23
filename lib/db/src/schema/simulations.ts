import { pgTable, serial, text, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const simulationCategoryEnum = pgEnum("simulation_category", [
  "interview", "meeting", "networking", "conflict", "casual", "negotiation", "presentation", "workplace", "leadership", "high_stakes"
]);

export const simulationDifficultyEnum = pgEnum("simulation_difficulty", [
  "beginner", "intermediate", "advanced"
]);

export const simulationsTable = pgTable("simulations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: simulationCategoryEnum("category").notNull(),
  difficulty: simulationDifficultyEnum("difficulty").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull().default(10),
  tags: text("tags").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessionStatusEnum = pgEnum("session_status", ["active", "completed"]);
export const messageToneEnum = pgEnum("message_tone", ["formal", "casual", "neutral"]);
export const messageDifficultyEnum = pgEnum("message_difficulty", ["beginner", "intermediate", "advanced"]);

export const simulationSessionsTable = pgTable("simulation_sessions", {
  id: serial("id").primaryKey(),
  simulationId: integer("simulation_id").notNull().references(() => simulationsTable.id),
  tone: text("tone").notNull().default("neutral"),
  difficulty: text("difficulty").notNull().default("beginner"),
  status: sessionStatusEnum("status").notNull().default("active"),
  communicationScore: integer("communication_score"),
  fluencyScore: integer("fluency_score"),
  patternUsageScore: integer("pattern_usage_score"),
  engagementScore: integer("engagement_score"),
  whatWorked: text("what_worked").array().default([]),
  whatToImprove: text("what_to_improve").array().default([]),
  patternsDetected: text("patterns_detected").array().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const messageRoleEnum = pgEnum("message_role", ["user", "ai"]);

export const simulationMessagesTable = pgTable("simulation_messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => simulationSessionsTable.id),
  role: messageRoleEnum("role").notNull(),
  content: text("content").notNull(),
  patternTags: text("pattern_tags").array().notNull().default([]),
  toneIndicator: text("tone_indicator"),
  feedback: text("feedback"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSimulationSchema = createInsertSchema(simulationsTable).omit({ id: true, createdAt: true });
export const insertSessionSchema = createInsertSchema(simulationSessionsTable).omit({ id: true, createdAt: true });
export const insertSimulationMessageSchema = createInsertSchema(simulationMessagesTable).omit({ id: true, createdAt: true });

export type Simulation = typeof simulationsTable.$inferSelect;
export type SimulationSession = typeof simulationSessionsTable.$inferSelect;
export type SimulationMessage = typeof simulationMessagesTable.$inferSelect;
export type InsertSimulation = z.infer<typeof insertSimulationSchema>;
