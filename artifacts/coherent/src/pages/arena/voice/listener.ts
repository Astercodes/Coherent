export type Recording = { chunks: Float32Array[]; rate: number; seconds: number };

/** Kept from before speech is noticed, so first words aren't clipped. */
const LEAD = 0.5;
/** A pause this long means you've finished. Shorter ones are you thinking. */
const PAUSE = 1.2;
const LONGEST = 80;
/** While you present, a pause is only a breath. What you say is passed on in stretches of about this long. */
const STRETCH = 14;
/** Less sound than this in all is a cough or a door. */
const SHORTEST = 0.3;

const loudness = (samples: Float32Array) => {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
};

/** Works out from the sound alone when someone starts and stops talking. */
export class Listener {
  /** False while the app is busy with what you just said. */
  active = false;
  /** True while a character talks. It then takes a firmer voice to be heard over them. */
  overVoices = false;
  /** True while you present to a room that listens. */
  presenting = false;
  /** Passes on what you've said at the next breath, such as when the slide changes. */
  wrapUp = false;

  private floor = 0.004;
  private chunks: Float32Array[] = [];
  private talking = false;
  /** Starts and stops on a tap instead of by ear. */
  private held = false;
  private loud = 0;
  private quiet = 0;
  private total = 0;
  private length = 0;

  constructor(private rate: number, private on: {
    level: (level: number) => void;
    start: () => void;
    end: (recording: Recording) => void;
    /** What sounded like speech was only a noise. */
    nothing: () => void;
  }) {}

  hold() {
    this.reset();
    this.held = true;
    this.talking = true;
  }

  release(): Recording {
    const recording = { chunks: this.chunks, rate: this.rate, seconds: this.length };
    this.reset();
    return recording;
  }

  reset() {
    this.chunks = [];
    this.talking = this.held = this.wrapUp = false;
    this.loud = this.quiet = this.total = this.length = 0;
  }

  hear(samples: Float32Array) {
    const level = loudness(samples);
    const seconds = samples.length / this.rate;
    this.on.level(this.active || this.held ? Math.min(1, level * 5) : 0);
    if (!this.active && !this.held) return;

    this.chunks.push(samples);
    const threshold = Math.max(0.012, this.floor * 3.2) * (this.overVoices ? 2 : 1);

    if (this.held) {
      this.length += seconds;
      this.quiet = level > threshold * 0.55 ? 0 : this.quiet + seconds;
      if (this.presenting && ((this.quiet >= 0.5 && (this.wrapUp || this.length > STRETCH)) || this.length > LONGEST)) {
        const recording = this.release();
        this.hold();
        if (recording.seconds > 1) this.on.end(recording);
      }
      return;
    }

    if (!this.talking) {
      if (!this.overVoices) this.floor += (level - this.floor) * (level < threshold ? 0.06 : 0.008);
      this.loud = level > threshold ? this.loud + seconds : Math.max(0, this.loud - seconds * 0.7);
      const keep = Math.ceil((LEAD + this.loud) / seconds);
      if (this.chunks.length > keep) this.chunks.splice(0, this.chunks.length - keep);
      if (this.loud < (this.overVoices ? 0.3 : 0.12)) return;
      this.talking = true;
      this.total = this.length = this.loud;
      this.quiet = 0;
      this.on.start();
      return;
    }

    this.length += seconds;
    if (level > threshold * 0.55) { this.quiet = 0; this.total += seconds; } else this.quiet += seconds;
    const pause = !this.presenting ? PAUSE : this.wrapUp ? 0.4 : this.length > STRETCH ? 0.6 : 2.2;
    if (this.quiet < pause && this.length < LONGEST) return;

    const enough = this.total >= SHORTEST;
    const recording = { chunks: this.chunks, rate: this.rate, seconds: Math.max(0.1, this.length - this.quiet) };
    this.reset();
    if (enough) this.on.end(recording);
    else this.on.nothing();
  }
}
