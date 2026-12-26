import { audioContext } from "./context";

/** Hands the microphone's samples to the page in chunks of about 40 ms. */
const WORKLET = `registerProcessor("arena-mic", class extends AudioWorkletProcessor {
  constructor() { super(); this.chunk = new Float32Array(2048); this.at = 0; }
  process([input]) {
    const samples = input[0];
    if (samples) for (const s of samples) {
      this.chunk[this.at++] = s;
      if (this.at === this.chunk.length) { this.port.postMessage(this.chunk); this.at = 0; }
    }
    return true;
  }
});`;

export type Mic = { rate: number; onChunk: ((samples: Float32Array) => void) | null };

let opened: Promise<Mic> | null = null;
let release: (() => void) | null = null;
/** Counts openings, so one that is closed before the person answers the prompt doesn't stay on. */
let turn = 0;

async function open(): Promise<Mic> {
  const mine = ++turn;
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "play-and-record";
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const stopTracks = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const ctx = audioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
    if (mine !== turn) throw new Error("The microphone was closed.");
    const mic: Mic = { rate: ctx.sampleRate, onChunk: null };
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, "arena-mic");
    node.port.onmessage = (e: MessageEvent<Float32Array>) => mic.onChunk?.(e.data);
    // It only runs while connected to the output, so it goes there in silence.
    const silent = ctx.createGain();
    silent.gain.value = 0;
    source.connect(node).connect(silent).connect(ctx.destination);
    release = () => { source.disconnect(); node.disconnect(); silent.disconnect(); stopTracks(); };
    return mic;
  } catch (error) {
    stopTracks();
    throw error;
  }
}

/** Opens the microphone, or returns the one already open. Rejects when the person says no. */
export function openMic(): Promise<Mic> {
  if (!opened) {
    const opening = open();
    opened = opening;
    opening.catch(() => { if (opened === opening) opened = null; });
  }
  return opened;
}

export function closeMic() {
  turn++;
  release?.();
  release = null;
  opened = null;
}

const RATE = 16_000;

/** A 16 kHz mono WAV file: small enough to send, and every browser can make one. */
export function toWav(chunks: Float32Array[], rate: number): Blob {
  const length = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(length);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }

  const step = rate / RATE;
  const size = Math.floor(length / step);
  const view = new DataView(new ArrayBuffer(44 + size * 2));
  const word = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  word(0, "RIFF"); view.setUint32(4, 36 + size * 2, true); word(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, "data"); view.setUint32(40, size * 2, true);
  for (let i = 0; i < size; i++) {
    // The average over each step, so high notes don't fold into noise.
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.min(length, Math.floor((i + 1) * step)));
    let sum = 0;
    for (let j = from; j < to; j++) sum += all[j];
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 0x7fff, true);
  }
  return new Blob([view], { type: "audio/wav" });
}
