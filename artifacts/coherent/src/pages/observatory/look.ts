import { BookOpen, FileText, Mic, Video, type LucideIcon } from "lucide-react";

export type SourceType = "video" | "audio" | "text" | "file";

export type SessionSummary = {
  id: number; title: string; description: string; sourceType: SourceType;
  status: "active" | "completed" | "archived"; minedCount: number; notesCount: number;
  createdAt: string; updatedAt: string;
};

export type Wisdom = { id: number; rawInsight: string; refinedPrinciple: string; why: string; reviewQuestion?: string; nextReviewAt: string | null };

export const SOURCES: Record<SourceType, { label: string; icon: LucideIcon; hue: string }> = {
  text: { label: "Text", icon: FileText, hue: "#5AA2FF" },
  video: { label: "Video", icon: Video, hue: "#FF6A4A" },
  audio: { label: "Audio", icon: Mic, hue: "#FFC72C" },
  file: { label: "Document", icon: BookOpen, hue: "#4ADE80" },
};

export type LabId = "observation" | "reflection" | "socratic" | "concept" | "connection" | "challenge" | "reconstruction" | "debate" | "creation" | "wisdom";

/** `tab` is the short name on the session screen, `about` is the card here, and `intro` opens the lab itself. */
export const LABS: { id: LabId; name: string; tab: string; hue: string; about: string; intro: string }[] = [
  { id: "observation", name: "Observation Lab", tab: "Observe", hue: "#5AA2FF", about: "Notice hidden patterns, unstated assumptions and missing evidence.", intro: "Five deep questions that bring out what others miss: patterns, omissions and hidden assumptions." },
  { id: "reflection", name: "Reflection Lab", tab: "Reflect", hue: "#B98CFF", about: "Journal through five levels. Each answer unlocks the next.", intro: "Five levels of reflection. Each answer unlocks the next and takes you deeper." },
  { id: "socratic", name: "Socratic Lab", tab: "Socratic", hue: "#FF8A3D", about: "State a belief, and let Socrates take it apart.", intro: "State a belief from this content. Socrates will question what it rests on." },
  { id: "concept", name: "Concept Lab", tab: "Concept", hue: "#2DD4BF", about: "Pull out every idea and see how they fit together.", intro: "Every key idea in this content, with a definition, examples and connections." },
  { id: "connection", name: "Connection Lab", tab: "Connect", hue: "#4ADE80", about: "Link this content to what you already know, in any field.", intro: "How does this connect to other knowledge, experiences, books or fields you know?" },
  { id: "challenge", name: "Challenge Lab", tab: "Challenge", hue: "#FFC72C", about: "Use the idea in real situations, at three levels.", intro: "Three real situations: easy, medium and hard. Pick one and put your understanding to work." },
  { id: "reconstruction", name: "Reconstruct Lab", tab: "Rebuild", hue: "#FF6A4A", about: "Look away and rebuild it from memory. See how much you kept.", intro: "Without looking at the content, write everything you understood and remember. You'll get a score for how much you kept." },
  { id: "debate", name: "Debate Lab", tab: "Debate", hue: "#35D4EE", about: "Defend both sides of an idea with equal force.", intro: "Enter an idea and see both sides argued equally well. Then defend the side you disagree with." },
  { id: "creation", name: "Creation Lab", tab: "Create", hue: "#FF7AB8", about: "Build your own framework, analogy, story or mental model.", intro: "Build something original from what you learned: a framework, an analogy, a story or a mental model." },
  { id: "wisdom", name: "Wisdom Lab", tab: "Wisdom", hue: "#FFE27A", about: "Keep one lasting principle, and come back to it in 90 days.", intro: "Distil one lasting principle from this content. It is refined, then kept for a review in 90 days." },
];

export const labLook = (id: LabId) => LABS.find((l) => l.id === id) ?? LABS[0];

export type Metrics = Record<(typeof METRICS)[number]["key"], number>;

/** In the order they sit around the star map. */
export const METRICS = [
  { key: "observationScore", label: "Observation", hue: "#5AA2FF" },
  { key: "reflectionDepth", label: "Reflection", hue: "#B98CFF" },
  { key: "conceptMastery", label: "Concepts", hue: "#2DD4BF" },
  { key: "criticalThinking", label: "Critical thinking", short: "Critical", hue: "#FF8A3D" },
  { key: "connectionScore", label: "Connections", hue: "#4ADE80" },
  { key: "curiosityIndex", label: "Curiosity", hue: "#FFC72C" },
  { key: "mentalFlexibility", label: "Flexibility", hue: "#35D4EE" },
  { key: "retentionScore", label: "Retention", hue: "#FF6A4A" },
  { key: "creationScore", label: "Creation", hue: "#FF7AB8" },
  { key: "wisdomScore", label: "Wisdom", hue: "#FFE27A" },
] as const;

export const shortDate = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
