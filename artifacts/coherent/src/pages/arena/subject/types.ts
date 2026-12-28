export type Way = "discuss" | "explain" | "exam" | "defend" | "learn" | "review";
export type Level = "new" | "some" | "expert";

/** What makes a session a subject drill. */
export type SubjectSetup = {
  topic: string; way: Way; level: Level;
  /** What to recall, the weakest first. Only in a review. */
  ideas?: RecallIdea[];
};

/** One idea from an earlier session, and the fact it comes down to. */
export type RecallIdea = { idea: string; right: string };

export type SubjectReview = {
  subject?: {
    /** The main ideas, and how well you had each. `said` is empty for what you missed. */
    ideas: { idea: string; verdict: "solid" | "explored" | "shaky" | "wrong" | "missed"; said: string; right: string }[];
    /** Questions to try next. */
    next: string[];
  };
};
