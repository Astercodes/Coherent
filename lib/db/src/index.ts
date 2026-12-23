import { existsSync, readFileSync } from "node:fs";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

/**
 * DATABASE_URL is preferred. POSTGRES_URL is what Vercel's Postgres
 * integrations (Neon, Supabase) set, so it works as a fallback.
 */
export const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

/** Tables and starter content, packed next to the server bundle by scripts/build-vercel.mjs. */
const starterFile = new URL("./starter-db.tar.gz", import.meta.url);

/**
 * With no database connected, the app runs on a temporary Postgres inside the
 * server process. It starts from the starter content, and forgets what people
 * did whenever the host replaces the process.
 */
export const isTemporary = !databaseUrl && existsSync(starterFile);

type Connection = {
  db: NodePgDatabase<typeof schema>;
  migrate: (migrationsFolder: string) => Promise<void>;
  /** Packs the whole database into one file. Only the in-process database can. */
  dump?: () => Promise<Buffer>;
  close: () => Promise<void>;
};

function connect(connectionString: string): Connection {
  const pool = new pg.Pool({
    connectionString,
    // Serverless instances each hold their own pool, so keep it small.
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 10_000,
  });
  // Without a listener, an idle connection dropped by the host crashes the process.
  pool.on("error", (err) => {
    console.error("Idle database connection failed:", err.message);
  });
  const db = drizzle(pool, { schema });
  return {
    db,
    migrate: async (migrationsFolder) => {
      const { migrate } = await import("drizzle-orm/node-postgres/migrator");
      await migrate(db, { migrationsFolder });
    },
    close: () => pool.end(),
  };
}

async function openInProcess(): Promise<Connection> {
  const [{ PGlite }, { drizzle: drizzlePglite }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
  ]);
  const client = await PGlite.create({
    loadDataDir: isTemporary ? new Blob([readFileSync(starterFile)]) : undefined,
  });
  const db = drizzlePglite(client, { schema });
  return {
    // Both drivers run the same Postgres queries. Only the raw execute() result differs, and nothing uses it.
    db: db as unknown as NodePgDatabase<typeof schema>,
    migrate: async (migrationsFolder) => {
      const { migrate } = await import("drizzle-orm/pglite/migrator");
      await migrate(db, { migrationsFolder });
    },
    dump: async () => Buffer.from(await (await client.dumpDataDir("gzip")).arrayBuffer()),
    close: () => client.close(),
  };
}

export const connection = databaseUrl ? connect(databaseUrl) : await openInProcess();
export const db = connection.db;

export * from "./schema";
