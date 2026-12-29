import { LIST } from "./list";

export type FamilyId = "basics" | "logic" | "evidence" | "odds" | "numbers" | "mind" | "feel" | "ahead" | "tradeoffs" | "doing" | "learning" | "systems" | "science" | "money" | "strategy" | "people" | "persuasion" | "outside" | "values" | "invent";
export type Lens = { id: string; name: string; family: FamilyId; idea: string; ask: string; example: string; trap: string };

export const FAMILIES: { id: FamilyId; name: string; about: string }[] = [
  { id: "basics", name: "Think clearly", about: "Take the question itself apart." },
  { id: "logic", name: "Argue soundly", about: "Check that one step really leads to the next." },
  { id: "evidence", name: "Test the evidence", about: "Ask how you know." },
  { id: "odds", name: "Weigh the odds", about: "Decide when you can't be sure." },
  { id: "numbers", name: "Read the numbers", about: "See what a figure says, and what it hides." },
  { id: "mind", name: "Catch yourself", about: "Notice the tricks your own mind plays." },
  { id: "feel", name: "Know your feelings", about: "Think clearly when something matters to you." },
  { id: "ahead", name: "Look ahead", about: "Follow a choice into the future." },
  { id: "tradeoffs", name: "Choose well", about: "Spend your time, money and effort where they count." },
  { id: "doing", name: "Get it done", about: "Turn a decision into something finished." },
  { id: "learning", name: "Learn faster", about: "Get better at getting better." },
  { id: "systems", name: "See the system", about: "Find what connects to what." },
  { id: "science", name: "Use science", about: "Use what nature and the lab have worked out." },
  { id: "money", name: "Follow the money", about: "See who pays, who gains, and what it's worth." },
  { id: "strategy", name: "Play to win", about: "Choose your ground when others are choosing theirs." },
  { id: "people", name: "Read people", about: "Work out what others want, and why." },
  { id: "persuasion", name: "Make your case", about: "Be heard, and notice how others move you." },
  { id: "outside", name: "Step outside", about: "See it from where you don't stand." },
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
