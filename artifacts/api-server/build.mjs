import path from "node:path";
import { readFile, rm } from "node:fs/promises";
import { build } from "esbuild";

const root = import.meta.dirname;

/** pdf-parse picks one of four bundled PDF.js copies at run time. Ship only the one it uses. */
const singlePdfJs = {
  name: "single-pdfjs",
  setup({ onLoad }) {
    onLoad({ filter: /pdf-parse\/lib\/pdf-parse\.js$/ }, async ({ path: file }) => ({
      contents: (await readFile(file, "utf8")).replace("${options.version}", "v1.10.100"),
    }));
  },
};

/** Bundles one entry point, with everything it needs, into a single file. */
export function bundle(entry, outfile, options = {}) {
  return build({
    entryPoints: [path.resolve(root, entry)],
    outfile,
    platform: "node",
    target: "node22",
    bundle: true,
    format: "esm",
    sourcemap: "linked",
    logLevel: "warning",
    plugins: [singlePdfJs],
    external: ["pg-native"],
    ...options,
    // CommonJS packages inside an ES module bundle still expect these globals.
    banner: {
      js: `import { createRequire as __createRequire } from "node:module";
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __pathDirname } from "node:path";
const require = __createRequire(import.meta.url);
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __pathDirname(__filename);`,
    },
  });
}

if (process.argv[1] === import.meta.filename) {
  const dist = path.resolve(root, "dist");
  await rm(dist, { recursive: true, force: true });
  await bundle("src/index.ts", path.join(dist, "index.mjs"));
}
