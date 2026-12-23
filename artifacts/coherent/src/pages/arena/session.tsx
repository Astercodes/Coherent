import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUp, Loader2, Mic, Square, Trophy, Volume2, VolumeX } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { EMOTION_CONFIG, type EmotionState } from "./data";
import {
  speakText, cancelCurrentAudio, getParticipantVoice,
  createAmbientSound, createLevelAnalyser,
  getPreferredMimeType,
  type AmbientHandle,
} from "./audio";
import { Person } from "@/components/practice/person";
import { Room, sceneConfig } from "./room";
import type { FloatingReaction, ParticipantEmotion, ScoreBreakdown, SessionConfig, SessionMessage } from "./types";

const REACTIONS: EmotionState[] = ["engaged", "nodding", "skeptical", "confused", "impressed", "hostile"];

const TIPS = [
  "Be specific, not vague",
  "Acknowledge before rebutting",
  "Use data to persuade",
  "Stay composed under fire",
  "Mirror their energy level",
];

// ─── Pressure bar ─────────────────────────────────────────────────────────────

function PressureBar({ elapsed, exchangeCount, maxExchanges }: {
  elapsed: number; exchangeCount: number; maxExchanges: number;
}) {
  const progress = Math.min(100, (exchangeCount / maxExchanges) * 100);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const color = progress < 40 ? "#22C55E" : progress < 70 ? "#FFC72C" : "#FF4D2E";
  const label = progress < 40 ? "Low pressure" : progress < 70 ? "Building pressure" : "High pressure";

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-card px-4 py-2 md:py-3 text-sm font-semibold md:px-5">
      <span className="w-10 shrink-0 text-base font-bold tabular-nums">{mins}:{String(secs).padStart(2, "0")}</span>
      <span className="flex flex-1 gap-1" aria-hidden="true">
        {Array.from({ length: maxExchanges }, (_, i) => (
          <span key={i} className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span className="block h-full origin-left rounded-full transition-[transform,background-color] duration-700" style={{ background: color, transform: `scaleX(${i < exchangeCount ? 1 : 0})` }} />
          </span>
        ))}
      </span>
      <span className="shrink-0">{label} <span className="ml-1 tabular-nums text-muted-foreground">{Math.min(exchangeCount, maxExchanges)}/{maxExchanges}</span></span>
    </div>
  );
}

// ─── Audio waveform bars ──────────────────────────────────────────────────────

function WaveformBars({ color }: { color: string }) {
  return (
    <span className="flex h-5 items-center gap-[3px]" aria-hidden="true">
      {[8, 14, 20, 11, 18, 13, 9].map((h, i) => (
        <span key={i} className="w-[3px] rounded-full" style={{ height: h, background: color, animation: "soundWave 0.5s ease-in-out infinite alternate", animationDelay: `${i * 0.07}s` }} />
      ))}
    </span>
  );
}

function SoundToggle({ on, onClick, title, children }: { on: boolean; onClick: () => void; title: string; children: string }) {
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={on}
      className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-200", on ? "bg-white text-[#0D0D0D]" : "bg-[#0D0D0D]/70 text-white/80")}
    >
      <Icon className="h-4 w-4" aria-hidden="true" /> {children}
    </button>
  );
}

// ─── Session view ─────────────────────────────────────────────────────────────

export function ArenaSession({
  sessionId, config, opening, onComplete,
}: {
  sessionId: number;
  config: SessionConfig;
  opening: string;
  onComplete: (scores: ScoreBreakdown) => void;
}) {
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [emotions, setEmotions] = useState<Record<string, EmotionState>>(() =>
    Object.fromEntries(config.participants.map(p => [p.id, "neutral" as EmotionState]))
  );
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);

  // ── Audio state ──
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingParticipantIdx, setSpeakingParticipantIdx] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioReady, setAudioReady] = useState(false);

  // ── Refs ──
  const transcriptRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientRef = useRef<AmbientHandle | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>("audio/webm");
  const levelIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const analyserRef = useRef<ReturnType<typeof createLevelAnalyser> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastSpeakerIdxRef = useRef(0);
  const pendingTTSRef = useRef<string | null>(null);
  const ttsEnabledRef = useRef(ttsEnabled);
  const MAX_EXCHANGES = 8;

  // keep ref in sync
  useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);

  // ── Audio context init (requires user gesture) ──
  const initAudio = useCallback(() => {
    if (audioCtxRef.current) return;
    try {
      const ctx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioCtxRef.current = ctx;
      const ambient = createAmbientSound(ctx, config.scene);
      ambientRef.current = ambient;
      ambient.start();
      setAudioReady(true);
    } catch { /* audio not supported */ }
  }, [config.scene]);

  // Toggle ambient
  useEffect(() => {
    if (!ambientRef.current) return;
    if (ambientEnabled) ambientRef.current.start();
    else ambientRef.current.stop();
  }, [ambientEnabled]);

  // ── Determine speaking participant from stage direction ──
  const findSpeakerIdx = useCallback((stageDir?: string): number => {
    const n = config.participants.length;
    if (n === 0) return 0;
    if (stageDir) {
      const lower = stageDir.toLowerCase();
      const found = config.participants.findIndex(p =>
        lower.includes(p.name.split(" ")[0].toLowerCase())
      );
      if (found >= 0) return found;
    }
    return (lastSpeakerIdxRef.current + 1) % n;
  }, [config.participants]);

  // ── TTS trigger ──
  const triggerTTS = useCallback(async (text: string, participantIdx: number) => {
    if (!ttsEnabledRef.current || !text.trim()) return;
    const p = config.participants[participantIdx];
    if (!p) return;
    const voice = getParticipantVoice(p.role, participantIdx);
    lastSpeakerIdxRef.current = participantIdx;
    setSpeakingParticipantIdx(participantIdx);
    setIsSpeaking(true);
    await speakText(
      text, voice,
      () => setIsSpeaking(true),
      () => { setIsSpeaking(false); setSpeakingParticipantIdx(null); },
    );
  }, [config.participants]);

  // ── Parse opening & queue TTS ──
  useEffect(() => {
    const stageDir = opening.match(/^\[([^\]]+)\]/)?.[1];
    const body = opening.replace(/^\[([^\]]+)\]\s*/, "").trim();
    setMessages([{ role: "assistant", content: opening, stageDirection: stageDir, body }]);
    pendingTTSRef.current = body;
  }, [opening]);

  // Once audio is initialised, speak the opening
  useEffect(() => {
    if (audioReady && pendingTTSRef.current) {
      const txt = pendingTTSRef.current;
      pendingTTSRef.current = null;
      void triggerTTS(txt, 0);
    }
  }, [audioReady, triggerTTS]);

  // Timer
  useEffect(() => {
    const t = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-scroll. The opening stays at its first line.
  useEffect(() => {
    if (messages.length > 1) transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Cleanup
  useEffect(() => {
    return () => {
      cancelCurrentAudio();
      ambientRef.current?.stop();
      if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
      analyserRef.current?.disconnect();
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  // ── Reactions ──
  const triggerReactions = useCallback((reactions: ParticipantEmotion[]) => {
    const newEmotions: Record<string, EmotionState> = {};
    reactions.forEach(r => { newEmotions[r.id] = r.emotion as EmotionState; });
    setEmotions(prev => ({ ...prev, ...newEmotions }));

    const newFloats: FloatingReaction[] = reactions
      .filter(r => r.emotion !== "neutral")
      .map(r => ({
        id: `${r.id}-${Date.now()}-${Math.random()}`,
        emotion: r.emotion,
        participantId: r.id,
      }));
    setFloatingReactions(prev => [...prev, ...newFloats]);
    setTimeout(() => setFloatingReactions(prev => prev.filter(f => !newFloats.find(n => n.id === f.id))), 2000);

    const strong = reactions.filter(r => ["impressed", "hostile", "engaged", "nodding"].includes(r.emotion));
    if (strong[0]) { setPulsingId(strong[0].id); setTimeout(() => setPulsingId(null), 2000); }

    setTimeout(() => {
      setEmotions(prev => {
        const next = { ...prev };
        reactions.forEach(r => { next[r.id] = "neutral"; });
        return next;
      });
    }, 6000);
  }, []);

  // ── Core send logic ──
  const sendMessage = useCallback(async (msg: string) => {
    if (!msg.trim() || sending || isDone) return;
    setSending(true);
    setMessages(prev => [...prev, { role: "user", content: msg }]);
    const participantIds = config.participants.map(p => p.id);

    try {
      const r = await apiFetch(`/api/arena/${sessionId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: msg, participantIds }),
      });
      if (r.ok) {
        const data = await r.json() as {
          response: string; isComplete: boolean;
          messageCount: number; reactions?: ParticipantEmotion[];
        };
        const stageDir = data.response.match(/^\[([^\]]+)\]/)?.[1];
        const body = data.response.replace(/^\[([^\]]+)\]\s*/, "").trim();
        const speakerIdx = findSpeakerIdx(stageDir);
        setMessages(prev => [...prev, {
          role: "assistant", content: data.response,
          stageDirection: stageDir, body, reactions: data.reactions,
        }]);
        if (data.reactions?.length) triggerReactions(data.reactions);
        if (data.isComplete) setIsDone(true);
        // speak response
        if (ttsEnabledRef.current && body) {
          initAudio();
          void triggerTTS(body, speakerIdx);
        }
      }
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [sending, isDone, config.participants, sessionId, findSpeakerIdx, triggerReactions, initAudio, triggerTTS]);

  const sendTyped = () => {
    const msg = input.trim();
    if (!msg) return;
    setInput("");
    void sendMessage(msg);
  };

  // ── Microphone recording ──
  const startRecording = async () => {
    initAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      mimeTypeRef.current = getPreferredMimeType();
      const recorder = new MediaRecorder(stream, { mimeType: mimeTypeRef.current });
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.start(100);

      if (audioCtxRef.current) {
        const al = createLevelAnalyser(stream, audioCtxRef.current);
        analyserRef.current = al;
        levelIntervalRef.current = setInterval(() => setAudioLevel(al.getLevel()), 80);
      }
      setIsRecording(true);
    } catch {
      toast({ variant: "destructive", title: "No microphone", description: "Allow microphone access in your browser, or type your reply." });
    }
  };

  const stopRecording = async () => {
    if (!recorderRef.current || !isRecording) return;
    setIsRecording(false);
    setAudioLevel(0);
    if (levelIntervalRef.current) { clearInterval(levelIntervalRef.current); levelIntervalRef.current = null; }
    analyserRef.current?.disconnect(); analyserRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null;

    const recorder = recorderRef.current;
    recorderRef.current = null;
    setIsTranscribing(true);

    await new Promise<void>(resolve => {
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        try {
          const base64 = await new Promise<string>((res, rej) => {
            const reader = new FileReader();
            reader.onload = () => res((reader.result as string).split(",")[1]);
            reader.onerror = rej;
            reader.readAsDataURL(blob);
          });
          const r = await apiFetch("/api/arena/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: base64, mimeType: mimeTypeRef.current }),
          });
          if (r.ok) {
            const { text } = await r.json() as { text: string };
            if (text?.trim()) await sendMessage(text.trim());
          }
        } finally {
          setIsTranscribing(false);
          resolve();
        }
      };
      recorder.stop();
    });
  };

  const handleScore = async () => {
    setScoring(true);
    try {
      const r = await apiFetch(`/api/arena/${sessionId}/score`, { method: "POST" });
      if (r.ok) {
        const data = await r.json() as { scores: ScoreBreakdown };
        onComplete(data.scores);
      }
    } finally { setScoring(false); }
  };

  const userCount = messages.filter(m => m.role === "user").length;
  const speakingParticipant = speakingParticipantIdx !== null
    ? config.participants[speakingParticipantIdx] : null;
  const envPulsingId = speakingParticipant?.id ?? pulsingId;

  const busy = sending || isRecording || isTranscribing;

  // The person a stage direction names, for the picture beside the line.
  const namedIn = (stageDirection?: string) =>
    stageDirection ? config.participants.findIndex((p) => stageDirection.toLowerCase().includes(p.name.split(" ")[0].toLowerCase())) : -1;

  const scene = sceneConfig(config.scene);

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] xl:grid-rows-1 xl:gap-4">
      {/* ── The room ── */}
      <div className="flex min-h-0 flex-col gap-3">
        <Room
          scene={config.scene}
          participants={config.participants}
          emotions={emotions}
          speakingId={isSpeaking ? speakingParticipant?.id ?? null : null}
          pulsingId={envPulsingId}
          floating={floatingReactions}
          thinking={sending}
          names
          className="ar-open h-48 shrink-0 rounded-3xl md:h-72 xl:h-auto xl:min-h-64 xl:flex-1"
        >
          <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
            <p className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[#0D0D0D]/70 px-3 text-sm font-semibold text-white" title={scene.ambientLabel}>
              <span className="h-2 w-2 animate-pulse rounded-full bg-primary" /> {scene.label}
            </p>
            <div className="flex gap-1.5">
              <SoundToggle on={ambientEnabled} title="Toggle ambient sound" onClick={() => { setAmbientEnabled(v => !v); initAudio(); }}>Ambient</SoundToggle>
              <SoundToggle on={ttsEnabled} title="Toggle character voices" onClick={() => { setTtsEnabled(v => !v); if (ttsEnabled) cancelCurrentAudio(); }}>Voices</SoundToggle>
            </div>
          </div>
        </Room>

        <PressureBar elapsed={elapsed} exchangeCount={userCount} maxExchanges={MAX_EXCHANGES} />

        <div className="hidden shrink-0 grid-cols-[auto_1fr] gap-8 rounded-2xl bg-card p-5 xl:grid">
          <div>
            <h2 className="font-bold">Read the room</h2>
            <ul className="mt-3 grid grid-cols-3 gap-x-4 gap-y-3">
              {REACTIONS.map((em) => (
                <li key={em} className="flex flex-col items-center gap-1 text-[13px] font-medium text-muted-foreground">
                  <Person color="#FFC72C" emotion={em} className="h-9 w-9" />
                  {EMOTION_CONFIG[em].label}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-bold">Tips</h2>
            <ul className="mt-3 space-y-1.5 text-[15px] leading-snug text-muted-foreground">
              {TIPS.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* ── The conversation ── */}
      <div className="flex min-h-[320px] flex-col overflow-hidden rounded-3xl bg-card xl:min-h-0">
        <div ref={transcriptRef} className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6" aria-live="polite">
          {messages.map((m, i) => {
            if (m.role === "user") {
              return (
                <div key={i} className="ar-say-me ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-primary px-5 py-3 text-base font-semibold leading-snug text-[#0D0D0D]">
                  {m.content}
                </div>
              );
            }
            const who = namedIn(m.stageDirection);
            const person = config.participants[who];
            return (
              <div key={i} className="ar-say flex gap-3">
                {person
                  ? <Person color={person.color} index={who} className="mt-0.5 h-10 w-10" />
                  : <span className="mt-0.5 flex h-10 w-10 shrink-0 flex-wrap content-center justify-center gap-1 rounded-full bg-muted p-2" aria-hidden="true">
                      {config.participants.slice(0, 4).map((p) => <span key={p.id} className="h-2 w-2 rounded-full" style={{ background: p.color }} />)}
                    </span>}
                <div className="min-w-0 flex-1">
                  {m.stageDirection && <p className="pb-1.5 text-sm italic leading-snug text-muted-foreground">{m.stageDirection}</p>}
                  <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">{m.body ?? m.content}</p>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-1 pl-1" aria-hidden="true">
              {config.participants.slice(0, 5).map((p, j) => (
                <span key={p.id} className="ar-casting" style={{ "--i": j } as CSSProperties}>
                  <Person color={p.color} index={j} className="h-8 w-8" />
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── Input area ── */}
        <div className="border-t border-border p-3 md:p-4">
          <div className="flex min-h-7 items-center gap-3 px-1 pb-2 text-sm font-semibold" role="status">
            {isSpeaking && speakingParticipant ? (
              <><WaveformBars color={speakingParticipant.color} /><span className="truncate">{speakingParticipant.name} is speaking</span></>
            ) : isRecording ? (
              <><WaveformBars color="#FF4D2E" />Recording… tap to stop</>
            ) : isTranscribing ? (
              <><Loader2 className="h-4 w-4 animate-spin text-secondary" />Transcribing…</>
            ) : sending ? (
              <span className="text-muted-foreground">Thinking…</span>
            ) : isDone ? (
              <span>Session complete. Get your performance score.</span>
            ) : (
              <span className="text-muted-foreground">{audioReady ? "Ready. Speak or type." : "Tap the mic to turn on audio, or type."}</span>
            )}
          </div>

          {isDone ? (
            <button type="button" className="ar-enter" onClick={() => void handleScore()} disabled={scoring || sending}>
              {scoring
                ? <><Loader2 className="h-5 w-5 animate-spin" /> Scoring…</>
                : <><Trophy className="h-5 w-5" /> Get score</>}
            </button>
          ) : (
            <div className="flex items-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isRecording) void stopRecording();
                  else void startRecording();
                }}
                disabled={sending || isTranscribing}
                aria-label={isRecording ? "Stop recording" : "Speak your reply"}
                className={cn("ar-mic", isRecording && "ar-mic-on")}
                style={{ "--level": audioLevel / 100 } as CSSProperties}
              >
                {isTranscribing ? <Loader2 className="h-6 w-6 animate-spin" /> : isRecording ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-6 w-6" />}
              </button>
              <div className="flex min-w-0 flex-1 items-end rounded-[1.75rem] bg-background p-1.5 ring-1 ring-border transition-shadow focus-within:ring-2 focus-within:ring-secondary">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendTyped(); }
                  }}
                  aria-label="Your reply"
                  placeholder="Type your response…"
                  disabled={isDone || busy}
                  className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-4 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
                  rows={1}
                />
                <button
                  type="button"
                  onClick={sendTyped}
                  disabled={!input.trim() || busy}
                  aria-label="Send"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-[#0D0D0D] transition-[background-color,color,transform] duration-200 enabled:hover:scale-105 disabled:bg-muted disabled:text-muted-foreground"
                >
                  <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
