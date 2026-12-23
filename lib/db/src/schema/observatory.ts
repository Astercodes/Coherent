import { pgTable, serial, text, integer, timestamp, boolean, real, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const observatorySourceTypeEnum = pgEnum("observatory_source_type", [
  "video", "audio", "text", "file",
]);

export const observatorySessionStatusEnum = pgEnum("observatory_session_status", [
  "active", "completed", "archived",
]);

export const observatoryLayerEnum = pgEnum("observatory_layer", [
  "raw", "patterns", "phrases", "structures", "tone",
]);

export const observatoryLabTypeEnum = pgEnum("observatory_lab_type", [
  "observation", "reflection", "socratic", "concept",
  "challenge", "reconstruction", "debate", "creation", "wisdom", "connection",
]);

// ─── Sessions ─────────────────────────────────────────────────────────────────

export const observatorySessionsTable = pgTable("observatory_sessions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  sourceType: observatorySourceTypeEnum("source_type").notNull().default("text"),
  sourceUrl: text("source_url"),
  sourceText: text("source_text"),
  sourceFileName: text("source_file_name"),
  lastPosition: real("last_position").notNull().default(0),
  activeLayer: observatoryLayerEnum("active_layer").notNull().default("raw"),
  status: observatorySessionStatusEnum("status").notNull().default("active"),
  minedCount: integer("mined_count").notNull().default(0),
  notesCount: integer("notes_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Mined Items ──────────────────────────────────────────────────────────────

export const observatoryMinedItemsTable = pgTable("observatory_mined_items", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => observatorySessionsTable.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("pattern"),
  name: text("name").notNull(),
  content: text("content").notNull(),
  explanation: text("explanation").notNull().default(""),
  formula: text("formula").notNull().default(""),
  examples: text("examples").array().notNull().default([]),
  practicePrompt: text("practice_prompt").notNull().default(""),
  timestampSeconds: real("timestamp_seconds"),
  vaultItemId: integer("vault_item_id"),
  isAutoDetected: boolean("is_auto_detected").notNull().default(false),
  category: text("category").notNull().default("workplace"),
  secondaryTags: text("secondary_tags").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Notes ────────────────────────────────────────────────────────────────────

export const observatoryNotesTable = pgTable("observatory_notes", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => observatorySessionsTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  timestampSeconds: real("timestamp_seconds"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Lab Entries (all 10 cognitive labs) ──────────────────────────────────────

export const observatoryLabEntriesTable = pgTable("observatory_lab_entries", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => observatorySessionsTable.id, { onDelete: "cascade" }),
  labType: observatoryLabTypeEnum("lab_type").notNull(),
  prompt: text("prompt").notNull().default(""),
  response: text("response").notNull().default(""),
  aiResponse: text("ai_response").notNull().default(""),
  score: integer("score"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Concepts (Concept Lab) ───────────────────────────────────────────────────

export const observatoryConceptsTable = pgTable("observatory_concepts", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => observatorySessionsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  definition: text("definition").notNull().default(""),
  examples: text("examples").array().notNull().default([]),
  connections: text("connections").array().notNull().default([]),
  practiceQuestions: text("practice_questions").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Wisdom Archive (Wisdom Lab) ───────────────────────────────────────────────

export const observatoryWisdomTable = pgTable("observatory_wisdom", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => observatorySessionsTable.id, { onDelete: "set null" }),
  rawInsight: text("raw_insight").notNull(),
  refinedPrinciple: text("refined_principle").notNull().default(""),
  why: text("why").notNull().default(""),
  reviewQuestion: text("review_question").notNull().default(""),
  nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Cognitive Metrics (per session) ─────────────────────────────────────────

export const observatoryMetricsTable = pgTable("observatory_metrics", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => observatorySessionsTable.id, { onDelete: "cascade" }).unique(),
  observationScore: integer("observation_score").notNull().default(0),
  reflectionDepth: integer("reflection_depth").notNull().default(0),
  conceptMastery: integer("concept_mastery").notNull().default(0),
  criticalThinking: integer("critical_thinking").notNull().default(0),
  connectionScore: integer("connection_score").notNull().default(0),
  curiosityIndex: integer("curiosity_index").notNull().default(0),
  mentalFlexibility: integer("mental_flexibility").notNull().default(0),
  retentionScore: integer("retention_score").notNull().default(0),
  creationScore: integer("creation_score").notNull().default(0),
  wisdomScore: integer("wisdom_score").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Schemas & Types ──────────────────────────────────────────────────────────

export const insertObservatorySessionSchema = createInsertSchema(observatorySessionsTable).omit({
  id: true, createdAt: true, updatedAt: true, minedCount: true, notesCount: true,
});
export const insertObservatoryMinedItemSchema = createInsertSchema(observatoryMinedItemsTable).omit({
  id: true, createdAt: true,
});
export const insertObservatoryNoteSchema = createInsertSchema(observatoryNotesTable).omit({
  id: true, createdAt: true,
});

export type ObservatorySession = typeof observatorySessionsTable.$inferSelect;
export type ObservatoryMinedItem = typeof observatoryMinedItemsTable.$inferSelect;
export type ObservatoryNote = typeof observatoryNotesTable.$inferSelect;
export type ObservatoryLabEntry = typeof observatoryLabEntriesTable.$inferSelect;
export type ObservatoryConcept = typeof observatoryConceptsTable.$inferSelect;
export type ObservatoryWisdom = typeof observatoryWisdomTable.$inferSelect;
export type ObservatoryMetrics = typeof observatoryMetricsTable.$inferSelect;
export type InsertObservatorySession = z.infer<typeof insertObservatorySessionSchema>;
