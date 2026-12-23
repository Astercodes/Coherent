import { apiFetch } from "@/lib/api";
// ─── Voice assignments ────────────────────────────────────────────────────────

export type OpenAIVoice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";

const ROLE_VOICES: Record<string, OpenAIVoice> = {
  investor:    "onyx",
  executive:   "fable",
  interviewer: "echo",
  judge:       "onyx",
  opponent:    "nova",
  colleague:   "alloy",
  customer:    "shimmer",
  friend:      "shimmer",
  journalist:  "nova",
  moderator:   "alloy",
  panelist:    "echo",
  coach:       "fable",
  student:     "shimmer",
  audience:    "alloy",
};

const VOICE_POOL: OpenAIVoice[] = ["onyx", "nova", "shimmer", "alloy", "echo", "fable"];

export function getParticipantVoice(role: string, index: number): OpenAIVoice {
  return ROLE_VOICES[role] ?? VOICE_POOL[index % VOICE_POOL.length];
}

// ─── Ambient sound config ─────────────────────────────────────────────────────

type AmbientConfig = {
  noiseGain: number;
  filterFreq: number;
  filterQ: number;
  oscFreq: number;
  oscGain: number;
  lfoFreq: number;
};

const SCENE_AMBIENT: Record<string, AmbientConfig> = {
  boardroom:        { noiseGain: 0.012, filterFreq: 250,  filterQ: 0.4,  oscFreq: 60,  oscGain: 0.018, lfoFreq: 0.08 },
  stage:            { noiseGain: 0.04,  filterFreq: 800,  filterQ: 0.2,  oscFreq: 80,  oscGain: 0.008, lfoFreq: 0.3  },
  office:           { noiseGain: 0.015, filterFreq: 350,  filterQ: 0.5,  oscFreq: 55,  oscGain: 0.015, lfoFreq: 0.12 },
  conference:       { noiseGain: 0.03,  filterFreq: 600,  filterQ: 0.3,  oscFreq: 70,  oscGain: 0.010, lfoFreq: 0.2  },
  "interview-room": { noiseGain: 0.008, filterFreq: 200,  filterQ: 0.6,  oscFreq: 45,  oscGain: 0.012, lfoFreq: 0.05 },
  casual:           { noiseGain: 0.025, filterFreq: 900,  filterQ: 0.2,  oscFreq: 100, oscGain: 0.006, lfoFreq: 0.25 },
  "press-room":     { noiseGain: 0.05,  filterFreq: 700,  filterQ: 0.2,  oscFreq: 90,  oscGain: 0.012, lfoFreq: 0.4  },
  classroom:        { noiseGain: 0.018, filterFreq: 400,  filterQ: 0.4,  oscFreq: 55,  oscGain: 0.010, lfoFreq: 0.1  },
  "event-hall":     { noiseGain: 0.06,  filterFreq: 1000, filterQ: 0.15, oscFreq: 85,  oscGain: 0.006, lfoFreq: 0.35 },
  outdoor:          { noiseGain: 0.03,  filterFreq: 1200, filterQ: 0.2,  oscFreq: 110, oscGain: 0.005, lfoFreq: 0.5  },
  custom:           { noiseGain: 0.015, filterFreq: 300,  filterQ: 0.4,  oscFreq: 60,  oscGain: 0.015, lfoFreq: 0.1  },
};

export type AmbientHandle = {
  start: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
};

export function createAmbientSound(ctx: AudioContext, scene: string): AmbientHandle {
  const cfg = SCENE_AMBIENT[scene] ?? SCENE_AMBIENT.office;

  // White noise buffer (2 seconds, looped)
  const bufferSize = ctx.sampleRate * 2;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  noiseSource.loop = true;

  // Bandpass filter
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = cfg.filterFreq;
  filter.Q.value = cfg.filterQ;

  // Master gain
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0; // start silent

  // Low-frequency oscillator for room hum
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = cfg.oscFreq;
  const oscGain = ctx.createGain();
  oscGain.gain.value = cfg.oscGain;

  // LFO for subtle variation
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = cfg.lfoFreq;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = cfg.noiseGain * 0.3;

  // Connect graph
  noiseSource.connect(filter);
  filter.connect(masterGain);
  osc.connect(oscGain);
  oscGain.connect(masterGain);
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);
  masterGain.connect(ctx.destination);

  let started = false;

  return {
    start() {
      if (!started) {
        noiseSource.start();
        osc.start();
        lfo.start();
        started = true;
      }
      masterGain.gain.setTargetAtTime(cfg.noiseGain, ctx.currentTime, 1.5);
    },
    stop() {
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    },
    setVolume(v: number) {
      masterGain.gain.setTargetAtTime(cfg.noiseGain * v, ctx.currentTime, 0.3);
    },
  };
}

// ─── TTS helper ───────────────────────────────────────────────────────────────

let currentAudio: HTMLAudioElement | null = null;

export function cancelCurrentAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
}

export async function speakText(
  text: string,
  voice: OpenAIVoice,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<void> {
  // Cancel any currently playing audio
  cancelCurrentAudio();

  const cleanText = text.replace(/^\[([^\]]+)\]\s*/, "").slice(0, 800).trim();
  if (!cleanText) return;

  try {
    const r = await apiFetch("/api/arena/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleanText, voice }),
      quiet: true,
    });
    if (!r.ok) return;

    const { audio } = await r.json() as { audio: string; mimeType: string };
    if (!audio) return;

    // Decode base64 → blob → object URL
    const bytes = Uint8Array.from(atob(audio), c => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);

    const audioEl = new Audio(url);
    currentAudio = audioEl;

    onStart?.();
    audioEl.play().catch(() => {});

    await new Promise<void>(resolve => {
      audioEl.onended = () => { URL.revokeObjectURL(url); resolve(); };
      audioEl.onerror = () => { URL.revokeObjectURL(url); resolve(); };
    });
  } catch {
    // Silently fail — TTS is enhancement, not critical
  } finally {
    currentAudio = null;
    onEnd?.();
  }
}

// ─── Audio level analyser ─────────────────────────────────────────────────────

export function createLevelAnalyser(stream: MediaStream, audioCtx: AudioContext): {
  getLevel: () => number;
  disconnect: () => void;
} {
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const data = new Uint8Array(analyser.frequencyBinCount);

  return {
    getLevel() {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      return Math.min(100, Math.round((avg / 128) * 100));
    },
    disconnect() { source.disconnect(); },
  };
}

// ─── Preferred MIME type ──────────────────────────────────────────────────────

export function getPreferredMimeType(): string {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
  return types.find(t => MediaRecorder.isTypeSupported(t)) ?? "audio/webm";
}

export function mimeToExt(mime: string): string {
  if (mime.includes("mp4")) return "mp4";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}
