import { Anchor, BookOpen, Blocks, CircleHelp, DoorOpen, GitBranch, Heart, Map, MessageSquare, Quote, RefreshCw, Shield, Shuffle, Sparkles, Star, Target, Waves, type LucideIcon } from "lucide-react";
import type { Kind } from "@/components/practice/kinds";

export type AssetKind = {
  id: string; label: string; icon: LucideIcon;
  /** The kind of Vault item it becomes. */
  vaultType: Kind;
  /** The model's own patterns that belong here, if any do. */
  patternType: Kind | null;
  text: string; example: string;
  /** Also asks where or when it was said. */
  withContext?: boolean;
};

export const ASSETS: AssetKind[] = [
  { id: "patterns", label: "Patterns", icon: Shuffle, vaultType: "pattern", patternType: "pattern", text: "Named techniques with more than one step", example: "Objection, validation, reframe, solution" },
  { id: "vocabulary", label: "Vocabulary", icon: BookOpen, vaultType: "vocabulary", patternType: "vocabulary", text: "Words that carry weight", example: "Galvanize: to move people into action" },
  { id: "phrases", label: "Signature phrases", icon: MessageSquare, vaultType: "phrase", patternType: "phrase", text: "Phrases they come back to", example: "“Let me be clear…” or “The reality is…”" },
  { id: "quotes", label: "Quotes", icon: Quote, vaultType: "phrase", patternType: null, text: "Lines worth remembering, and where they said them", example: "“The time is always right to do what is right.”", withContext: true },
  { id: "openings", label: "Openings", icon: DoorOpen, vaultType: "template", patternType: null, text: "How they begin", example: "Starts with a personal failure that taught them something" },
  { id: "closings", label: "Closings", icon: Target, vaultType: "template", patternType: null, text: "How they land it", example: "Paints the world after the work is done" },
  { id: "connectors", label: "Connectors", icon: GitBranch, vaultType: "connector", patternType: "connector", text: "Words they use to get from one idea to the next", example: "“At the same time”, “What is interesting is…”" },
  { id: "structures", label: "Sentence structures", icon: Blocks, vaultType: "structure", patternType: "structure", text: "Sentences with gaps you fill in", example: "I understand [CONCERN], but if we step back, [OPPORTUNITY]" },
  { id: "tone_shifts", label: "Tone shifts", icon: Waves, vaultType: "tone_shift", patternType: "tone_shift", text: "Where the feeling turns", example: "Calm, then firm when someone challenges them" },
  { id: "frameworks", label: "Story frameworks", icon: Anchor, vaultType: "template", patternType: "template", text: "The shapes of their stories", example: "Problem, struggle, turning point, victory, lesson" },
  { id: "analogies", label: "Analogies", icon: Sparkles, vaultType: "phrase", patternType: null, text: "Comparisons that make an idea stick", example: "“Leadership is like steering a ship in a storm”", withContext: true },
  { id: "reframing", label: "Reframing", icon: RefreshCw, vaultType: "pattern", patternType: null, text: "How they turn a thing around", example: "Failure becomes feedback, delay becomes preparation" },
  { id: "questions", label: "Powerful questions", icon: CircleHelp, vaultType: "phrase", patternType: null, text: "Questions that change how people think", example: "“What's the real problem here?”" },
  { id: "objections", label: "Handling objections", icon: Shield, vaultType: "phrase", patternType: null, text: "What they say to pushback", example: "“That's a fair concern. Here's how I think about it…”", withContext: true },
  { id: "emotional", label: "Emotional triggers", icon: Heart, vaultType: "tone_shift", patternType: null, text: "How they move people", example: "Hope, when they describe where this is going", withContext: true },
  { id: "moves", label: "Signature moves", icon: Star, vaultType: "pattern", patternType: null, text: "Things only they do, again and again", example: "A pause, a reflection, then the vision" },
  { id: "blueprints", label: "Blueprints", icon: Map, vaultType: "template", patternType: null, text: "A whole message, from open to close", example: "Story, empathy, problem, vision, call to action" },
];
