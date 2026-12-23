import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

export const userGoalsTable = pgTable("user_goals", {
  id:           serial("id").primaryKey(),
  horizon:      text("horizon").notNull().default("weekly"),
  type:         text("type").notNull().default("domain"),
  title:        text("title").notNull(),
  description:  text("description").notNull().default(""),
  category:     text("category").notNull().default("general"),
  targetValue:  integer("target_value").notNull().default(1),
  currentValue: integer("current_value").notNull().default(0),
  isCompleted:  boolean("is_completed").notNull().default(false),
  dueDate:      timestamp("due_date", { withTimezone: true }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserGoal = typeof userGoalsTable.$inferSelect;
export type InsertUserGoal = typeof userGoalsTable.$inferInsert;
