import { Library, MessageSquare, Puzzle, Target, type LucideIcon } from "lucide-react";
import type { UserScores, RecommendationType } from "@workspace/api-client-react";
import type { EmotionState } from "@/components/practice/person";

export type SkillKey = "fluencyScore" | "adaptabilityScore" | "engagementScore" | "patternMasteryScore" | "vocabularyScore";

/** One person for each skill. `from` says what the score is worked out from. */
export const SKILLS: { key: SkillKey; name: string; color: string; from: string }[] = [
  { key: "fluencyScore", name: "Fluency", color: "#5AA2FF", from: "How smoothly you spoke in your last ten scored simulations and arena sessions." },
  { key: "adaptabilityScore", name: "Adaptability", color: "#FFC72C", from: "How many kinds of conversation you've tried, and how you adjusted in the arena." },
  { key: "engagementScore", name: "Engagement", color: "#FF4D2E", from: "How well you kept the other person with you in your last ten scored sessions." },
  { key: "patternMasteryScore", name: "Patterns", color: "#B98CFF", from: "How often you use the core patterns. Five uses of one counts as knowing it." },
  { key: "vocabularyScore", name: "Vocabulary", color: "#FFFFFF", from: "How well you know the words and phrases you've drilled in your Vault." },
];
export type Skill = (typeof SKILLS)[number] & { score: number };
export const withScores = (scores: UserScores): Skill[] => SKILLS.map((s) => ({ ...s, score: scores[s.key] }));

export type Level = "strength" | "developing" | "weakness";
export const LEVELS: Record<Level, { label: string; hue: string }> = {
  strength: { label: "Strength", hue: "#4ADE80" },
  developing: { label: "Developing", hue: "#FFC72C" },
  weakness: { label: "Needs work", hue: "#FF6A4A" },
};
/** The same cut-offs the server uses. */
export const levelOf = (score: number): Level => (score >= 70 ? "strength" : score >= 50 ? "developing" : "weakness");
export const faceOf = (score: number): EmotionState => (!score ? "bored" : score >= 80 ? "impressed" : score >= 70 ? "nodding" : score >= 50 ? "neutral" : "confused");

export const NEXT: Record<RecommendationType, { label: string; hue: string; icon: LucideIcon; href: (id?: number | null) => string }> = {
  simulation: { label: "Simulation", hue: "#FF6A4A", icon: MessageSquare, href: (id) => (id ? `/simulations/${id}` : "/simulations") },
  mission: { label: "Mission", hue: "#FFC72C", icon: Target, href: (id) => (id ? `/missions/${id}` : "/missions") },
  pattern: { label: "Pattern", hue: "#B98CFF", icon: Puzzle, href: () => "/vault" },
  vocabulary: { label: "Vocabulary", hue: "#FF7AB8", icon: Library, href: () => "/vault" },
};
