import type { DissectionResult } from "@workspace/api-client-react";
import { FileText, Link2, MessagesSquare, Mic, Upload, type LucideIcon } from "lucide-react";
import { restingFace, type EmotionState } from "@/components/practice/person";

export type Analysis = DissectionResult & {
  extractedFrom?: string;
  extractedPhrases?: { phrase: string; use: string }[];
  extractedConnectors?: string[];
  extractedStructures?: { name: string; template: string }[];
  toneShifts?: { from: string; to: string; trigger: string }[];
};

export type AutoSaveResult = { saved: number; breakdown: Record<string, number> };

export type Kind = "pattern" | "phrase" | "connector" | "structure" | "tone_shift" | "vocabulary";

/** One found thing, opened up. */
export type Detail = { kind: Kind; name: string; content: string; explanation?: string; example?: string; practice: string };

/** Each kind keeps its colour wherever it appears: the example, the text, the results and the dialog. */
export const KINDS: Record<Kind, { one: string; many: string; hue: string }> = {
  pattern: { one: "Pattern", many: "Patterns", hue: "#FF6A4A" },
  phrase: { one: "Phrase", many: "Phrases", hue: "#5AA2FF" },
  connector: { one: "Connector", many: "Connectors", hue: "#2DD4BF" },
  structure: { one: "Structure", many: "Structures", hue: "#B98CFF" },
  tone_shift: { one: "Tone shift", many: "Tone shifts", hue: "#FFC72C" },
  vocabulary: { one: "Vocabulary", many: "Vocabulary", hue: "#FF7AB8" },
};

export type InputMode = "text" | "url" | "file" | "audio" | "conversation";

export const MODES: { id: InputMode; label: string; icon: LucideIcon; hint: string; busy: string }[] = [
  { id: "text", label: "Text", icon: FileText, hint: "Any email, speech or article", busy: "Taking it apart…" },
  { id: "url", label: "Link", icon: Link2, hint: "A YouTube video, article or public page", busy: "Reading the page…" },
  { id: "file", label: "File", icon: Upload, hint: "A PDF, DOCX or TXT document, up to 25 MB", busy: "Reading the file…" },
  { id: "audio", label: "Audio", icon: Mic, hint: "An MP3, WAV, M4A or OGG recording, up to 25 MB", busy: "Listening to it…" },
  { id: "conversation", label: "Chat", icon: MessagesSquare, hint: "A WhatsApp, Slack or email thread", busy: "Taking it apart…" },
];

export const SOURCES: Record<string, string> = { text: "Text", url: "Link", file: "File", audio: "Audio", conversation: "Chat" };

const TONES: Record<string, { hue: string; color: string; face: EmotionState }> = {
  collaborative: { hue: "#4ADE80", color: "#FF7AB8", face: "nodding" },
  assertive: { hue: "#FF8A3D", color: "#5AA2FF", face: "neutral" },
  diplomatic: { hue: "#5AA2FF", color: "#FFC72C", face: "engaged" },
  neutral: { hue: "#D5DCE6", color: "#FF4D2E", face: "neutral" },
  empathetic: { hue: "#B98CFF", color: "#FFC72C", face: "engaged" },
  confrontational: { hue: "#FF6B62", color: "#FFFFFF", face: "hostile" },
};

export const toneLook = (tone: string) => TONES[tone.toLowerCase()] ?? TONES.neutral;

/** Tone shifts come in the model's own words, so the face is a reading of them. */
export const toneFace = (tone: string): EmotionState => TONES[tone.toLowerCase()]?.face ?? restingFace(tone);
