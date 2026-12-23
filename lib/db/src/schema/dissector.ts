import { pgTable, serial, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dissectorAnalysesTable = pgTable("dissector_analyses", {
  id: serial("id").primaryKey(),
  inputText: text("input_text").notNull(),
  source: text("source").notNull().default("text"),
  detectedPatterns: jsonb("detected_patterns").notNull().default([]),
  extractedVocabulary: text("extracted_vocabulary").array().notNull().default([]),
  extractedPhrases: jsonb("extracted_phrases").notNull().default([]),
  extractedConnectors: text("extracted_connectors").array().notNull().default([]),
  extractedStructures: jsonb("extracted_structures").notNull().default([]),
  toneShifts: jsonb("tone_shifts").notNull().default([]),
  formulaSequence: text("formula_sequence").notNull().default(""),
  overallTone: text("overall_tone").notNull().default("neutral"),
  insights: text("insights").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDissectorAnalysisSchema = createInsertSchema(dissectorAnalysesTable).omit({ id: true, createdAt: true });

export type DissectorAnalysis = typeof dissectorAnalysesTable.$inferSelect;
export type InsertDissectorAnalysis = z.infer<typeof insertDissectorAnalysisSchema>;
