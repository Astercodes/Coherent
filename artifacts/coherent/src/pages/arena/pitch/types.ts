export type PitchPhase = "pitch" | "questions";

/** `title` and `text` say what is on the slide. The people in the room know it only through them. */
export type Slide = { title: string; text: string; image: Blob };

export type Deck = { name: string; slides: Slide[] };

/** What makes a pitch its own kind of session. */
export type PitchSetup = {
  /** How long you have to present, such as 7.5. Null for as long as you like. */
  minutes: number | null;
  deck?: Deck;
};

export type PitchReview = {
  /** Whether each person would say yes. */
  panel?: { name: string; verdict: "yes" | "maybe" | "no"; reason: string }[];
  slides?: { slide: number; verdict: "strong" | "fix"; note: string }[];
  pitch?: { seconds: number; interruptions: number };
};
