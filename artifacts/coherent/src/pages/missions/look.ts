import type { EmotionState } from "@/components/practice/person";

export const CATEGORIES = ["career", "social", "leadership", "negotiation", "networking"] as const;

const HUES: Record<string, string> = {
  career: "#FF8A3D",
  social: "#FF7AB8",
  leadership: "#B98CFF",
  negotiation: "#4ADE80",
  networking: "#35D4EE",
};

export const missionHue = (category: string) => HUES[category] ?? "#FFC72C";

export const LEVEL: Record<string, number> = { beginner: 1, intermediate: 2, advanced: 3 };

export const OUTCOMES = [
  { value: "successful", label: "Successful", face: "impressed" },
  { value: "partial", label: "Partly successful", face: "neutral" },
  { value: "unsuccessful", label: "Not this time", face: "confused" },
] as const satisfies readonly { value: string; label: string; face: EmotionState }[];
