import { toFile } from "openai";
import { audioClient } from "../client";

export type AudioFormat = "wav" | "mp3" | "webm" | "mp4" | "ogg" | "flac";
export type Voice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";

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

async function toAudioFile(audio: Buffer) {
  const format = detectAudioFormat(audio);
  if (!format) throw new Error("Unrecognised audio format. Use MP3, WAV, M4A, OGG, FLAC or WebM.");
  // The API picks its decoder from the file name, and accepts all of these as they are.
  return toFile(audio, `audio.${format}`);
}

export async function speechToText(audio: Buffer): Promise<string> {
  const response = await audioClient().audio.transcriptions.create({
    file: await toAudioFile(audio),
    model: "gpt-4o-mini-transcribe",
  });
  return response.text;
}

export async function transcribeWithTimestamps(
  audio: Buffer,
): Promise<{ text: string; segments: { text: string; start: number; end: number }[] }> {
  // whisper-1 is the transcription model that returns segment timings.
  const response = await audioClient().audio.transcriptions.create({
    file: await toAudioFile(audio),
    model: "whisper-1",
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });
  return {
    text: response.text,
    segments: (response.segments ?? []).map((s) => ({ text: s.text.trim(), start: s.start, end: s.end })),
  };
}

const ttsMessages = (text: string) => [
  { role: "system" as const, content: "You are an assistant that performs text-to-speech." },
  { role: "user" as const, content: `Repeat the following text verbatim: ${text}` },
];

export async function textToSpeech(text: string, voice: Voice = "alloy"): Promise<Buffer> {
  const response = await audioClient().chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "wav" },
    messages: ttsMessages(text),
  });
  const data = response.choices[0]?.message.audio?.data;
  if (!data) throw new Error("The speech model returned no audio.");
  return Buffer.from(data, "base64");
}

/** Yields base64 PCM16 chunks as they are generated. */
export async function* textToSpeechStream(text: string, voice: Voice = "alloy"): AsyncGenerator<string> {
  const stream = await audioClient().chat.completions.create({
    model: "gpt-audio",
    modalities: ["text", "audio"],
    audio: { voice, format: "pcm16" },
    messages: ttsMessages(text),
    stream: true,
  });
  for await (const chunk of stream) {
    // The SDK's streaming delta type does not include audio yet.
    const delta = chunk.choices[0]?.delta as { audio?: { data?: string } } | undefined;
    if (delta?.audio?.data) yield delta.audio.data;
  }
}
