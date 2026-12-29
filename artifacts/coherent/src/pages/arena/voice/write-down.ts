import { blobToBase64, postJson } from "@/lib/api";
import type { Recording } from "./listener";
import { toWav } from "./mic";

/** Some of what you're saying, being written down while you go on. The text is null when that failed. */
export type Part = { recording: Recording; text: Promise<string | null> };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function writeDown({ chunks, rate }: Recording): Promise<string | null> {
  try {
    const audio = await blobToBase64(toWav(chunks, rate));
    const response = await postJson("/api/arena/transcribe", { audio }, { quiet: true });
    return ((await response.json()) as { text: string }).text.trim();
  } catch { return null; }
}

/** Everything in these parts as one text. What couldn't be written down is tried once more. */
export async function readAll(parts: Part[]) {
  const texts: string[] = [];
  for (const part of parts) {
    let text = await part.text;
    if (text === null) {
      await sleep(3000);
      part.text = writeDown(part.recording);
      text = await part.text;
    }
    if (text === null) throw new Error("Speech couldn't be written down.");
    texts.push(text);
  }
  return { text: texts.filter(Boolean).join(" "), seconds: parts.reduce((sum, p) => sum + p.recording.seconds, 0) };
}
