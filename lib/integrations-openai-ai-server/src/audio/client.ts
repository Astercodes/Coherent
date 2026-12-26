import { toFile } from "openai";
import { directOpenAi, gatewayAudio } from "../client";

export type AudioFormat = "wav" | "mp3" | "webm" | "mp4" | "ogg" | "flac";
export type Voice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";

const MEDIA_TYPES: Record<AudioFormat, string> = {
  wav: "audio/wav", mp3: "audio/mpeg", webm: "audio/webm", mp4: "audio/mp4", ogg: "audio/ogg", flac: "audio/flac",
};

/** Detect the audio container from its magic bytes. Returns null when unrecognised. */
export function detectAudioFormat(buffer: Buffer): AudioFormat | null {
  if (buffer.length < 12) return null;
  const ascii = (start: number, end: number) => buffer.toString("latin1", start, end);
  if (ascii(0, 4) === "RIFF") return "wav";
  if (ascii(0, 4) === "OggS") return "ogg";
  if (ascii(0, 4) === "fLaC") return "flac";
  if (ascii(4, 8) === "ftyp") return "mp4";
  if (buffer.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  if (ascii(0, 3) === "ID3") return "mp3";
  if (buffer[0] === 0xff && (buffer[1]! & 0xe0) === 0xe0) return "mp3";
  return null;
}

function formatOf(audio: Buffer): AudioFormat {
  const format = detectAudioFormat(audio);
  if (!format) throw new Error("Unrecognised audio format. Use MP3, WAV, M4A, OGG, FLAC or WebM.");
  return format;
}

type GatewayTranscript = { text: string; segments?: { text: string; startSecond: number; endSecond: number }[] };

/** Equals for turning speech into text. Only whisper-1 also gives timings. */
const TRANSCRIBERS = ["openai/gpt-4o-mini-transcribe", "openai/gpt-transcribe", "openai/whisper-1"];

const transcribeOnGateway = (models: string[], audio: Buffer) =>
  gatewayAudio<GatewayTranscript>("transcription", models, {
    audio: audio.toString("base64"),
    mediaType: MEDIA_TYPES[formatOf(audio)],
  }, 240_000);

export async function speechToText(audio: Buffer): Promise<string> {
  const direct = directOpenAi();
  if (!direct) return (await transcribeOnGateway(TRANSCRIBERS, audio)).text;
  // The API picks its decoder from the file name, and accepts all of these as they are.
  const file = await toFile(audio, `audio.${formatOf(audio)}`);
  return (await direct.audio.transcriptions.create({ file, model: "gpt-4o-mini-transcribe" })).text;
}

export async function transcribeWithTimestamps(
  audio: Buffer,
): Promise<{ text: string; segments: { text: string; start: number; end: number }[] }> {
  // whisper-1 is the transcription model that returns segment timings.
  const direct = directOpenAi();
  if (!direct) {
    const { text, segments = [] } = await transcribeOnGateway(["openai/whisper-1"], audio);
    return { text, segments: segments.map((s) => ({ text: s.text.trim(), start: s.startSecond, end: s.endSecond })) };
  }
  const response = await direct.audio.transcriptions.create({
    file: await toFile(audio, `audio.${formatOf(audio)}`),
    model: "whisper-1",
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });
  return {
    text: response.text,
    segments: (response.segments ?? []).map((s) => ({ text: s.text.trim(), start: s.start, end: s.end })),
  };
}

/** Speaks a text with one of OpenAI's voices. */
export async function textToSpeech(text: string, voice: Voice = "alloy", format: "wav" | "pcm" = "wav"): Promise<Buffer> {
  const direct = directOpenAi();
  if (direct) {
    const response = await direct.audio.speech.create({ model: "gpt-4o-mini-tts", voice, input: text, response_format: format });
    return Buffer.from(await response.arrayBuffer());
  }
  const { audio } = await gatewayAudio<{ audio: string }>("speech", ["openai/tts-1"], { text, voice, outputFormat: format }, 60_000);
  return Buffer.from(audio, "base64");
}

/** Yields base64 PCM16 chunks at 24 kHz: as they are generated with a direct key, or all at once through the gateway. */
export async function* textToSpeechStream(text: string, voice: Voice = "alloy"): AsyncGenerator<string> {
  yield (await textToSpeech(text, voice, "pcm")).toString("base64");
}
