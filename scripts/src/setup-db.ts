/**
 * Creates or updates the tables, then fills any that are empty with the starter
 * content. Safe to run on every deployment: it never touches existing rows.
 */
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { databaseUrl, db, pool } from "@workspace/db";
import { seedLibrary } from "./seed-library";
import { seedPractice } from "./seed-practice";
import { seedProfiles } from "./seed-profiles";

if (!databaseUrl) {
  console.error("Set DATABASE_URL (or POSTGRES_URL) first.");
  process.exit(1);
}

try {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../../lib/db/migrations", import.meta.url)) });
  console.log("tables: up to date");
  console.log(await seedPractice());
  console.log(await seedLibrary());
  console.log(await seedProfiles());
} finally {
  await pool.end();
}
