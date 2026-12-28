import { existsSync } from "node:fs";

/**
 * DATABASE_URL is preferred. POSTGRES_URL is what Vercel's Postgres
 * integrations (Neon, Supabase) set, so it works as a fallback.
 */
export const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

/** Tables and starter content, packed next to the server bundle by scripts/build-vercel.mjs. */
export const starterFile = new URL("./starter-db.tar.gz", import.meta.url);

/**
 * With no database connected, the app runs on a temporary Postgres inside the
 * server process. It starts from the starter content, and forgets what people
 * did whenever the host replaces the process.
 */
export const isTemporary = !databaseUrl && existsSync(starterFile);
