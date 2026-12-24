import { BookOpen, GitBranch, Hash, LayoutTemplate, MessageSquare, Shuffle, Tag, type LucideIcon } from "lucide-react";
import { KINDS, kindLook, type Kind } from "@/components/practice/kinds";

const ICONS: Record<Kind, LucideIcon> = { pattern: Tag, phrase: MessageSquare, connector: GitBranch, structure: Hash, tone_shift: Shuffle, vocabulary: BookOpen, template: LayoutTemplate };

export const KIND_LIST = Object.keys(KINDS) as Kind[];
export const itemLook = (type: string) => ({ ...kindLook(type), icon: ICONS[type as Kind] ?? Tag });

export const COLORS = [
  { id: "orange", label: "Orange", hue: "#FF6A4A" },
  { id: "blue", label: "Blue", hue: "#5AA2FF" },
  { id: "purple", label: "Purple", hue: "#B98CFF" },
  { id: "teal", label: "Teal", hue: "#2DD4BF" },
  { id: "yellow", label: "Yellow", hue: "#FFC72C" },
  { id: "pink", label: "Pink", hue: "#FF7AB8" },
];
export const colorHue = (id: string) => (COLORS.find((c) => c.id === id) ?? COLORS[0]).hue;

/** How the starter collections are grouped. Each group has one colour, so its drawers stand together. */
export const SHELVES = [
  { id: "essentials", label: "Essentials", hue: colorHue("orange") },
  { id: "leading", label: "Leading people", hue: colorHue("blue") },
  { id: "work", label: "At work", hue: colorHue("teal") },
  { id: "persuading", label: "Winning people over", hue: colorHue("purple") },
  { id: "hard", label: "Hard conversations", hue: colorHue("yellow") },
  { id: "stage", label: "On stage and in life", hue: colorHue("pink") },
];

export const EMOJIS = ["📁", "⚡", "🎯", "💡", "🔥", "🌟", "💬", "🏆", "🛡️", "🎤", "🤝", "🧠", "📊", "🎭", "✨", "💼", "🚀"];

/** An emoji for a collection the AI named. */
export function emojiFor(name: string) {
  const n = name.toLowerCase();
  if (/leader|executive/.test(n)) return "🏆";
  if (/negotiat|pitch|investor/.test(n)) return "🤝";
  if (/conflict|difficult|pressure/.test(n)) return "🔥";
  if (/emotion|empathy/.test(n)) return "💙";
  if (/career|interview/.test(n)) return "💼";
  if (/story/.test(n)) return "🎭";
  if (/persuasion|influence/.test(n)) return "⚡";
  if (/team|communication/.test(n)) return "💬";
  if (/strategy|strategic/.test(n)) return "🎯";
  return "📁";
}

export const mastery = (score: number) => (score >= 80 ? "Mastered" : score >= 50 ? "Developing" : "Beginner");

export function lastDrilled(date: string | null) {
  if (!date) return "Never";
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  return days < 1 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
}

const NATURAL: Record<string, string> = { natural: "Used naturally", forced: "A little forced", missing: "Not used" };
export const naturalness = (id: string) => NATURAL[id] ?? id;

export const items = (n: number) => (n === 1 ? "1 item" : `${n} items`);
