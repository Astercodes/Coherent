import type { Difficulty } from "../arena/data";

/** What the files in ./briefs say, as written. The README there explains the lines. */
const FILES = import.meta.glob<string>("./briefs/*.txt", { query: "?raw", import: "default", eager: true });
const LEVELS: Record<string, Difficulty> = { b: "beginner", i: "intermediate", a: "advanced", x: "expert" };

export type BriefCard = { id: string; title: string; level: Difficulty; words: number; reader: string; task: string };
export type Desk = { id: string; name: string; about: string; briefs: BriefCard[] };

const slug = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function readDesks(file: string): Desk[] {
  const desks: Desk[] = [];
  for (const line of file.split("\n")) {
    const parts = line.replace(/^# /, "").split(" | ").map((p) => p.trim());
    if (line.startsWith("# ")) desks.push({ id: parts[0], name: parts[1], about: parts[2], briefs: [] });
    else if (line.trim()) {
      const [title, level, words, reader, task] = parts;
      desks[desks.length - 1].briefs.push({ id: slug(title), title, level: LEVELS[level], words: Number(words), reader, task });
    }
  }
  return desks;
}

/** One group for each file. */
export const DESK_GROUPS = [
  { id: "work", label: "Work" }, { id: "business", label: "Business" }, { id: "study", label: "Study" },
  { id: "public", label: "Public voice" }, { id: "stories", label: "Stories" }, { id: "life", label: "Life" },
].map((g) => ({ ...g, desks: readDesks(Object.entries(FILES).find(([path]) => path.endsWith(`-${g.id}.txt`))?.[1] ?? "") }));

export const DESKS = DESK_GROUPS.flatMap((g) => g.desks);
export const BRIEFS = DESKS.flatMap((desk) => desk.briefs.map((brief) => ({ desk, brief })));
export const deskOf = (id?: string) => DESKS.find((d) => d.id === id);
