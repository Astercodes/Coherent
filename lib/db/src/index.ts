import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

/**
 * DATABASE_URL is preferred. POSTGRES_URL is what Vercel's Postgres
 * integrations (Neon, Supabase) set, so it works as a fallback.
 */
export const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

export const pool = new Pool({
  connectionString: databaseUrl,
  // Serverless instances each hold their own pool, so keep it small.
  max: process.env.VERCEL ? 3 : 10,
  idleTimeoutMillis: 10_000,
});

// Without a listener, an idle connection dropped by the host crashes the process.
pool.on("error", (err) => {
  console.error("Idle database connection failed:", err.message);
});

export const db = drizzle(pool, { schema });

export * from "./schema";
