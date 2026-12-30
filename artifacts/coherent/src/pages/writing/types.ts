export type Kind = "word" | "phrase" | "pattern" | "structure";

/** Something to take from a piece and use in your own. */
export type Tool = {
  kind: Kind; name: string;
  /** Where it was in the piece, word for word. */
  quote: string;
  meaning: string; use: string; example: string;
  /** Only a structure has parts. */
  parts?: Part[];
};
export type Part = { name: string; does: string };

export type KeptTool = Tool & { id: string; from: string; at: number; /** How often you've used it, or got it right when you tried. */ used: number };

export type Brief = { title: string; desk: string; reader: string; task: string; words: number; own: string };
export type Writer = { name: string; known: string; voice: string; habits: string[]; face: string; opening: string };
export type Model = { title: string; structure: { name: string; why: string }; parts: (Part & { text: string })[]; tools?: Tool[] };

export const SKILLS = ["structure", "clarity", "vocabulary", "flow", "voice", "impact"] as const;
export type Skill = (typeof SKILLS)[number];
export type Note = { quote: string; good: boolean; note: string; better: string };
export type Score = {
  overall: number; summary: string; reader: string; skills: Record<Skill, number>; notes: Note[];
  patterns: { name: string; quote: string }[]; rework: { quote: string; text: string; why: string } | null;
  changed: string; next: string;
  /** How much of it is the writer's own wording, 0 to 100. */
  borrowed: number;
};
/** A draft that has been read. `writer` is who read it. */
export type Draft = { text: string; at: number; writer: number; score: Score };

export const STEPS = ["writers", "study", "write", "feedback"] as const;
export type Step = (typeof STEPS)[number];
/** Part by part follows a structure, and from memory puts everything away. */
export type Way = "parts" | "page" | "memory";

export type Piece = {
  id: string; deskId: string; briefId?: string; brief: Brief; wish: string;
  writers: Writer[]; chosen: number | null; models: Record<number, Model>;
  step: Step; way: Way;
  /** The structure you're following, when it isn't the writer's own. */
  shape?: { name: string; parts: Part[] };
  draft: string; drafts: Draft[];
  startedAt: number; updatedAt: number;
};
