export type VoiceStyle = "professional" | "natural" | "confident" | "calm" | "energetic";

export const VOICE_STYLES: { id: VoiceStyle; label: string; rate: number; pitch: number }[] = [
  { id: "professional", label: "Professional", rate: 0.9, pitch: 1 },
  { id: "natural", label: "Natural", rate: 1, pitch: 1 },
  { id: "confident", label: "Confident", rate: 1.05, pitch: 1.1 },
  { id: "calm", label: "Calm", rate: 0.85, pitch: 0.85 },
  { id: "energetic", label: "Energetic", rate: 1.1, pitch: 1.15 },
];

/** An older attempt may carry a style that no longer exists. */
export const voiceStyle = (id: string) => VOICE_STYLES.find((v) => v.id === id) ?? VOICE_STYLES[1];

export const hush = () => window.speechSynthesis?.cancel();

/** Reads a text aloud with the browser's own voices. `onEnd` also runs when it is cut short. */
export function speak(text: string, { rate = 1, pitch = 1, voice, onStart, onEnd }: {
  rate?: number; pitch?: number; voice?: SpeechSynthesisVoice | null; onStart?: () => void; onEnd?: () => void;
} = {}) {
  if (!window.speechSynthesis || !text.trim()) return;
  hush();
  const line = new SpeechSynthesisUtterance(text);
  if (voice) line.voice = voice;
  line.rate = rate;
  line.pitch = pitch;
  line.onstart = () => onStart?.();
  line.onend = line.onerror = () => onEnd?.();
  window.speechSynthesis.speak(line);
}

export function speakInStyle(text: string, id: string, handlers: { onStart?: () => void; onEnd?: () => void }) {
  const style = voiceStyle(id);
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const voice = style.id === "professional" ? voices.find((v) => /Google UK|Daniel/.test(v.name))
    : style.id === "natural" ? voices.find((v) => v.lang === "en-US")
    : voices.find((v) => v.lang.startsWith("en"));
  speak(text, { ...style, voice, ...handlers });
}
