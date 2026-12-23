import { pgTable, serial, text, integer, timestamp, boolean, real, pgEnum, jsonb } from "drizzle-orm/pg-core";

export const libraryProgressEnum = pgEnum("library_progress_status", [
  "not_started", "in_progress", "completed",
]);

export const libraryResourceTypeEnum = pgEnum("library_resource_type", [
  "video", "audio", "text", "document",
]);

export const libraryHighlightColorEnum = pgEnum("library_highlight_color", [
  "yellow", "blue", "green", "pink", "orange",
]);

export const libraryCategoriesTable = pgTable("library_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  groupName: text("group_name").notNull().default(""),
  icon: text("icon").notNull().default("📚"),
  isDefault: boolean("is_default").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const libraryResourcesTable = pgTable("library_resources", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: libraryResourceTypeEnum("type").notNull().default("text"),
  categoryId: integer("category_id").references(() => libraryCategoriesTable.id, { onDelete: "set null" }),
  tags: text("tags").array().notNull().default([]),
  source: text("source").notNull().default(""),
  url: text("url"),
  description: text("description").notNull().default(""),
  progressStatus: libraryProgressEnum("progress_status").notNull().default("not_started"),
  progressPosition: real("progress_position").notNull().default(0),
  lastStudiedAt: timestamp("last_studied_at", { withTimezone: true }),
  observatorySessionId: integer("observatory_session_id"),
  notes: text("notes").notNull().default(""),
  transcript: text("transcript"),
  transcriptSegments: jsonb("transcript_segments"),
  fileUrl: text("file_url"),
  isArchived: boolean("is_archived").notNull().default(false),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const libraryHighlightsTable = pgTable("library_highlights", {
  id: serial("id").primaryKey(),
  resourceId: integer("resource_id").notNull().references(() => libraryResourcesTable.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  color: libraryHighlightColorEnum("color").notNull().default("yellow"),
  context: text("context").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const libraryMinedItemsTable = pgTable("library_mined_items", {
  id: serial("id").primaryKey(),
  resourceId: integer("resource_id").notNull().references(() => libraryResourcesTable.id, { onDelete: "cascade" }),
  vaultItemId: integer("vault_item_id"),
  type: text("type").notNull().default("phrase"),
  name: text("name").notNull(),
  content: text("content").notNull(),
  explanation: text("explanation").notNull().default(""),
  formula: text("formula").notNull().default(""),
  timestampSeconds: real("timestamp_seconds"),
  context: text("context").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const libraryLedgerTable = pgTable("library_ledger", {
  id: serial("id").primaryKey(),
  resourceId: integer("resource_id").notNull().references(() => libraryResourcesTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  tags: text("tags").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LibraryCategory = typeof libraryCategoriesTable.$inferSelect;
export type LibraryResource = typeof libraryResourcesTable.$inferSelect;
export type LibraryHighlight = typeof libraryHighlightsTable.$inferSelect;
export type LibraryMinedItem = typeof libraryMinedItemsTable.$inferSelect;
export type LibraryLedgerNote = typeof libraryLedgerTable.$inferSelect;
