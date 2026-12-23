import type { Participant } from "./data";

export type Phase = "library" | "subscenario" | "custom" | "briefing" | "session" | "score";

export type SessionConfig = {
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Participant[];
  customPrompt?: string;
};

export type ParticipantEmotion = { id: string; emotion: string };

export type SessionMessage = {
  role: "user" | "assistant";
  content: string;
  stageDirection?: string;
  body?: string;
  reactions?: ParticipantEmotion[];
};

export type ScoreBreakdown = {
  overall: number;
  breakdown: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  keyMoments: Array<{ exchange: number; observation: string; impact: "positive" | "negative" }>;
  overallFeedback: string;
  nextFocus: string;
};

export type PastSession = {
  id: number;
  arenaType: string;
  scenarioTitle: string;
  isCompleted: boolean;
  scores: ScoreBreakdown | null;
  messageCount: number;
  createdAt: string;
};

export type FloatingReaction = { id: string; emotion: string; participantId: string };
