import { LIST } from "./list";

export type FamilyId = "basics" | "ahead" | "odds" | "evidence" | "mind" | "tradeoffs" | "systems" | "people" | "values" | "invent";
export type Lens = { id: string; name: string; family: FamilyId; idea: string; ask: string; example: string; trap: string };

export const FAMILIES: { id: FamilyId; name: string; about: string }[] = [
  { id: "basics", name: "Think clearly", about: "Take the question itself apart." },
  { id: "ahead", name: "Look ahead", about: "Follow a choice into the future." },
  { id: "odds", name: "Weigh the odds", about: "Decide when you can't be sure." },
  { id: "evidence", name: "Test the evidence", about: "Ask how you know." },
  { id: "mind", name: "Catch yourself", about: "Notice the tricks your own mind plays." },
  { id: "tradeoffs", name: "Choose well", about: "Spend your time, money and effort where they count." },
  { id: "systems", name: "See the system", about: "Find what connects to what." },
  { id: "people", name: "Read people", about: "Work out what others want, and why." },
  { id: "values", name: "Do right", about: "Check a choice against what you stand for." },
  { id: "invent", name: "Invent", about: "Find an answer nobody has offered yet." },
];

const idOf = (name: string) => name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-");

export const LENSES: Lens[] = FAMILIES.flatMap(({ id: family }) =>
  LIST[family].trim().split("\n").map((line) => {
    const [name, idea, ask, example, trap] = line.split(" | ").map((part) => part.trim());
    return { id: idOf(name), name, family, idea, ask, example, trap };
  }));

const BY_ID = new Map(LENSES.map((lens) => [lens.id, lens]));
export const findLens = (id: unknown): Lens | undefined => (typeof id === "string" ? BY_ID.get(id) : undefined);

/** How many lenses a question can go through. */
export const DEPTHS = [3, 5, 7] as const;
