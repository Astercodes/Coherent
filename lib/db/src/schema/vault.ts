import { pgTable, serial, text, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { dissectorAnalysesTable } from "./dissector";

export const patternContextEnum = pgEnum("pattern_context", [
  "professional", "casual", "conflict", "persuasion", "empathy", "leadership", "negotiation"
]);

export const patternDifficultyEnum = pgEnum("pattern_difficulty", [
  "beginner", "intermediate", "advanced"
]);

export const patternsTable = pgTable("patterns", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  formula: text("formula").notNull(),
  useCases: text("use_cases").array().notNull().default([]),
  exampleSentences: text("example_sentences").array().notNull().default([]),
  context: patternContextEnum("context").notNull(),
  difficulty: patternDifficultyEnum("difficulty").notNull(),
  masteryLevel: integer("mastery_level").notNull().default(0),
  usageCount: integer("usage_count").notNull().default(0),
  connectedTo: integer("connected_to").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const vocabularyTypeEnum = pgEnum("vocabulary_type", ["word", "phrase", "structure"]);

export const vocabularyTable = pgTable("vocabulary", {
  id: serial("id").primaryKey(),
  word: text("word").notNull(),
  type: vocabularyTypeEnum("type").notNull(),
  definition: text("definition").notNull(),
  exampleUsage: text("example_usage").notNull(),
  context: text("context").notNull(),
  masteryLevel: integer("mastery_level").notNull().default(0),
  frequency: integer("frequency").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Vault Items ──────────────────────────────────────────────────────────────

export const vaultItemTypeEnum = pgEnum("vault_item_type", [
  "pattern", "vocabulary", "template", "phrase", "connector", "structure", "tone_shift"
]);

export const vaultItemsTable = pgTable("vault_items", {
  id: serial("id").primaryKey(),
  dissectionId: integer("dissection_id").references(() => dissectorAnalysesTable.id),
  type: vaultItemTypeEnum("type").notNull().default("pattern"),
  name: text("name").notNull(),
  content: text("content").notNull(),
  formula: text("formula").notNull().default(""),
  explanation: text("explanation").notNull().default(""),
  examples: text("examples").array().notNull().default([]),
  practicePrompt: text("practice_prompt").notNull().default(""),
  category: text("category").notNull().default("workplace"),
  secondaryTags: text("secondary_tags").array().notNull().default([]),
  tone: text("tone").notNull().default("neutral"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // ── Extended metadata (May 2026) ──
  sourcePerson: text("source_person").notNull().default(""),
  difficulty: text("difficulty").notNull().default("intermediate"),
  languageCategory: text("language_category").notNull().default(""),
  formality: text("formality").notNull().default("hybrid"),
  lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  masteryScore: integer("mastery_score").notNull().default(0),
});

// ─── Vault Collections ────────────────────────────────────────────────────────

export const vaultCollectionsTable = pgTable("vault_collections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  emoji: text("emoji").notNull().default("📁"),
  color: text("color").notNull().default("orange"),
  /** Which group of starter collections it came with. Empty for the ones people make. */
  shelf: text("shelf").notNull().default(""),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const vaultCollectionItemsTable = pgTable("vault_collection_items", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .references(() => vaultCollectionsTable.id, { onDelete: "cascade" })
    .notNull(),
  vaultItemId: integer("vault_item_id")
    .references(() => vaultItemsTable.id, { onDelete: "cascade" })
    .notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ─── Vault Drill History ─────────────────────────────────────────────────────

export const vaultDrillHistoryTable = pgTable("vault_drill_history", {
  id: serial("id").primaryKey(),
  vaultItemId: integer("vault_item_id")
    .references(() => vaultItemsTable.id, { onDelete: "cascade" })
    .notNull(),
  scenario: text("scenario").notNull(),
  response: text("response").notNull(),
  score: integer("score").notNull().default(0),
  feedback: text("feedback").notNull().default(""),
  encouragement: text("encouragement").notNull().default(""),
  naturalness: text("naturalness").notNull().default("missing"),
  masteryScoreAfter: integer("mastery_score_after").notNull().default(0),
  voiceStyle: text("voice_style").notNull().default("natural"),
  audioData: text("audio_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Schemas & Types ──────────────────────────────────────────────────────────

export const insertPatternSchema = createInsertSchema(patternsTable).omit({ id: true, createdAt: true });
export const insertVocabularySchema = createInsertSchema(vocabularyTable).omit({ id: true, createdAt: true });
export const insertVaultItemSchema = createInsertSchema(vaultItemsTable).omit({ id: true, createdAt: true });
export const insertVaultCollectionSchema = createInsertSchema(vaultCollectionsTable).omit({ id: true, createdAt: true });

export type Pattern = typeof patternsTable.$inferSelect;
export type Vocabulary = typeof vocabularyTable.$inferSelect;
export type VaultItem = typeof vaultItemsTable.$inferSelect;
export type VaultCollection = typeof vaultCollectionsTable.$inferSelect;
export type VaultCollectionItem = typeof vaultCollectionItemsTable.$inferSelect;
export type VaultDrillHistory = typeof vaultDrillHistoryTable.$inferSelect;
export type InsertPattern = z.infer<typeof insertPatternSchema>;
export type InsertVocabulary = z.infer<typeof insertVocabularySchema>;
export type InsertVaultItem = z.infer<typeof insertVaultItemSchema>;
