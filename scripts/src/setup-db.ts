/**
 * Creates or updates the tables, then fills any that are empty with the starter
 * content. Safe to run on every deployment: it never touches existing rows.
 *
 * With --pack <file>, it does this in a new in-process database and saves the
 * result, which the server uses while no real database is connected.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { connection, databaseUrl } from "@workspace/db";
import { seedCollections } from "./seed-collections";
import { seedLibrary } from "./seed-library";
import { seedPeople } from "./seed-people";
import { seedPractice } from "./seed-practice";
import { seedProfiles } from "./seed-profiles";

const packFlag = process.argv.indexOf("--pack");
const packTo = packFlag === -1 ? undefined : process.argv[packFlag + 1];

if (!databaseUrl && !packTo) {
  console.error("Set DATABASE_URL (or POSTGRES_URL) first.");
  process.exit(1);
}
if (packTo && !connection.dump) {
  console.error("Unset DATABASE_URL and POSTGRES_URL to use --pack.");
  process.exit(1);
}

try {
  await connection.migrate(fileURLToPath(new URL("../../lib/db/migrations", import.meta.url)));
  console.log("tables: up to date");
  console.log(await seedPractice());
  console.log(await seedLibrary());
  console.log(await seedProfiles());
  console.log(await seedPeople());
  console.log(await seedCollections());
  if (packTo && connection.dump) await writeFile(packTo, await connection.dump());
} finally {
  await connection.close();
}
