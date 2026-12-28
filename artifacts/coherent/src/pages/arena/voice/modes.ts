import { AudioLines, Captions, Ear, Hand, Mic, Timer, type LucideIcon } from "lucide-react";
import type { EmotionState } from "../data";

export type TalkMode = "live" | "tap" | "listen" | "text";
/** Who decides that you've finished talking in a live conversation: you, or a pause. */
export type Ending = "me" | "pause";
export type Pressure = "warmup" | "realistic" | "grilling";

export const TALK_MODES: { id: TalkMode; label: string; short: string; about: string; icon: LucideIcon }[] = [
  { id: "live", label: "Live conversation", short: "Live", about: "The mic stays on, so just talk. You can cut in too.", icon: AudioLines },
  { id: "tap", label: "Tap to talk", short: "Tap", about: "Tap the mic, say your piece, then tap Done to send it.", icon: Mic },
  { id: "listen", label: "Type and listen", short: "Listen", about: "You type. They answer out loud.", icon: Ear },
  { id: "text", label: "Text only", short: "Text", about: "No sound at all, for the bus or the library.", icon: Captions },
];

export const ENDINGS: { id: Ending; label: string; about: string; icon: LucideIcon }[] = [
  { id: "me", label: "When I tap Done", about: "Pause and think for as long as you like. Nobody hears it until you're ready.", icon: Hand },
  { id: "pause", label: "When I pause", about: "Hands-free. A few seconds of silence sends it, and in a pitch they may cut in.", icon: Timer },
];

export const PRESSURES: { id: Pressure; label: string; about: string; face: EmotionState; color: string }[] = [
  { id: "warmup", label: "Warm-up", about: "Patient, one question at a time", face: "engaged", color: "#3DDC9F" },
  { id: "realistic", label: "Realistic", about: "Like a real day at work", face: "skeptical", color: "#FFC72C" },
  { id: "grilling", label: "Grilling", about: "They interrupt and pile on", face: "hostile", color: "#FF4D2E" },
];

export type Choices = { talk: TalkMode; ending: Ending; pressure: Pressure };

const KEY = "coherent:arena-modes";

export function savedChoices(): Choices {
  let saved: Partial<Choices> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Choices>; } catch { /* Nothing usable is saved. */ }
  return {
    talk: TALK_MODES.find((m) => m.id === saved.talk)?.id ?? "live",
    ending: ENDINGS.find((e) => e.id === saved.ending)?.id ?? "me",
    pressure: PRESSURES.find((p) => p.id === saved.pressure)?.id ?? "realistic",
  };
}

export function saveChoices(choices: Choices) {
  try { localStorage.setItem(KEY, JSON.stringify(choices)); } catch { /* Private browsing. */ }
}
