import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { blobToBase64, postJson } from "@/lib/api";
import type { EmotionState } from "../data";
import type { Board } from "../meeting/types";
import type { ServerSession } from "../server-session";
import type { FloatingReaction, Line, Opening, ParticipantEmotion, SessionConfig, SessionMessage, UserMessage } from "../types";
import { castVoices } from "./cast";
import { Listener, type Recording } from "./listener";
import { closeMic, openMic, toWav } from "./mic";
import type { TalkMode } from "./modes";
import { Performer } from "./performer";

/**
 * waiting: your turn. hearing: you're talking. transcribing, thinking: the app is on it.
 * speaking: they're talking.
 */
export type Stage = "waiting" | "hearing" | "transcribing" | "thinking" | "speaking";

/** In a pitch, who has the floor: you as you present, someone who cut in and wants an answer, or everyone with their questions. */
export type Floor = "yours" | "theirs" | "open";

/** Where a pitch was left, read from what was said. */
function floorAfter(past: SessionMessage[]): Floor {
  const said = past.filter((m): m is UserMessage => m.role === "user");
  const last = said.at(-1);
  if (last?.phase === "questions") return "open";
  return last && !last.answering && past.at(-1)?.role === "line" ? "theirs" : "yours";
}

const FINISHED = "That's my pitch. I'm happy to take your questions.";
/** People go on talking for a moment after someone cuts in. */
const TALKED_OVER = 1800;

const words = (text: string) => text.toLowerCase().match(/[a-z0-9']+/g) ?? [];

/** Whether the microphone only picked up the character's own voice from the speakers. */
function isEcho(heard: string, line: string) {
  const said = new Set(words(line));
  const got = words(heard);
  return got.length > 2 && got.filter((w) => said.has(w)).length / got.length >= 0.75;
}

export function useConversation({ server, config, opening, past, talk: firstTalk }: {
  server: ServerSession; config: SessionConfig; talk: TalkMode;
  /** Null when you carry on from `past`. */
  opening: Opening | null; past: SessionMessage[];
}) {
  const [talk, setTalk] = useState(firstTalk);
  const [stage, setStage] = useState<Stage>("waiting");
  const [messages, setMessages] = useState<SessionMessage[]>(opening?.scene ? [{ role: "scene", content: opening.scene }] : past);
  const [speaker, setSpeaker] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [done, setDone] = useState(false);
  /** They closed the scene, rather than you leaving it early. */
  const [ended, setEnded] = useState(false);
  const [emotions, setEmotions] = useState<Record<string, EmotionState>>({});
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingReaction[]>([]);
  const { pitch, meeting } = config;
  const lastSaid = past.findLast((m): m is UserMessage => m.role === "user");
  const [floor, setFloor] = useState<Floor | null>(pitch ? floorAfter(past) : null);
  const [slide, setSlide] = useState(() => { const last = past.at(-1); return (last?.role === "line" && last.line.slide) || (lastSaid?.slide ?? 1); });
  /** Seconds spent presenting, or that the meeting has run. */
  const [presented, setPresented] = useState(lastSaid?.at ?? 0);
  /** Someone has just cut in, so the microphone ignores the end of your sentence. */
  const [cutOff, setCutOff] = useState(false);
  /** What you said, when it couldn't be sent. */
  const [unsent, setUnsent] = useState("");

  const performer = useMemo(() => new Performer(castVoices(config.participants)), [config.participants]);
  const listener = useRef<Listener | null>(null);
  const meter = useRef<HTMLElement | null>(null);
  /** The lines being performed now, for when you cut in. */
  const turn = useRef<Line[]>([]);
  const gone = useRef(false);
  // The microphone and the player call back later, when these may have changed.
  const now = useRef({ talk, stage, done, ended, muted, messages, floor, slide, presented });
  now.current = { talk, stage, done, ended, muted, messages, floor, slide, presented };
  const go = useCallback((next: Stage) => { now.current.stage = next; setStage(next); }, []);

  /** Every change to the conversation goes through here, so what's sent next always has the latest. */
  const write = useCallback((change: (all: SessionMessage[]) => SessionMessage[]) => {
    now.current.messages = change(now.current.messages);
    setMessages(change);
  }, []);
  const give = useCallback((next: Floor) => { now.current.floor = next; setFloor(next); }, []);

  /** The slide you were on when they turned to another. */
  const leftAt = useRef<number | null>(null);
  const turnTo = useCallback((next: number) => { now.current.slide = next; setSlide(next); }, []);
  const show = useCallback((line: Line) => {
    write((all) => [...all, { role: "line", line }]);
    if (line.slide && line.slide <= (pitch?.deck?.slides.length ?? 0) && line.slide !== now.current.slide) {
      leftAt.current ??= now.current.slide;
      turnTo(line.slide);
    }
  }, [pitch, turnTo, write]);

  // ── Their turn ──
  /** What follows once these lines are over, however they end. */
  const after = useRef<(() => void) | null>(null);
  const present = useCallback(async (lines: Line[], last: boolean, then?: () => void) => {
    turn.current = lines;
    after.current = then ?? null;
    if (now.current.talk === "text") {
      lines.forEach(show);
    } else {
      go("speaking");
      const finished = await performer.perform(lines, (line) => { setSpeaker(line.speakerId); show(line); });
      if (!finished || gone.current) return;
    }
    turn.current = [];
    setSpeaker(null);
    if (last) setDone(true);
    after.current?.();
    after.current = null;
    go("waiting");
  }, [go, performer, show]);

  /** Stops them mid-turn. Returns how many lines you'd heard, or undefined when nobody was talking. */
  const cutIn = useCallback(() => {
    const lines = turn.current;
    if (!lines.length) return undefined;
    const heard = Math.max(1, performer.started);
    if (!performer.started) show(lines[0]);
    performer.stop();
    turn.current = [];
    setSpeaker(null);
    after.current?.();
    after.current = null;
    return heard;
  }, [performer, show]);

  const react = useCallback((reactions: ParticipantEmotion[]) => {
    setEmotions(Object.fromEntries(reactions.map((r) => [r.id, r.emotion as EmotionState])));
    const stamp = Date.now();
    setFloating(reactions.filter((r) => r.emotion !== "neutral").map((r) => ({ id: `${r.id}-${stamp}`, emotion: r.emotion, participantId: r.id })));
    setPulsingId(reactions.find((r) => ["impressed", "hostile", "engaged", "nodding"].includes(r.emotion))?.id ?? null);
    setTimeout(() => { setFloating((all) => all.filter((f) => !f.id.endsWith(String(stamp)))); setPulsingId(null); }, 2000);
  }, []);

  // ── Your turn ──
  /** Said while presenting, and not yet given to the server. */
  const held = useRef<UserMessage[]>([]);
  /** Stretches of a presentation are written down and passed on one after another, while you go on. */
  const queue = useRef(Promise.resolve());

  /** Gives the server one message, with whatever it hasn't had yet. */
  const post = useCallback(async (message: UserMessage, heardLines?: number, quiet = false) => {
    const earlier = held.current.filter((m) => m !== message);
    const response = await server.post("respond", now.current.messages.filter((m) => m !== message && !earlier.includes(m as UserMessage)), {
      userMessage: message.content, participants: config.participants, seconds: message.seconds, heardLines,
      ...(meeting && { elapsed: message.at, pressure: config.pressure }),
      ...(message.phase && {
        pitch: {
          phase: message.phase, slide: message.slide, answering: message.answering, elapsed: message.at,
          minutes: pitch?.minutes, pressure: config.pressure,
          earlier: earlier.map(({ content, seconds, slide: on }) => ({ content, seconds, slide: on })),
        },
      }),
    }, quiet);
    held.current = held.current.filter((m) => m !== message && !earlier.includes(m));
    return (await response.json()) as { lines: Line[]; reactions: ParticipantEmotion[]; isComplete: boolean; phase?: "pitch" | "questions"; carryOn?: boolean; board?: Board };
  }, [config.participants, config.pressure, meeting, pitch, server]);

  const messageOf = useCallback((content: string, seconds?: number): UserMessage => {
    const { floor: whose, slide: on, presented: at } = now.current;
    return {
      role: "user", content, seconds, ...(meeting && { at }),
      ...(whose && { phase: whose === "open" ? "questions" : "pitch", at, ...(whose === "theirs" && { answering: true }), ...(pitch?.deck && { slide: on }) }),
    };
  }, [meeting, pitch]);

  const say = useCallback(async (text: string, seconds?: number) => {
    const content = text.trim();
    if (!content || now.current.done || now.current.stage === "thinking") return;
    const heardLines = cutIn();
    go("thinking");
    const message = messageOf(content, seconds);
    write((all) => [...all, message]);
    try {
      if (pitch) await queue.current;
      const data = await post(message, heardLines);
      if (gone.current || now.current.done) return;
      if (data.isComplete) setEnded(true);
      if (data.board) write((all) => all.map((m) => (m === message ? { ...message, board: data.board } : m)));
      react(data.reactions);
      if (data.phase === "questions") { give("open"); leftAt.current = null; }
      else if (data.phase === "pitch" && data.lines.length && !data.carryOn) give("theirs");
      void present(data.lines, data.isComplete, data.carryOn ? () => {
        give("yours");
        if (leftAt.current) turnTo(leftAt.current);
        leftAt.current = null;
      } : undefined);
    } catch {
      // The reason is already in a toast. Give the words back instead of losing them.
      if (gone.current) return;
      write((all) => all.filter((m) => m !== message));
      setUnsent(content);
      go("waiting");
    }
  }, [cutIn, give, go, messageOf, pitch, post, present, react, turnTo, write]);

  // ── Presenting ──
  /** From when someone decides to cut in until they do. */
  const cuttingIn = useRef(false);
  /** Someone cuts in. They start once their first words are ready, whatever you're in the middle of. */
  const interrupt = useCallback(async (lines: Line[], opensFloor: boolean) => {
    cuttingIn.current = true;
    let first = true;
    const begin = () => {
      if (!first) return;
      first = false;
      cuttingIn.current = false;
      const said = now.current.stage === "hearing" ? listener.current?.release() : undefined;
      if (now.current.talk === "tap") hangUp();
      if (said && said.seconds > 0.6) remark(() => transcribe(said));
      give(opensFloor ? "open" : "theirs");
      turn.current = lines;
      setCutOff(true);
      setTimeout(() => setCutOff(false), TALKED_OVER);
    };
    if (now.current.talk === "text") {
      begin();
      lines.forEach(show);
    } else {
      const finished = await performer.perform(lines, (line) => { begin(); go("speaking"); setSpeaker(line.speakerId); show(line); });
      if (!finished || gone.current) return;
    }
    turn.current = [];
    setSpeaker(null);
    go("waiting");
  }, [give, go, performer, show]);

  /** Passes on a stretch of the presentation without stopping you. */
  const remark = useCallback((hear: () => Promise<{ text: string; seconds?: number } | null>) => {
    const draft = messageOf("");
    queue.current = queue.current.then(async () => {
      const heard = await hear().catch(() => null);
      if (gone.current || now.current.done || !heard || !words(heard.text).length) return;
      const message: UserMessage = { ...draft, phase: "pitch", answering: undefined, content: heard.text.trim(), seconds: heard.seconds };
      // The end of a sentence someone cut off belongs before what they said.
      write((all) => {
        let at = all.length;
        while (now.current.floor !== "yours" && at > 0 && all[at - 1].role === "line") at--;
        return [...all.slice(0, at), message, ...all.slice(at)];
      });
      held.current.push(message);
      if (now.current.floor !== "yours" || cuttingIn.current) return;
      try {
        const data = await post(message, undefined, true);
        if (gone.current || now.current.done || now.current.floor !== "yours") return;
        react(data.reactions);
        if (data.lines.length) void interrupt(data.lines, data.phase === "questions");
      } catch { /* It goes along with the next stretch. */ }
    });
  }, [interrupt, messageOf, post, react, write]);

  const transcribe = useCallback(async (recording: Recording) => {
    const audio = await blobToBase64(toWav(recording.chunks, recording.rate));
    const ask = () => postJson("/api/arena/transcribe", { audio }, { quiet: true });
    // Nobody can repeat a stretch of a presentation, so it gets a second try.
    const response = await ask().catch(async () => { await new Promise((r) => setTimeout(r, 3000)); return ask(); })
      .catch((error: unknown) => { toast({ variant: "destructive", title: "A sentence was missed", description: "The room didn't catch the last thing you said. Carry on, or say it again." }); throw error; });
    return { text: ((await response.json()) as { text: string }).text, seconds: recording.seconds };
  }, []);

  /** Ends the presentation and invites questions. */
  const openFloor = useCallback(async () => {
    if (now.current.floor !== "yours" || now.current.stage === "thinking") return;
    cutIn();
    performer.stop();
    cuttingIn.current = false;
    const said = now.current.stage === "hearing" ? listener.current?.release() : undefined;
    if (now.current.talk === "tap") hangUp();
    if (said && said.seconds > 0.6) remark(() => transcribe(said));
    go("thinking");
    await queue.current;
    // Someone may have cut in at the last moment. They go first.
    if (gone.current || (now.current.floor as Floor) !== "yours") return;
    give("open");
    go("waiting");
    await say(FINISHED);
  }, [cutIn, give, go, performer, remark, say, transcribe]);

  /** Turns the slide. What you've said so far belongs to the one before. */
  const goToSlide = useCallback((next: number) => {
    const count = pitch?.deck?.slides.length ?? 1;
    const to = Math.max(1, Math.min(count, next));
    if (to === now.current.slide) return;
    leftAt.current = null;
    if (now.current.floor === "yours" && now.current.stage === "hearing" && listener.current) listener.current.wrapUp = true;
    turnTo(to);
  }, [pitch, turnTo]);

  /** Lets them carry on after a noise, or their own echo, stopped them. */
  const carryOn = useCallback(() => {
    if (performer.paused) { performer.resume(); go("speaking"); }
    else go(turn.current.length ? "speaking" : "waiting");
  }, [go, performer]);

  const sendRecording = useCallback(async (recording: Recording) => {
    go("transcribing");
    try {
      const audio = await blobToBase64(toWav(recording.chunks, recording.rate));
      const { text } = (await (await postJson("/api/arena/transcribe", { audio })).json()) as { text: string };
      if (gone.current) return;
      const over = performer.current;
      if (!words(text).length || (over && isEcho(text, over.text))) { carryOn(); return; }
      await say(text, recording.seconds);
    } catch {
      if (!gone.current) carryOn();
    }
  }, [carryOn, go, performer, say]);

  // ── Microphone ──
  const listen = useCallback(async () => {
    const mic = await openMic();
    if (gone.current) { closeMic(); throw new Error("The scene was closed."); }
    const ear = new Listener(mic.rate, {
      level: (level) => meter.current?.style.setProperty("--level", level.toFixed(2)),
      start: () => { performer.pause(); go("hearing"); },
      end: (recording) => {
        if (now.current.floor === "yours") {
          cutIn();
          remark(() => transcribe(recording));
          // A tapped microphone stays on until you tap again.
          if (now.current.talk === "live") go("waiting");
        } else void sendRecording(recording);
      },
      nothing: carryOn,
    });
    mic.onChunk = (samples) => ear.hear(samples);
    listener.current = ear;
    setMicOn(true);
    return ear;
  }, [carryOn, cutIn, go, performer, remark, sendRecording, transcribe]);

  const hangUp = useCallback(() => {
    closeMic();
    listener.current = null;
    setMicOn(false);
    meter.current?.style.setProperty("--level", "0");
  }, []);

  const noMic = useCallback((fallback?: TalkMode) => {
    toast({
      variant: "destructive",
      title: "No microphone",
      description: fallback ? "You can type, and they'll still answer out loud. To talk, allow the microphone in your browser." : "Allow the microphone in your browser, or type your reply.",
    });
    if (fallback) setTalk(fallback);
  }, []);

  // In a live conversation the microphone stays open. In the others it opens when you tap.
  useEffect(() => {
    if (talk !== "live" || done) return;
    let left = false;
    listen().catch(() => { if (!left && !gone.current) noMic("listen"); });
    return () => { left = true; hangUp(); };
  }, [talk, done, listen, hangUp, noMic]);

  // It listens on your turn, and while they talk so you can cut in.
  useEffect(() => {
    const ear = listener.current;
    if (!ear) return;
    ear.presenting = floor === "yours";
    if (talk !== "live") return;
    const active = !muted && !cutOff && (stage === "waiting" || stage === "speaking" || stage === "hearing");
    if (active && !ear.active) ear.reset();
    ear.active = active;
    ear.overVoices = stage === "speaking";
  }, [talk, stage, muted, micOn, floor, cutOff]);

  // The clock runs while you present. For typed words it adds the time they'd take to say.
  // A meeting's clock only waits for the app.
  const counting = meeting ? !done && stage !== "thinking" && stage !== "transcribing" : floor === "yours" && !done && (talk === "tap" ? stage === "hearing" : talk === "live" && !muted && micOn && (stage === "waiting" || stage === "hearing"));
  useEffect(() => {
    if (!counting) return undefined;
    const t = setInterval(() => setPresented((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [counting]);

  /** Live: mutes and unmutes. Otherwise: starts talking, then sends. */
  const tapMic = useCallback(async () => {
    if (now.current.talk === "live") {
      const next = !now.current.muted;
      setMuted(next);
      if (next && now.current.stage === "hearing") {
        const said = listener.current?.release();
        if (now.current.floor === "yours" && said && said.seconds > 0.6) remark(() => transcribe(said));
        carryOn();
      }
      return;
    }
    if (now.current.stage === "hearing") {
      const recording = listener.current?.release();
      hangUp();
      if (!recording || recording.seconds <= 0.4) carryOn();
      else if (now.current.floor === "yours") { cutIn(); remark(() => transcribe(recording)); go("waiting"); }
      else void sendRecording(recording);
      return;
    }
    try {
      const ear = await listen();
      performer.pause();
      ear.presenting = now.current.floor === "yours";
      ear.hold();
      go("hearing");
    } catch { noMic(); }
  }, [carryOn, cutIn, go, hangUp, listen, noMic, performer, remark, sendRecording, transcribe]);

  const changeTalk = useCallback((next: TalkMode) => {
    if (next === now.current.talk) return;
    if (now.current.stage === "hearing") {
      const said = listener.current?.release();
      if (now.current.floor === "yours" && said && said.seconds > 0.6) remark(() => transcribe(said));
      hangUp();
      carryOn();
    }
    now.current.talk = next;
    setTalk(next);
    setMuted(false);
    if (next === "text" && turn.current.length) {
      // Show the rest at once instead of saying it.
      const rest = turn.current.slice(performer.started);
      performer.stop();
      turn.current = [];
      rest.forEach(show);
      setSpeaker(null);
      if (now.current.ended) setDone(true);
      after.current?.();
      after.current = null;
      go("waiting");
    }
  }, [carryOn, go, hangUp, performer, remark, show, transcribe]);

  /** Skips to the end of what they're saying. */
  const skip = useCallback(() => {
    const rest = turn.current.slice(performer.started);
    performer.stop();
    turn.current = [];
    rest.forEach(show);
    setSpeaker(null);
    if (now.current.ended) setDone(true);
    after.current?.();
    after.current = null;
    go("waiting");
  }, [go, performer, show]);

  const clearUnsent = useCallback(() => setUnsent(""), []);

  // ── The opening ──
  useEffect(() => {
    gone.current = false;
    if (opening) void present(opening.lines, false);
    return () => {
      gone.current = true;
      performer.stop();
      closeMic();
    };
  }, [opening, performer, present]);

  return {
    talk, changeTalk, stage, messages, speaker, muted, micOn, done, ended, emotions, pulsingId, floating,
    unsent, clearUnsent, meter, tapMic, skip,
    /** Sends what you typed. */
    say: (text: string) => {
      if (now.current.floor !== "yours") { void say(text); return; }
      const typed = text.trim();
      if (!typed) return;
      cutIn();
      // Typing counts as the time it would take to say. The room is told the time with this included.
      if (now.current.talk === "text" || now.current.talk === "listen") {
        now.current.presented += Math.round(words(typed).length / 2.5);
        setPresented(now.current.presented);
      }
      remark(async () => ({ text: typed }));
      go("waiting");
    },
    floor, slide, goToSlide, presented, openFloor,
    /** Ends the scene early, to be scored on what has been said. */
    finish: () => { performer.stop(); turn.current = []; setSpeaker(null); hangUp(); setDone(true); go("waiting"); },
  };
}
