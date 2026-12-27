import type { Participant } from "./data";
import type { Pressure, TalkMode } from "./voice/modes";

export type Phase = "library" | "subscenario" | "custom" | "briefing" | "session" | "score" | "review";

export type SessionConfig = {
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Participant[];
  customPrompt?: string;
  talk: TalkMode;
  pressure: Pressure;
};

/** One character's turn to speak. */
export type Line = { speakerId: string; name: string; action: string; style: string; text: string };

export type Opening = { scene: string; lines: Line[] };

export type ParticipantEmotion = { id: string; emotion: string };

export type SessionMessage =
  /** `seconds` is set when it was spoken. */
  | { role: "user"; content: string; seconds?: number }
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
};

export type FloatingReaction = { id: string; emotion: string; participantId: string };
