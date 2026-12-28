import type { Participant } from "./data";
import type { Board, MeetingReview, MeetingSetup } from "./meeting/types";
import type { NewsReview, NewsSetup, Source } from "./news/types";
import type { PitchPhase, PitchReview, PitchSetup } from "./pitch/types";
import type { SubjectReview, SubjectSetup } from "./subject/types";
import type { Ending, Pressure, TalkMode } from "./voice/modes";

export type Phase = "library" | "mix" | "subscenario" | "custom" | "briefing" | "session" | "score" | "review";

export type SessionConfig = {
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Participant[];
  customPrompt?: string;
  talk: TalkMode;
  /** Missing from sessions saved before there was a choice. */
  ending?: Ending;
  pressure: Pressure;
  /** Only in the pitch arena. */
  pitch?: PitchSetup;
  /** Only in the meetings arena, when it is run to an agenda. */
  meeting?: MeetingSetup;
  /** Only in subject drills: what they are about. */
  subject?: SubjectSetup;
  /** Only in World News: the news it is about. */
  news?: NewsSetup;
};

/** One character's turn to speak. */
export type Line = { speakerId: string; name: string; action: string; style: string; text: string; /** The slide it is about, from 1. */ slide?: number; /** Where the news in it was reported, when they looked it up. */ sources?: Source[] };

export type Opening = { scene: string; lines: Line[] };

export type ParticipantEmotion = { id: string; emotion: string };

export type UserMessage = {
  role: "user";
  content: string;
  /** Set when it was spoken. */
  seconds?: number;
  /** In a pitch: which part it was said in, the slide on screen, whether it answers someone who cut in, and the seconds presented by then. */
  phase?: PitchPhase;
  slide?: number;
  answering?: boolean;
  at?: number;
  /** In a meeting: the agenda once this had been answered. `at` is then the seconds the meeting had run. */
  board?: Board;
};

export type SessionMessage =
  | UserMessage
  | { role: "scene"; content: string }
  | { role: "line"; line: Line };

export type ScoreBreakdown = {
  overall: number;
  breakdown: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  keyMoments: Array<{ exchange: number; observation: string; impact: "positive" | "negative" }>;
  overallFeedback: string;
  nextFocus: string;
  /** Only when some replies were spoken. */
  delivery?: { replies: number; seconds: number; wordsPerMinute: number };
} & PitchReview & MeetingReview & SubjectReview & NewsReview;

export type FloatingReaction = { id: string; emotion: string; participantId: string };
