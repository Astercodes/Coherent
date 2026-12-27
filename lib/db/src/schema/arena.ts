import { pgTable, serial, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

export const arenaSessionsTable = pgTable("arena_sessions", {
  id:              serial("id").primaryKey(),
  /** From the visitor's cookie. Only they can carry the conversation on. */
  visitorId:       text("visitor_id"),
  arenaType:       text("arena_type").notNull(),
  scenarioTitle:   text("scenario_title").notNull(),
  scenarioContext: text("scenario_context").notNull().default(""),
  messages:        jsonb("messages").notNull().default([]),
  scores:          jsonb("scores"),
  feedback:        jsonb("feedback"),
  isCompleted:     boolean("is_completed").notNull().default(false),
  createdAt:       timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ArenaSession = typeof arenaSessionsTable.$inferSelect;
export type InsertArenaSession = typeof arenaSessionsTable.$inferInsert;
