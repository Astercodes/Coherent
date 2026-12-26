import { AudioLines, Captions, Ear, Mic, type LucideIcon } from "lucide-react";
import type { EmotionState } from "../data";

export type TalkMode = "live" | "tap" | "listen" | "text";
export type Pressure = "warmup" | "realistic" | "grilling";

export const TALK_MODES: { id: TalkMode; label: string; short: string; about: string; icon: LucideIcon }[] = [
  { id: "live", label: "Live conversation", short: "Live", about: "Just talk. They hear when you've finished, and you can cut in.", icon: AudioLines },
  { id: "tap", label: "Tap to talk", short: "Tap", about: "Tap the mic, say your piece, tap again to send it.", icon: Mic },
  { id: "listen", label: "Type and listen", short: "Listen", about: "You type. They answer out loud.", icon: Ear },
  { id: "text", label: "Text only", short: "Text", about: "No sound at all, for the bus or the library.", icon: Captions },
];

export const PRESSURES: { id: Pressure; label: string; about: string; face: EmotionState; color: string }[] = [
  { id: "warmup", label: "Warm-up", about: "Patient, one question at a time", face: "engaged", color: "#3DDC9F" },
  { id: "realistic", label: "Realistic", about: "Like a real day at work", face: "skeptical", color: "#FFC72C" },
  { id: "grilling", label: "Grilling", about: "They interrupt and pile on", face: "hostile", color: "#FF4D2E" },
];

export type Choices = { talk: TalkMode; pressure: Pressure };

const KEY = "coherent:arena-modes";

export function savedChoices(): Choices {
  let saved: Partial<Choices> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Choices>; } catch { /* Nothing usable is saved. */ }
  return {
    talk: TALK_MODES.find((m) => m.id === saved.talk)?.id ?? "live",
    pressure: PRESSURES.find((p) => p.id === saved.pressure)?.id ?? "realistic",
  };
}

export function saveChoices(choices: Choices) {
  try { localStorage.setItem(KEY, JSON.stringify(choices)); } catch { /* Private browsing. */ }
}
