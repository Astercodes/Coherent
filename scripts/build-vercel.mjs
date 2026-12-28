/**
 * Assembles the site for Vercel (Build Output API v3): the built web app as static
 * files, and the API as Node.js functions behind /api: one for the news, whose web
 * searches are slow, and one for everything else.
 */
import { spawnSync } from "node:child_process";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { bundle } from "../artifacts/api-server/build.mjs";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, ".vercel/output");
const functionDir = path.join(output, "functions/api.func");

const json = (file, value) => writeFile(file, JSON.stringify(value, null, 2));

function run(...args) {
  const { status } = spawnSync("pnpm", args, { cwd: root, stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}

run("--filter", "@workspace/coherent", "build");

const hasDatabase = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

await rm(output, { recursive: true, force: true });
await mkdir(functionDir, { recursive: true });
await cp(path.join(root, "artifacts/coherent/dist/public"), path.join(output, "static"), { recursive: true });

await bundle("src/app.ts", path.join(functionDir, "index.mjs"), {
  define: { "process.env.NODE_ENV": '"production"' },
});
if (hasDatabase) {
  // Only production deployments change the database, so a preview can't alter live data.
  if (process.env.VERCEL_ENV === "production") run("--filter", "@workspace/scripts", "setup-db");
} else {
  console.warn("No DATABASE_URL yet, so the app will use a temporary database. See README.md.");
  run("--filter", "@workspace/scripts", "setup-db", "--pack", path.join(functionDir, "starter-db.tar.gz"));
  const pglite = path.join(root, "lib/db/node_modules/@electric-sql/pglite/dist");
  for (const file of ["pglite.wasm", "pglite.data"]) await cp(path.join(pglite, file), path.join(functionDir, file));
}

await json(path.join(functionDir, "package.json"), { type: "module" });
await json(path.join(functionDir, ".vc-config.json"), {
  runtime: "nodejs22.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  maxDuration: 300,
});

const newsDir = path.join(output, "functions/api-news.func");
await mkdir(newsDir);
await bundle("src/news-app.ts", path.join(newsDir, "index.mjs"), { define: { "process.env.NODE_ENV": '"production"' } });
await json(path.join(newsDir, "package.json"), { type: "module" });
await json(path.join(newsDir, ".vc-config.json"), { runtime: "nodejs22.x", handler: "index.mjs", launcherType: "Nodejs", shouldAddHelpers: false, maxDuration: 120 });

await json(path.join(output, "config.json"), {
  version: 3,
  routes: [
    {
      src: "/(.*)",
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Frame-Options": "SAMEORIGIN",
      },
      continue: true,
    },
    { src: "/assets/(.*)", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { src: "/api/news/.*", dest: "/api-news" },
    { src: "/api(/.*)?", dest: "/api" },
    { handle: "filesystem" },
    { src: "/assets/(.*)", status: 404 },
    { src: "/(.*)", dest: "/index.html" },
  ],
});
console.log("Vercel output ready");
