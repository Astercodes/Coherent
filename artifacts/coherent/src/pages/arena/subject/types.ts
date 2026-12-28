export type Way = "discuss" | "explain" | "exam" | "defend";
export type Level = "new" | "some" | "expert";

/** What makes a session a subject drill. */
export type SubjectSetup = { topic: string; way: Way; level: Level };

export type SubjectReview = {
  subject?: {
    /** The main ideas, and how well you had each. `said` is empty for what you missed. */
    ideas: { idea: string; verdict: "solid" | "explored" | "shaky" | "wrong" | "missed"; said: string; right: string }[];
    /** Questions to try next. */
    next: string[];
  };
};
