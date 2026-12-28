import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { blobToBase64, postJson } from "@/lib/api";
import type { EmotionState } from "../data";
import type { Board } from "../meeting/types";
import { lookUp } from "../news/use-news";
import type { ServerSession } from "../server-session";
import type { FloatingReaction, Line, Opening, ParticipantEmotion, SessionConfig, SessionMessage, UserMessage } from "../types";
import { castVoices } from "./cast";
import { Listener, SHORTEST, type Recording } from "./listener";
import { closeMic, openMic, toWav } from "./mic";
import type { Ending, TalkMode } from "./modes";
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

/** Some of what you're saying, being written down while you go on. The text is null when that failed. */
type Part = { recording: Recording; text: Promise<string | null> };
/** What someone wants to say to you as you present, and whether it ends the presentation. */
type Question = { lines: Line[]; opensFloor: boolean };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function writeDown({ chunks, rate }: Recording): Promise<string | null> {
  try {
    const audio = await blobToBase64(toWav(chunks, rate));
    const response = await postJson("/api/arena/transcribe", { audio }, { quiet: true });
    return ((await response.json()) as { text: string }).text.trim();
  } catch { return null; }
}

/** Everything in these parts as one text. What couldn't be written down is tried once more. */
async function readAll(parts: Part[]) {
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

const words = (text: string) => text.toLowerCase().match(/[a-z0-9']+/g) ?? [];

/** Whether the microphone only picked up the character's own voice from the speakers. */
function isEcho(heard: string, line: string) {
  const said = new Set(words(line));
  const got = words(heard);
  return got.length > 2 && got.filter((w) => said.has(w)).length / got.length >= 0.75;
}

export function useConversation({ server, config, opening, past, talk: firstTalk, ending }: {
  server: ServerSession; config: SessionConfig; talk: TalkMode; ending: Ending;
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
  const { pitch, meeting, news } = config;
  const lastSaid = past.findLast((m): m is UserMessage => m.role === "user");
  const [floor, setFloor] = useState<Floor | null>(pitch ? floorAfter(past) : null);
  const [slide, setSlide] = useState(() => { const last = past.at(-1); return (last?.role === "line" && last.line.slide) || (lastSaid?.slide ?? 1); });
  /** Seconds spent presenting, or that the meeting has run. */
  const [presented, setPresented] = useState(lastSaid?.at ?? 0);
  /** Someone has just cut in, so the microphone ignores the end of your sentence. */
  const [cutOff, setCutOff] = useState(false);
  /** What you said, when it couldn't be sent. */
  const [unsent, setUnsent] = useState("");
  /** What you said couldn't be written down. It is kept, to be sent again. */
  const [kept, setKept] = useState(false);
  /** Someone has their hand up, and waits until you've finished. */
  const [hand, setHand] = useState<Question | null>(null);
  /** After you hand over a point: the room is thinking about it, or has nothing to ask. */
  const [room, setRoom] = useState<"thinking" | "following" | null>(null);

  /** They're looking something up in the news. */
  const [checking, setChecking] = useState(false);

  const performer = useMemo(() => new Performer(castVoices(config.participants)), [config.participants]);
  const listener = useRef<Listener | null>(null);
  const meter = useRef<HTMLElement | null>(null);
  /** The lines being performed now, for when you cut in. */
  const turn = useRef<Line[]>([]);
  const gone = useRef(false);
  // The microphone and the player call back later, when these may have changed.
  const latest = { talk, ending, stage, done, ended, muted, messages, floor, slide, presented, hand };
  const now = useRef(latest);
  now.current = latest;
  /** Whether only you say when you've finished, so nobody talks over you either. */
  const patient = () => now.current.talk === "tap" || (now.current.talk === "live" && now.current.ending === "me");
  const go = useCallback((next: Stage) => { now.current.stage = next; setStage(next); }, []);

  /** Every change to the conversation goes through here, so what's sent next always has the latest. */
  const write = useCallback((change: (all: SessionMessage[]) => SessionMessage[]) => {
    now.current.messages = change(now.current.messages);
    setMessages(change);
  }, []);
  const raise = useCallback((next: Question | null) => { now.current.hand = next; setHand(next); }, []);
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
  /** True once they've finished, false when you cut in. `hold` keeps the turn with them, because more is coming. */
  const present = useCallback(async (lines: Line[], last: boolean, then?: () => void, hold = false) => {
    turn.current = lines;
    after.current = then ?? null;
    if (now.current.talk === "text") {
      lines.forEach(show);
    } else {
      go("speaking");
      const finished = await performer.perform(lines, (line) => { setSpeaker(line.speakerId); show(line); });
      if (!finished || gone.current) return false;
    }
    turn.current = [];
    setSpeaker(null);
    if (last) setDone(true);
    after.current?.();
    after.current = null;
    go(hold ? "thinking" : "waiting");
    return true;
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
    return (await response.json()) as { lines: Line[]; reactions: ParticipantEmotion[]; isComplete: boolean; phase?: "pitch" | "questions"; carryOn?: boolean; board?: Board; lookup?: string };
  }, [config.participants, config.pressure, meeting, pitch, server]);

  const messageOf = useCallback((content: string, seconds?: number): UserMessage => {
    const { floor: whose, slide: on, presented: at } = now.current;
    return {
      role: "user", content, seconds, ...(meeting && { at }),
      ...(whose && { phase: whose === "open" ? "questions" : "pitch", at, ...(whose === "theirs" && { answering: true }), ...(pitch?.deck && { slide: on }) }),
    };
  }, [meeting, pitch]);

  /** They said they'd check the news. What they find is looked for while they say so. */
  const check = useCallback(async (holding: Line[], question: string) => {
    const search = lookUp(news!, question);
    setChecking(true);
    try {
      // Cut in, and you've moved on.
      if (!await present(holding, false, undefined, true)) return;
      const { found, sources } = await search;
      if (gone.current || now.current.done) return;
      const response = await server.post("respond", now.current.messages, { lookup: { question, found }, participants: config.participants });
      const data = (await response.json()) as { lines: Line[]; reactions: ParticipantEmotion[] };
      if (gone.current || now.current.done) return;
      react(data.reactions);
      void present(data.lines.map((line, i) => (i === 0 && sources.length ? { ...line, sources } : line)), false);
    } catch {
      // The reason is already in a toast, and you can ask again.
      if (!gone.current) go("waiting");
    } finally { setChecking(false); }
  }, [config.participants, go, news, present, react, server]);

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
      if (data.lookup && news) { void check(data.lines, data.lookup); return; }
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
  }, [check, cutIn, give, go, messageOf, news, pitch, post, present, react, turnTo, write]);

  // ── What you're saying ──
  const parts = useRef<Part[]>([]);
  /** The slide that what you're saying belongs to, when you've just turned to another. */
  const slideBefore = useRef<number | undefined>(undefined);
  const keepPart = useCallback((recording: Recording) => { parts.current.push({ recording, text: writeDown(recording) }); }, []);
  /** Everything said since you started, which ends the recording. */
  const takeTurn = useCallback((last = listener.current?.release()) => {
    if (last && last.seconds > 0.4 && (!parts.current.length || last.voiced >= SHORTEST)) keepPart(last);
    const said = parts.current;
    parts.current = [];
    setKept(false);
    return said;
  }, [keepPart]);

  // ── Presenting ──
  /** Someone has decided to cut in, and their first words are on the way. */
  const comingIn = useRef<Question | null>(null);
  /** You've asked for questions, so nobody needs to cut in any more. */
  const closing = useRef(false);
  /** Someone cuts in once their first words are ready. If only you say when you've finished, they put a hand up instead. */
  const interrupt = useCallback(async (question: Question) => {
    const { lines, opensFloor } = question;
    if (patient() && now.current.stage === "hearing") { raise(question); return; }
    comingIn.current = question;
    // They wait for a breath, not the middle of a word.
    for (let i = 0; i < 80 && now.current.stage === "hearing" && (listener.current?.silence ?? 1) < 0.6; i++) await sleep(100);
    if (gone.current || now.current.done || comingIn.current !== question) return;
    const begin = () => {
      if (comingIn.current !== question) return;
      comingIn.current = null;
      if (now.current.stage === "hearing") passOn(takeTurn());
      give(opensFloor ? "open" : "theirs");
      setRoom(null);
      turn.current = lines;
      if (patient()) return;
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
  }, [give, go, performer, raise, show, takeTurn]);

  /** You've started talking, so whoever was about to cut in puts a hand up. */
  const holdBack = useCallback(() => {
    setRoom(null);
    if (!patient() || !comingIn.current) return;
    raise(comingIn.current);
    comingIn.current = null;
    performer.stop();
  }, [performer, raise]);

  const letThemAsk = useCallback(() => {
    const question = now.current.hand;
    if (!question) return;
    raise(null);
    void interrupt(question);
  }, [interrupt, raise]);

  /** Passes on some of the presentation without stopping you. */
  const passOn = useCallback((said: Part[], typed = "") => {
    const draft = messageOf("");
    if (slideBefore.current) draft.slide = slideBefore.current;
    slideBefore.current = undefined;
    if (!said.length && !typed) return;
    queue.current = queue.current.then(async () => {
      const heard = await readAll(said).catch(() => null);
      if (gone.current || now.current.done) return;
      if (!heard) {
        parts.current.unshift(...said);
        toast({ variant: "destructive", title: "The room missed that", description: "It's kept, and goes along with the next thing you say." });
      }
      const content = [heard?.text, typed].filter(Boolean).join(" ");
      if (!words(content).length) { setRoom(null); return; }
      const message: UserMessage = { ...draft, phase: "pitch", answering: undefined, content, seconds: heard?.seconds || undefined };
      // The end of a sentence someone cut off belongs before what they said.
      write((all) => {
        let at = all.length;
        while (now.current.floor !== "yours" && at > 0 && all[at - 1].role === "line") at--;
        return [...all.slice(0, at), message, ...all.slice(at)];
      });
      held.current.push(message);
      if (now.current.floor !== "yours" || comingIn.current || now.current.hand || closing.current) return;
      try {
        const data = await post(message, undefined, true);
        if (gone.current || now.current.done || now.current.floor !== "yours") return;
        react(data.reactions);
        if (!data.lines.length) { setRoom((was) => was && "following"); return; }
        const question = { lines: data.lines, opensFloor: data.phase === "questions" };
        if (closing.current) raise(question);
        else void interrupt(question);
      } catch { setRoom(null); /* It goes along with the next stretch. */ }
    });
  }, [interrupt, messageOf, post, raise, react, write]);

  /** Ends the presentation and invites questions. */
  const openFloor = useCallback(async () => {
    if (now.current.floor !== "yours" || now.current.stage === "thinking") return;
    cutIn();
    performer.stop();
    if (comingIn.current) raise(comingIn.current);
    comingIn.current = null;
    closing.current = true;
    if (now.current.stage === "hearing") {
      passOn(takeTurn());
      if (now.current.talk === "tap") hangUp();
    }
    go("thinking");
    await queue.current;
    closing.current = false;
    if (gone.current) return;
    // Whoever had a hand up asks the first question.
    const first = now.current.hand;
    raise(null);
    if (first) { void interrupt({ ...first, opensFloor: true }); return; }
    give("open");
    go("waiting");
    await say(FINISHED);
  }, [cutIn, give, go, interrupt, passOn, performer, raise, say, takeTurn]);

  /** Turns the slide. What you've said so far belongs to the one before. */
  const goToSlide = useCallback((next: number) => {
    const count = pitch?.deck?.slides.length ?? 1;
    const to = Math.max(1, Math.min(count, next));
    if (to === now.current.slide) return;
    leftAt.current = null;
    if (now.current.floor === "yours" && now.current.stage === "hearing" && listener.current) {
      listener.current.wrapUp = true;
      slideBefore.current ??= now.current.slide;
    }
    turnTo(to);
  }, [pitch, turnTo]);

  /** Lets them carry on after a noise, or their own echo, stopped them. */
  const carryOn = useCallback(() => {
    if (performer.paused) { performer.resume(); go("speaking"); }
    else go(turn.current.length ? "speaking" : "waiting");
  }, [go, performer]);

  const sendTurn = useCallback(async (said: Part[], typed = "") => {
    go("transcribing");
    try {
      const { text, seconds } = await readAll(said);
      if (gone.current) return;
      const over = performer.current;
      if (!typed && (!words(text).length || (over && isEcho(text, over.text)))) { carryOn(); return; }
      await say([text, typed].filter(Boolean).join(" "), seconds || undefined);
    } catch {
      if (gone.current) return;
      parts.current = said;
      if (typed) setUnsent(typed);
      setKept(true);
      go("hearing");
    }
  }, [carryOn, go, performer, say]);

  /** You've finished. Sends what you said, and what you typed along with it. */
  const finishTurn = useCallback((typed = "") => {
    if (now.current.stage !== "hearing") return;
    const said = takeTurn();
    if (now.current.talk === "tap") hangUp();
    if (now.current.floor !== "yours") {
      if (said.length || typed) void sendTurn(said, typed);
      else carryOn();
      return;
    }
    cutIn();
    go("waiting");
    if (said.length || typed) setRoom("thinking");
    passOn(said, typed);
    letThemAsk();
  }, [carryOn, cutIn, go, letThemAsk, passOn, sendTurn, takeTurn]);

  /** Throws away what you've said since you started, so you can say it again. */
  const startOver = useCallback(() => {
    if (now.current.stage !== "hearing") return;
    parts.current = [];
    slideBefore.current = undefined;
    setKept(false);
    if (now.current.talk === "tap" && listener.current) { listener.current.hold(); return; }
    listener.current?.reset();
    carryOn();
  }, [carryOn]);

  // ── Microphone ──
  const listen = useCallback(async () => {
    const mic = await openMic();
    if (gone.current) { closeMic(); throw new Error("The scene was closed."); }
    const ear: Listener = new Listener(mic.rate, {
      level: (level) => meter.current?.style.setProperty("--level", level.toFixed(2)),
      start: () => { performer.pause(); holdBack(); setKept(false); go("hearing"); },
      part: keepPart,
      end: (recording) => {
        const said = takeTurn(recording);
        if (now.current.floor === "yours") {
          cutIn();
          passOn(said);
          // A tapped microphone stays on until you tap again.
          if (now.current.talk === "live") go("waiting");
        } else void sendTurn(said);
      },
      doubt: (recording) => {
        const { voiced } = ear;
        const over = performer.current;
        void writeDown(recording).then((text) => {
          if (text === null || gone.current || now.current.stage !== "hearing" || listener.current !== ear || ear.voiced !== voiced) return;
          if (words(text).length && !(over && isEcho(text, over.text))) return;
          ear.reset();
          carryOn();
        });
      },
      nothing: () => { slideBefore.current = undefined; carryOn(); },
    });
    mic.onChunk = (samples) => ear.hear(samples);
    listener.current = ear;
    setMicOn(true);
    return ear;
  }, [carryOn, cutIn, go, holdBack, keepPart, passOn, performer, sendTurn, takeTurn]);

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
    ear.patient = talk === "tap" || ending === "me";
    if (talk !== "live") return;
    const active = !muted && !cutOff && (stage === "waiting" || stage === "speaking" || stage === "hearing");
    if (active && !ear.active && !ear.recording) ear.reset();
    ear.active = active;
    ear.overVoices = stage === "speaking";
  }, [talk, ending, stage, muted, micOn, floor, cutOff]);

  // The clock runs while you present. For typed words it adds the time they'd take to say.
  // A meeting's clock only waits for the app.
  const counting = meeting ? !done && stage !== "thinking" && stage !== "transcribing" : floor === "yours" && !done && (talk === "tap" ? stage === "hearing" : talk === "live" && !muted && micOn && (stage === "waiting" || stage === "hearing"));
  useEffect(() => {
    if (!counting) return undefined;
    const t = setInterval(() => setPresented((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [counting]);

  /** Live: mutes and unmutes, which keeps what you've said so far. Otherwise: starts talking, then sends. */
  const tapMic = useCallback(async () => {
    if (now.current.talk === "live") { setMuted(!now.current.muted); return; }
    if (now.current.stage === "hearing") { finishTurn(); return; }
    try {
      holdBack();
      const ear = await listen();
      performer.pause();
      holdBack();
      ear.presenting = now.current.floor === "yours";
      ear.patient = true;
      ear.hold();
      go("hearing");
    } catch { noMic(); }
  }, [finishTurn, go, holdBack, listen, noMic, performer]);

  const changeTalk = useCallback((next: TalkMode) => {
    if (next === now.current.talk) return;
    if (now.current.stage === "hearing") {
      const said = takeTurn();
      if (now.current.floor === "yours") passOn(said);
      // It isn't finished, so it goes in the box to be finished there.
      else if (said.length) void readAll(said).then(({ text }) => { if (!gone.current && words(text).length) setUnsent(text); }, () => {
        toast({ variant: "destructive", title: "That didn't come through", description: "What you'd said couldn't be written down. Please say it again." });
      });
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
  }, [carryOn, go, hangUp, passOn, performer, show, takeTurn]);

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
    unsent, clearUnsent, meter, tapMic, skip, finishTurn, startOver, kept, hand, letThemAsk, room,
    /** Sends what you typed. */
    say: (text: string) => {
      if (now.current.stage === "hearing") { finishTurn(text.trim()); return; }
      if (now.current.floor !== "yours") { void say(text); return; }
      const typed = text.trim();
      if (!typed) return;
      cutIn();
      // Typing counts as the time it would take to say. The room is told the time with this included.
      if (now.current.talk === "text" || now.current.talk === "listen") {
        now.current.presented += Math.round(words(typed).length / 2.5);
        setPresented(now.current.presented);
      }
      passOn([], typed);
      go("waiting");
      letThemAsk();
    },
    checking, floor, slide, goToSlide, presented, openFloor,
    /** Ends the scene early, to be scored on what has been said. */
    finish: () => { performer.stop(); turn.current = []; setSpeaker(null); hangUp(); setDone(true); go("waiting"); },
  };
}
