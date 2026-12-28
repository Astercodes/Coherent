import { apiFetch } from "@/lib/api";
import type { Line } from "../types";
import { browserVoice, type Casting } from "./cast";
import { audioContext } from "./context";

const PATIENCE = 15_000;

/** Speaks the characters' lines in order, each in their own voice. */
export class Performer {
  /** How many lines of this turn have started. */
  started = 0;
  current: Line | null = null;
  paused = false;

  private run = 0;
  private stopFetching = new AbortController();
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private offset = 0;
  private startedAt = 0;
  private finish: (() => void) | null = null;
  private performing = false;
  /** Lets a line that was about to begin go ahead. */
  private wake: (() => void) | null = null;
  /** After two failures in a row, the browser's voices take over until this time. */
  private browserUntil = 0;
  private failures = 0;

  constructor(private cast: Casting) {}

  /** Resolves to true once every line has been said, or false when it was stopped. `onLine` runs as each begins. */
  async perform(lines: Line[], onLine: (line: Line) => void): Promise<boolean> {
    this.stop();
    const run = this.run;
    this.started = 0;
    this.performing = true;
    const signal = this.stopFetching.signal;
    // All are asked for now, so the next is ready when the last one ends.
    const recordings = lines.map((line) => this.record(line, signal));
    for (const [i, line] of lines.entries()) {
      const buffer = await recordings[i];
      // Nobody begins while you're talking.
      if (this.paused && run === this.run) await new Promise<void>((resolve) => { this.wake = resolve; });
      if (run !== this.run) return false;
      this.current = line;
      this.started = i + 1;
      onLine(line);
      await (buffer ? this.play(buffer) : this.sayInBrowser(line));
      if (run !== this.run) return false;
    }
    this.current = null;
    this.performing = false;
    return true;
  }

  stop() {
    this.run++;
    this.stopFetching.abort();
    this.stopFetching = new AbortController();
    this.silence();
    window.speechSynthesis?.cancel();
    this.paused = this.performing = false;
    this.current = null;
    this.buffer = null;
    this.wake?.();
    this.wake = null;
    this.finish?.();
    this.finish = null;
  }

  pause() {
    if (this.paused || !this.performing) return;
    this.paused = true;
    if (this.buffer) {
      this.offset += audioContext().currentTime - this.startedAt;
      this.silence();
    } else window.speechSynthesis?.pause();
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.wake?.();
    this.wake = null;
    // A moment back, so the sentence picks up naturally.
    if (this.buffer) this.playFrom(Math.max(0, this.offset - 0.4));
    else window.speechSynthesis?.resume();
  }

  private async record(line: Line, signal: AbortSignal): Promise<AudioBuffer | null> {
    if (Date.now() < this.browserUntil) return null;
    const giveUp = new AbortController();
    const cancel = () => giveUp.abort();
    const timer = setTimeout(cancel, PATIENCE);
    signal.addEventListener("abort", cancel);
    try {
      const response = await apiFetch("/api/arena/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: line.text, style: line.style, voice: this.cast[line.speakerId]?.voice }),
        signal: giveUp.signal,
        quiet: true,
      });
      const { audio } = (await response.json()) as { audio: string };
      const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
      const buffer = await audioContext().decodeAudioData(bytes.buffer);
      this.failures = 0;
      return buffer;
    } catch {
      if (!signal.aborted && ++this.failures >= 2) this.browserUntil = Date.now() + 30_000;
      return null;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  }

  private play(buffer: AudioBuffer): Promise<void> {
    return new Promise((resolve) => {
      this.finish = resolve;
      this.buffer = buffer;
      this.offset = 0;
      if (!this.paused) this.playFrom(0);
    });
  }

  private playFrom(offset: number) {
    const ctx = audioContext();
    const source = ctx.createBufferSource();
    source.buffer = this.buffer;
    source.connect(ctx.destination);
    source.onended = () => { this.buffer = null; this.finish?.(); };
    this.offset = offset;
    this.startedAt = ctx.currentTime;
    this.source = source;
    source.start(0, offset);
  }

  private silence() {
    if (!this.source) return;
    this.source.onended = null;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }

  private sayInBrowser(line: Line): Promise<void> {
    return new Promise((resolve) => {
      this.buffer = null;
      let timer = 0;
      const done = () => { clearTimeout(timer); resolve(); };
      this.finish = done;
      // Some browsers have no voices, or never say that they've finished.
      const reading = 1500 + line.text.length * 65;
      const check = () => { if (this.paused || window.speechSynthesis?.speaking) timer = window.setTimeout(check, 1000); else done(); };
      timer = window.setTimeout(check, reading);
      if (!window.speechSynthesis) return;
      const words = new SpeechSynthesisUtterance(line.text);
      const cast = this.cast[line.speakerId];
      if (cast) {
        const { voice, pitch, rate } = browserVoice(cast);
        if (voice) words.voice = voice;
        words.pitch = pitch;
        words.rate = rate;
      }
      words.onend = done;
      window.speechSynthesis.speak(words);
    });
  }
}
