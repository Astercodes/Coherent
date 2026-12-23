import { Briefcase, Coffee, Flame, Globe, Handshake, Mic, TrendingUp, Users, Zap, type LucideIcon } from "lucide-react";
import type { EmotionState } from "@/components/practice/person";

export type Category = {
  key: string;
  label: string;
  icon: LucideIcon;
  hue: string;
  /** Colours for the people, picked to stand out on the hue. */
  cast: [string, string, string];
};

export const CATEGORIES: Category[] = [
  { key: "interview", label: "Interviews & Career", icon: Briefcase, hue: "#B98CFF", cast: ["#FFC72C", "#FF4D2E", "#FFFFFF"] },
  { key: "workplace", label: "Workplace Communication", icon: Users, hue: "#5AA2FF", cast: ["#FF8A3D", "#FFC72C", "#FFFFFF"] },
  { key: "leadership", label: "Leadership & Management", icon: TrendingUp, hue: "#FFB020", cast: ["#3B82F6", "#FF4D2E", "#A66BFF"] },
  { key: "conflict", label: "Conflict & Difficult Conversations", icon: Flame, hue: "#FF6B62", cast: ["#FFC72C", "#FFFFFF", "#5AA2FF"] },
  { key: "negotiation", label: "Negotiation & Persuasion", icon: Handshake, hue: "#FFC72C", cast: ["#FF4D2E", "#A66BFF", "#10B981"] },
  { key: "networking", label: "Networking & Social Situations", icon: Globe, hue: "#4ADE80", cast: ["#FF7AB8", "#FFC72C", "#A66BFF"] },
  { key: "presentation", label: "Presentations & Public Speaking", icon: Mic, hue: "#FF7AB8", cast: ["#FFC72C", "#3B82F6", "#FFFFFF"] },
  { key: "casual", label: "Casual / Everyday Conversations", icon: Coffee, hue: "#2DD4BF", cast: ["#FF4D2E", "#FFC72C", "#FF7AB8"] },
  { key: "high_stakes", label: "High Stakes & Pressure", icon: Zap, hue: "#FF8A3D", cast: ["#5AA2FF", "#FFFFFF", "#FFC72C"] },
];

const OTHER: Category = { key: "other", label: "Other Scenarios", icon: Zap, hue: "#D5DCE6", cast: ["#FF4D2E", "#3B82F6", "#FFC72C"] };

export const categoryLook = (key?: string) => CATEGORIES.find((c) => c.key === key) ?? OTHER;

/** Each simulation has its own person, the same one on every screen. */
export function counterpart(id: number, category?: string) {
  return { color: categoryLook(category).cast[id % 3], index: id };
}

/** The face they start with, given how hard they push and how formal they are. */
export function moodFor(difficulty: string, tone = "neutral"): EmotionState {
  const moods: Record<string, Record<string, EmotionState>> = {
    beginner: { casual: "nodding", neutral: "engaged", formal: "neutral" },
    intermediate: { casual: "engaged", neutral: "neutral", formal: "skeptical" },
    advanced: { casual: "bored", neutral: "skeptical", formal: "hostile" },
  };
  return moods[difficulty]?.[tone] ?? "neutral";
}
