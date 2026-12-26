import { gatewayAudio, hasGateway } from "../client";
import { textToSpeech, type Voice } from "./client";

/** How a line can be said. Voices that lack a style say it plainly. */
export const SPEECH_STYLES = [
  "neutral", "angry", "confused", "determined", "disgusted", "embarrassed", "excited", "fearful", "happy", "hopeful",
  "regretful", "relieved", "sad", "surprised", "softvoice", "whispering", "shouting",
] as const;
export type SpeechStyle = (typeof SPEECH_STYLES)[number];

const EVERY: readonly SpeechStyle[] = SPEECH_STYLES;
const PLAIN: readonly SpeechStyle[] = [];

/** The cast: Microsoft's voices, with the OpenAI voice that stands in for each. */
const CAST: Record<string, { standIn: Voice; styles: readonly SpeechStyle[] }> = {
  "en-US-Harper": { standIn: "nova", styles: EVERY.filter((s) => !["disgusted", "fearful", "surprised"].includes(s)) },
  "en-US-Olivia": { standIn: "shimmer", styles: EVERY },
  "en-AU-Isla": { standIn: "shimmer", styles: EVERY },
  "en-GB-Emily": { standIn: "fable", styles: ["angry", "confused", "disgusted", "embarrassed", "excited", "fearful", "happy", "sad", "surprised"] },
  "en-US-Iris": { standIn: "alloy", styles: PLAIN },
  "en-IN-Priya": { standIn: "nova", styles: PLAIN },
  "en-US-Ethan": { standIn: "echo", styles: EVERY },
  "en-GB-Harry": { standIn: "fable", styles: ["angry", "disgusted", "fearful", "sad", "surprised"] },
  "en-US-Grant": { standIn: "onyx", styles: PLAIN },
  "en-US-Jasper": { standIn: "echo", styles: PLAIN },
  "en-US-Sage": { standIn: "onyx", styles: PLAIN },
  "en-IN-Dhruv": { standIn: "alloy", styles: PLAIN },
};

/** They share the same voices, so a character sounds the same whichever one answers. */
const VOICE_MODELS = ["microsoft/mai-voice-2.1-flash", "microsoft/mai-voice-2.1", "microsoft/mai-voice-2-flash"];

/** Speaks one character's line. Falls back to OpenAI's voices when the first choice isn't available. */
export async function characterSpeech(text: string, voice: string, style?: string): Promise<{ audio: Buffer; mimeType: string }> {
  const name = voice in CAST ? voice : "en-US-Harper";
  const { standIn, styles } = CAST[name]!;
  if (hasGateway()) {
    try {
      const azure = styles.includes(style as SpeechStyle) && style !== "neutral" ? { style } : undefined;
      const { audio } = await gatewayAudio<{ audio: string }>("speech", VOICE_MODELS, {
        text, voice: name, outputFormat: "mp3", ...(azure && { providerOptions: { azure } }),
      }, 12_000);
      if (audio) return { audio: Buffer.from(audio, "base64"), mimeType: "audio/mpeg" };
    } catch (error) {
      console.warn("Character voice unavailable, using a stand-in:", error instanceof Error ? error.message : error);
    }
  }
  return { audio: await textToSpeech(text, standIn), mimeType: "audio/wav" };
}
