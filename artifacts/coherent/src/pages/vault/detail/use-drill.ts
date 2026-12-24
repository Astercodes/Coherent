import { useEffect, useRef, useState } from "react";
import { useBusy } from "@/components/practice/workbench";
import { hush, speakInStyle, type VoiceStyle } from "@/lib/speech";
import { blobToBase64 } from "@/lib/api";
import { post, usePatchItem, useRefresh, type Attempt, type Item } from "../data";

type Scene = { scenario: string; instruction: string; tip: string };
export type Result = { score: number; naturalness: string; feedback: string; encouragement: string; newMasteryScore: number };
export type RetryMode = "fresh" | "guided" | "shadow";
type Before = { mode: RetryMode; score: number; feedback: string; response: string };

/** One sound at a time: a voice reading a text, or a recording playing back. */
export function usePlayer() {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = () => { hush(); audio.current?.pause(); audio.current = null; setPlaying(null); };
  useEffect(() => () => { hush(); audio.current?.pause(); }, []);
  const done = (id: string) => setPlaying((now) => (now === id ? null : now));
  return {
    playing,
    stop,
    say: (id: string, text: string, style: string) => {
      stop();
      if (playing === id) return;
      setPlaying(id);
      speakInStyle(text, style, { onEnd: () => done(id) });
    },
    play: (id: string, url: string) => {
      stop();
      if (playing === id) return;
      const next = new Audio(url);
      audio.current = next;
      next.onended = next.onerror = () => done(id);
      setPlaying(id);
      next.play().catch(() => done(id));
    },
  };
}
export type Player = ReturnType<typeof usePlayer>;

type Take = { url: string; blob: Blob };
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [refused, setRefused] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const live = useRef(true);
  const stop = () => { if (recorder.current?.state === "recording") recorder.current.stop(); };

  useEffect(() => { live.current = true; return () => { live.current = false; stop(); }; }, []);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const start = async () => {
    setRefused(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const chunks: Blob[] = [];
      const next = new MediaRecorder(stream);
      next.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      next.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!live.current) return;
        setRecording(false);
        // Thrown away while it was still running.
        if (recorder.current !== next) return;
        const blob = new Blob(chunks, { type: next.mimeType });
        setTake({ blob, url: URL.createObjectURL(blob) });
      };
      recorder.current = next;
      next.start();
      setTake(null); setSeconds(0); setRecording(true);
    } catch { setRefused(true); }
  };
  const clear = () => { const running = recorder.current; recorder.current = null; if (running?.state === "recording") running.stop(); setTake(null); setRefused(false); };
  return { recording, seconds, take, refused, start, stop, clear };
}

/** A drill on one item. The open item holds it, so it is still there after a look at the details. */
export function useDrill(item: Item) {
  const patch = usePatchItem();
  const refresh = useRefresh();
  const player = usePlayer();
  const mic = useRecorder();
  const [scene, setScene] = useState<Scene | null>(null);
  const [answer, setAnswer] = useState("");
  const [voice, setVoice] = useState<VoiceStyle>("natural");
  const [before, setBefore] = useState<Before | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [setting, runScene] = useBusy();
  const [judging, runJudge] = useBusy();
  const path = `items/${item.id}/drill`;

  // Shadowing starts with how you said it last time.
  const { say } = player;
  const speak = useRef(say);
  speak.current = say;
  useEffect(() => {
    if (before?.mode !== "shadow") return;
    const t = setTimeout(() => speak.current("before", before.response, voice), 700);
    return () => clearTimeout(t);
    // Changing the voice afterwards shouldn't start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [before]);

  const wipe = () => { player.stop(); mic.clear(); setAnswer(""); setResult(null); };
  const retry = (mode: RetryMode, from: Omit<Before, "mode">) => { wipe(); setBefore(mode === "fresh" ? null : { mode, score: from.score, feedback: from.feedback, response: from.response }); };

  return {
    scene, answer, setAnswer, voice, setVoice, before, result, player, mic, setting, judging,
    dropCoach: () => { player.stop(); setBefore(null); },
    generate: () => runScene(async () => {
      const next = await post<Scene>(path, { mode: "generate" });
      wipe(); setBefore(null); setScene(next);
    }),
    evaluate: () => runJudge(async () => {
      if (!scene || !answer.trim()) return;
      player.stop();
      const audioData = mic.take ? `data:${mic.take.blob.type};base64,${await blobToBase64(mic.take.blob)}` : null;
      const next = await post<Result>(path, { mode: "evaluate", scenario: scene.scenario, response: answer, voiceStyle: voice, audioData });
      setResult(next);
      patch(item.id, (i) => ({ ...i, masteryScore: next.newMasteryScore, usageCount: i.usageCount + 1, lastReviewedAt: new Date().toISOString() }));
      refresh("items", "stats", "discovery", "drill-history");
    }),
    again: (mode: RetryMode) => { if (result) retry(mode, { score: result.score, feedback: result.feedback, response: answer }); },
    replay: (attempt: Attempt, mode: RetryMode) => {
      setScene({ scenario: attempt.scenario, instruction: "Same scene as before. Use this item naturally in your answer.", tip: "" });
      retry(mode, attempt);
    },
  };
}
export type Drill = ReturnType<typeof useDrill>;
