import type { Participant } from "../data";

type Sound = "feminine" | "masculine";

/** The server's voices. The most expressive come first. */
const VOICES: Record<Sound, string[]> = {
  feminine: ["en-US-Olivia", "en-GB-Emily", "en-US-Harper", "en-AU-Isla", "en-US-Iris", "en-IN-Priya"],
  masculine: ["en-US-Ethan", "en-GB-Harry", "en-US-Grant", "en-US-Jasper", "en-US-Sage", "en-IN-Dhruv"],
};

/** Characters whose first name suggests a voice. Everyone else is known by a job, and gets either. */
const NAMED: Record<Sound, RegExp> = {
  feminine: /\b(Alexandra|Anna|Arya|Dana|Lena|Liz|Maya|Priya|Sarah)\b/,
  masculine: /\b(Chris|Dan|David|James|Marcus|Raj|Tom)\b/,
};

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export type Casting = Record<string, { voice: string; sound: Sound; seat: number }>;

/** Gives everyone in the room a different voice. The same person sounds the same every time. */
export function castVoices(participants: Participant[]): Casting {
  const taken = new Set<string>();
  const cast: Casting = {};
  const seeded = hash(participants.map((p) => p.name).join());
  participants.forEach((p, seat) => {
    const sound: Sound = p.voice
      ?? (NAMED.feminine.test(p.name) ? "feminine" : NAMED.masculine.test(p.name) ? "masculine" : (seeded + seat) % 2 ? "feminine" : "masculine");
    const pool = VOICES[sound];
    const from = hash(p.name) % 4;
    const voice = [...pool.slice(from), ...pool.slice(0, from)].find((v) => !taken.has(v)) ?? pool[from];
    taken.add(voice);
    cast[p.id] = { voice, sound, seat };
  });
  return cast;
}

/** The nearest thing among the voices built into the browser, for when the server's can't be reached. */
export function browserVoice({ sound, seat }: Casting[string]): { voice: SpeechSynthesisVoice | null; pitch: number; rate: number } {
  const english = (window.speechSynthesis?.getVoices() ?? []).filter((v) => v.lang.startsWith("en"));
  const feminine = /female|samantha|victoria|karen|moira|tessa|fiona|serena|zira|jenny|aria|susan|hazel|google us/i;
  const masculine = /\bmale|daniel|alex\b|fred|rishi|oliver|david|mark|guy|george|ryan|uk english male/i;
  const fitting = english.filter((v) => (sound === "feminine" ? feminine : masculine).test(v.name));
  const pool = fitting.length ? fitting : english;
  return {
    voice: pool[seat % Math.max(1, pool.length)] ?? null,
    pitch: (sound === "feminine" ? 1.12 : 0.82) + (seat % 3) * 0.08,
    rate: 1 + ((seat % 3) - 1) * 0.06,
  };
}
