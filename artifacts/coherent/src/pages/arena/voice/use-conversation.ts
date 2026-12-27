import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { blobToBase64, postJson } from "@/lib/api";
import type { EmotionState } from "../data";
import type { ServerSession } from "../server-session";
import type { FloatingReaction, Line, Opening, ParticipantEmotion, SessionConfig, SessionMessage } from "../types";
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
  /** What you said, when it couldn't be sent. */
  const [unsent, setUnsent] = useState("");

  const performer = useMemo(() => new Performer(castVoices(config.participants)), [config.participants]);
  const listener = useRef<Listener | null>(null);
  const meter = useRef<HTMLElement | null>(null);
  /** The lines being performed now, for when you cut in. */
  const turn = useRef<Line[]>([]);
  const gone = useRef(false);
  // The microphone and the player call back later, when these may have changed.
  const now = useRef({ talk, stage, done, ended, muted, messages });
  now.current = { talk, stage, done, ended, muted, messages };
  const go = useCallback((next: Stage) => { now.current.stage = next; setStage(next); }, []);

  const show = useCallback((line: Line) => setMessages((all) => [...all, { role: "line", line }]), []);

  // ── Their turn ──
  const present = useCallback(async (lines: Line[], last: boolean) => {
    turn.current = lines;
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
  const say = useCallback(async (text: string, seconds?: number) => {
    const message = text.trim();
    if (!message || now.current.done || now.current.stage === "thinking") return;
    const heardLines = cutIn();
    const before = now.current.messages;
    go("thinking");
    setMessages((all) => [...all, { role: "user", content: message, seconds }]);
    try {
      const response = await server.post("respond", before, {
        userMessage: message, participants: config.participants, seconds, heardLines,
      });
      const data = (await response.json()) as { lines: Line[]; reactions: ParticipantEmotion[]; isComplete: boolean };
      if (gone.current || now.current.done) return;
      if (data.isComplete) setEnded(true);
      react(data.reactions);
      void present(data.lines, data.isComplete);
    } catch {
      // The reason is already in a toast. Give the words back instead of losing them.
      if (gone.current) return;
      setMessages((all) => all.slice(0, -1));
      setUnsent(message);
      go("waiting");
    }
  }, [config.participants, cutIn, go, present, react, server]);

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
      end: (recording) => void sendRecording(recording),
      nothing: carryOn,
    });
    mic.onChunk = (samples) => ear.hear(samples);
    listener.current = ear;
    setMicOn(true);
    return ear;
  }, [carryOn, go, performer, sendRecording]);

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
    if (!ear || talk !== "live") return;
    const active = !muted && (stage === "waiting" || stage === "speaking" || stage === "hearing");
    if (active && !ear.active) ear.reset();
    ear.active = active;
    ear.overVoices = stage === "speaking";
  }, [talk, stage, muted, micOn]);

  /** Live: mutes and unmutes. Otherwise: starts talking, then sends. */
  const tapMic = useCallback(async () => {
    if (now.current.talk === "live") {
      const next = !now.current.muted;
      setMuted(next);
      if (next && now.current.stage === "hearing") { listener.current?.reset(); carryOn(); }
      return;
    }
    if (now.current.stage === "hearing") {
      const recording = listener.current?.release();
      hangUp();
      if (recording && recording.seconds > 0.4) void sendRecording(recording);
      else carryOn();
      return;
    }
    try {
      const ear = await listen();
      performer.pause();
      ear.hold();
      go("hearing");
    } catch { noMic(); }
  }, [carryOn, go, hangUp, listen, noMic, performer, sendRecording]);

  const changeTalk = useCallback((next: TalkMode) => {
    if (next === now.current.talk) return;
    if (now.current.stage === "hearing") { listener.current?.reset(); hangUp(); carryOn(); }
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
      go("waiting");
    }
  }, [carryOn, go, hangUp, performer, show]);

  /** Skips to the end of what they're saying. */
  const skip = useCallback(() => {
    const rest = turn.current.slice(performer.started);
    performer.stop();
    turn.current = [];
    rest.forEach(show);
    setSpeaker(null);
    if (now.current.ended) setDone(true);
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
    unsent, clearUnsent, meter, say, tapMic, skip,
    /** Ends the scene early, to be scored on what has been said. */
    finish: () => { performer.stop(); turn.current = []; setSpeaker(null); hangUp(); setDone(true); go("waiting"); },
  };
}
