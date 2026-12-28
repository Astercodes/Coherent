export type Recording = {
  chunks: Float32Array[]; rate: number; seconds: number;
  /** How many of those seconds had a voice in them. */
  voiced: number;
};

/** Kept from before speech is noticed, so first words aren't clipped. */
const LEAD = 0.5;
/** For people who let a pause end their turn: long enough to think in the middle of a sentence. */
const PAUSE = 2.5;
/** You can talk for as long as you like. It is written down in parts of about this long, split at a breath. */
const PART = 45;
/** Someone who never takes a breath is split here. A longer recording is too big to send. */
const LONGEST = 80;
/** Silence after this much of it isn't kept. */
const HUSH = 4;
/** While you present to people who may cut in, what you say is passed on in stretches of about this long. */
const STRETCH = 14;
/** Less sound than this in all is a cough or a door. */
export const SHORTEST = 0.3;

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
  /** True when only you say when you've finished. No pause ends your turn. */
  patient = false;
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
  /** You started while someone was talking, so it may only be their voice coming back. */
  private doubtful = false;
  /** Part of this turn has been handed over already. */
  private under = false;

  constructor(private rate: number, private on: {
    level: (level: number) => void;
    start: () => void;
    end: (recording: Recording) => void;
    /** You're still talking, and this much can be written down already. */
    part: (recording: Recording) => void;
    /** A short sound stopped whoever was talking. Asks whether it was you, while you may still go on. */
    doubt: (recording: Recording) => void;
    /** What sounded like speech was only a noise. */
    nothing: () => void;
  }) {}

  /** Whether it is in the middle of recording you. */
  get recording() { return this.held || this.talking; }
  /** Seconds since you last made a sound. */
  get silence() { return this.quiet; }
  /** Seconds of your voice so far. */
  get voiced() { return this.total; }

  hold() {
    this.reset();
    this.held = true;
  }

  /** Ends the recording and hands over what there is of it. */
  release(): Recording {
    const recording = this.take();
    this.reset();
    return recording;
  }

  reset() {
    this.take();
    this.talking = this.held = this.wrapUp = this.doubtful = this.under = false;
    this.loud = this.quiet = 0;
  }

  /** Hands over what has been recorded and goes on from there. */
  private take(): Recording {
    const recording = { chunks: this.chunks, rate: this.rate, seconds: this.held ? this.length : Math.max(0, this.length - Math.min(this.quiet, HUSH)), voiced: this.total };
    this.chunks = [];
    this.length = this.total = 0;
    return recording;
  }

  hear(samples: Float32Array) {
    const level = loudness(samples);
    const seconds = samples.length / this.rate;
    this.on.level(this.active || this.held ? Math.min(1, level * 5) : 0);
    if (!this.active && !this.held) return;

    this.chunks.push(samples);
    const threshold = Math.max(0.012, this.floor * 3.2) * (this.overVoices ? 2 : 1);

    if (!this.recording) {
      if (!this.overVoices) this.floor += (level - this.floor) * (level < threshold ? 0.06 : 0.008);
      this.loud = level > threshold ? this.loud + seconds : Math.max(0, this.loud - seconds * 0.7);
      const keep = Math.ceil((LEAD + this.loud) / seconds);
      if (this.chunks.length > keep) this.chunks.splice(0, this.chunks.length - keep);
      if (this.loud < (this.overVoices ? 0.3 : 0.12)) return;
      this.talking = true;
      this.doubtful = this.overVoices;
      this.total = this.length = this.loud;
      this.quiet = 0;
      this.on.start();
      return;
    }

    if (level > threshold * 0.55) { this.quiet = 0; this.total += seconds; } else this.quiet += seconds;
    // A long think is cut out of the recording, except for the moment before you speak again.
    if (this.quiet > HUSH) this.chunks.splice(-1 - Math.ceil(LEAD / seconds), 1);
    else this.length += seconds;

    if (this.finished()) {
      const { held, under } = this;
      const recording = this.release();
      if (held) this.hold();
      if (held || under || recording.voiced >= SHORTEST) this.on.end(recording);
      else this.on.nothing();
    } else if ((this.length > PART && this.quiet >= 0.5) || this.length > LONGEST) {
      this.under = true;
      this.on.part(this.take());
    } else if (this.talking && this.patient && this.quiet >= 1.2 && !this.under) {
      if (this.total < SHORTEST) {
        this.reset();
        this.on.nothing();
      } else if (this.doubtful) {
        this.doubtful = false;
        if (this.total < 1.5) this.on.doubt({ chunks: [...this.chunks], rate: this.rate, seconds: this.length, voiced: this.total });
      }
    }
  }

  /** Whether what you've said should be passed on now. */
  private finished() {
    // You've turned the slide, so this belongs to the one before.
    if (this.presenting && this.wrapUp) return this.quiet >= 0.4;
    if (this.held || this.patient) return false;
    if (!this.presenting) return this.quiet >= PAUSE;
    return this.quiet >= (this.length > STRETCH ? 0.8 : PAUSE) || this.length > LONGEST;
  }
}
