import { pgTable, serial, text, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";

export const communicatorProfilesTable = pgTable("communicator_profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull(),
  /** An ISO 3166 code such as "NG", or empty when nobody said. */
  country: text("country").notNull().default(""),
  styleSummary: text("style_summary").notNull(),
  strengths: text("strengths").array().notNull().default([]),
  signatureTraits: text("signature_traits").array().notNull().default([]),
  overviewText: text("overview_text").notNull().default(""),
  toneProfile: jsonb("tone_profile").$type<{
    primary: string;
    secondary: string;
    arc: string[];
    formality: "formal" | "semi-formal" | "informal";
    energy: "high" | "medium" | "low";
  }>().notNull().default({ primary: "", secondary: "", arc: [], formality: "semi-formal", energy: "medium" }),
  patternCount: integer("pattern_count").notNull().default(0),
  contentCount: integer("content_count").notNull().default(0),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const communicatorPatternsTable = pgTable("communicator_patterns", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").notNull().references(() => communicatorProfilesTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  name: text("name").notNull(),
  content: text("content").notNull(),
  formula: text("formula").notNull().default(""),
  explanation: text("explanation").notNull().default(""),
  examples: text("examples").array().notNull().default([]),
  practicePrompt: text("practice_prompt").notNull().default(""),
  category: text("category").notNull().default("workplace"),
  tags: text("tags").array().notNull().default([]),
  vaultItemId: integer("vault_item_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const communicatorContentTable = pgTable("communicator_content", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").notNull().references(() => communicatorProfilesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sourceType: text("source_type").notNull().default("speech"),
  url: text("url"),
  description: text("description").notNull().default(""),
  sourceText: text("source_text"),
  isSystem: boolean("is_system").notNull().default(true),
  isExtracted: boolean("is_extracted").notNull().default(false),
  addedBy: text("added_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CommunicatorProfile = typeof communicatorProfilesTable.$inferSelect;
export type CommunicatorPattern = typeof communicatorPatternsTable.$inferSelect;
export type CommunicatorContent = typeof communicatorContentTable.$inferSelect;
