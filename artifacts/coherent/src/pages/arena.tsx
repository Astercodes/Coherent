import { PageHeader } from "@/components/layout/page-header";
import { toast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Swords, Send, Trophy, Activity, Timer, ChevronRight,
  CheckCircle2, AlertTriangle, ArrowRight, RotateCcw,
  Search, Clock, Users, Zap, Sparkles, X,
  ChevronDown, BarChart3, Eye,
  Volume2, VolumeX, Mic, MicOff, Play,
} from "lucide-react";

import {
  ARENA_CATEGORIES, SCENE_CONFIGS, EMOTION_CONFIG, DIFFICULTY_CONFIG,
  type ArenaCategory, type SubScenario, type EmotionState, type Participant,
} from "./arena-data";
import {
  speakText, cancelCurrentAudio, getParticipantVoice,
  createAmbientSound, createLevelAnalyser,
  getPreferredMimeType,
  type AmbientHandle,
} from "./arena-audio";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "library" | "subscenario" | "custom" | "briefing" | "session" | "score";

type SessionConfig = {
  arenaType: string;
  subScenario: string;
  scenarioContext: string;
  scene: string;
  participants: Participant[];
  customPrompt?: string;
};

type SessionMessage = {
  role: "user" | "assistant";
  content: string;
  stageDirection?: string;
  body?: string;
  reactions?: ParticipantEmotion[];
};

type ParticipantEmotion = { id: string; emotion: string };

type ScoreBreakdown = {
  overall: number;
  breakdown: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  keyMoments: Array<{ exchange: number; observation: string; impact: "positive" | "negative" }>;
  overallFeedback: string;
  nextFocus: string;
};

type PastSession = {
  id: number;
  arenaType: string;
  scenarioTitle: string;
  isCompleted: boolean;
  scores: ScoreBreakdown | null;
  messageCount: number;
  createdAt: string;
};

// ─── Floating reaction ────────────────────────────────────────────────────────

type FloatingReaction = { id: string; emoji: string; participantId: string; x: number };

function FloatingReactionBubble({ emoji, x }: { emoji: string; x: number }) {
  return (
    <div
      className="absolute pointer-events-none text-lg select-none"
      style={{
        left: `${x}%`,
        bottom: "0px",
        animation: "floatUp 1.8s ease-out forwards",
        zIndex: 20,
      }}
    >
      {emoji}
    </div>
  );
}

// ─── Participant Avatar ───────────────────────────────────────────────────────

function ParticipantAvatar({
  participant, emotion, isPulsing,
}: {
  participant: Participant; emotion: EmotionState; isPulsing: boolean;
}) {
  const emotionConf = EMOTION_CONFIG[emotion];
  return (
    <div className="flex flex-col items-center gap-1.5 relative">
      {isPulsing && (
        <div
          className="absolute inset-0 rounded-full animate-ping opacity-30"
          style={{ background: emotionConf.glow ? participant.color : "transparent" }}
        />
      )}
      <div
        className={`relative w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold ring-2 ring-offset-2 ring-offset-transparent transition-all duration-500 shadow-lg ${emotionConf.ring} ${emotionConf.glow ? `shadow-md` : ""}`}
        style={{ background: `${participant.color}22`, border: `2px solid ${participant.color}60` }}
      >
        <span style={{ color: participant.color }} className="text-base font-black tracking-tight">
          {participant.initials}
        </span>
        {emotion !== "neutral" && (
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center text-xs">
            {emotionConf.emoji}
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="text-[11px] font-semibold text-foreground/80 leading-tight max-w-[64px] truncate">{participant.name}</p>
        <p className="text-[11px] text-muted-foreground/80 capitalize">{participant.role}</p>
      </div>
    </div>
  );
}

// ─── Arena Environment Visual ─────────────────────────────────────────────────

function ArenaEnvironment({
  scene, participants, emotions, pulsingId, floatingReactions,
}: {
  scene: string;
  participants: Participant[];
  emotions: Record<string, EmotionState>;
  pulsingId: string | null;
  floatingReactions: FloatingReaction[];
}) {
  const sceneConf = SCENE_CONFIGS[scene as keyof typeof SCENE_CONFIGS] ?? SCENE_CONFIGS.office;

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden bg-gradient-to-b ${sceneConf.bg}`}
      style={{ height: "220px" }}>
      {/* Ambient light beam */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at 50% 0%, ${sceneConf.lightColor}18 0%, transparent 60%)`,
        }}
      />

      {/* Scene label */}
      <div className="absolute top-3 left-4 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-white/40">
          {sceneConf.label} · Live
        </span>
      </div>

      {/* Ambient label */}
      <div className="absolute top-3 right-4">
        <span className="text-[11px] text-white/25">{sceneConf.ambientLabel}</span>
      </div>

      {/* Participants row */}
      <div className="absolute inset-x-0 top-10 flex items-end justify-center gap-4 px-6 overflow-x-auto pb-2">
        {participants.map((p, idx) => (
          <div key={p.id} className="relative shrink-0">
            {/* Floating reactions for this participant */}
            {floatingReactions
              .filter(r => r.participantId === p.id)
              .map(r => (
                <FloatingReactionBubble key={r.id} emoji={r.emoji} x={50} />
              ))}
            <ParticipantAvatar
              participant={p}
              emotion={emotions[p.id] ?? "neutral"}
              isPulsing={pulsingId === p.id}
            />
          </div>
        ))}

        {participants.length === 0 && (
          <div className="flex items-center gap-3 opacity-30">
            {[0, 1, 2].map(i => (
              <div key={i} className="w-12 h-12 rounded-full bg-white/10 border border-white/10" />
            ))}
          </div>
        )}
      </div>

      {/* Table / stage visual */}
      <div className="absolute bottom-0 inset-x-0">
        <div className={`mx-6 h-6 rounded-t-xl ${sceneConf.tableColor} border-t border-white/10`} />
        <div className={`h-8 ${sceneConf.floorColor} border-t border-white/5`} />
      </div>
    </div>
  );
}

// ─── Score ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? "#22c55e" : score >= 60 ? "#FF4D2E" : "#ef4444";
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1.2s ease" }} />
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize={size / 4} fontWeight="800"
        style={{ transform: `rotate(90deg)`, transformOrigin: `${size / 2}px ${size / 2}px` }}>
        {score}
      </text>
    </svg>
  );
}

// ─── Score panel ──────────────────────────────────────────────────────────────

function ScorePanel({ scores, scenarioTitle, onRestart }: {
  scores: ScoreBreakdown; scenarioTitle: string; onRestart: () => void;
}) {
  const SCORE_LABELS: Record<string, string> = {
    fluency: "Fluency", structure: "Structure", persuasion: "Persuasion",
    confidence: "Confidence", engagement: "Engagement", adaptability: "Adaptability",
  };
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col items-center gap-3 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Arena Score · {scenarioTitle}</p>
        <ScoreRing score={scores.overall} size={140} />
        <p className="text-sm text-center text-muted-foreground/80 max-w-sm leading-relaxed">{scores.overallFeedback}</p>
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">6-Dimension Breakdown</p>
        <div className="grid grid-cols-2 gap-2.5">
          {Object.entries(scores.breakdown).map(([key, val]) => (
            <div key={key} className="bg-card border border-border rounded-xl p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium">{SCORE_LABELS[key] ?? key}</span>
                <span className={`text-sm font-bold ${val >= 80 ? "text-green-500" : val >= 60 ? "text-primary" : "text-red-400"}`}>{val}</span>
              </div>
              <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${val >= 80 ? "bg-green-500" : val >= 60 ? "bg-primary" : "bg-red-400"}`}
                  style={{ width: `${val}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 bg-green-500/5 border border-green-500/20 rounded-xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-green-500">Strengths</p>
          {scores.strengths.map((s, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              <CheckCircle2 className="w-3 h-3 text-green-500 mt-0.5 shrink-0" />
              <span className="text-foreground/80">{s}</span>
            </div>
          ))}
        </div>
        <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-red-400">To Improve</p>
          {scores.weaknesses.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              <AlertTriangle className="w-3 h-3 text-red-400 mt-0.5 shrink-0" />
              <span className="text-foreground/80">{w}</span>
            </div>
          ))}
        </div>
      </div>

      {scores.keyMoments?.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Moments</p>
          <div className="space-y-2">
            {scores.keyMoments.map((m, i) => (
              <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs ${
                m.impact === "positive" ? "bg-green-500/5 border-green-500/20" : "bg-red-500/5 border-red-500/20"
              }`}>
                <span className={`font-mono text-[11px] px-1.5 py-0.5 rounded shrink-0 ${m.impact === "positive" ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-400"}`}>
                  #{m.exchange}
                </span>
                <span className="text-foreground/80">{m.observation}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-start gap-3">
        <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-semibold text-primary mb-0.5">Next Focus</p>
          <p className="text-sm text-foreground/80">{scores.nextFocus}</p>
        </div>
      </div>

      <Button variant="outline" className="w-full h-11" onClick={onRestart}>
        <RotateCcw className="w-3.5 h-3.5 mr-2" /> Try Another Arena
      </Button>
    </div>
  );
}

// ─── Pressure bar ─────────────────────────────────────────────────────────────

function PressureBar({ elapsed, exchangeCount, maxExchanges }: {
  elapsed: number; exchangeCount: number; maxExchanges: number;
}) {
  const progress = Math.min(100, (exchangeCount / maxExchanges) * 100);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const pressureColor = progress < 40 ? "bg-green-500" : progress < 70 ? "bg-amber-400" : "bg-red-500";
  const pressureLabel = progress < 40 ? "Low Pressure" : progress < 70 ? "Building Pressure" : "High Pressure";

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-card/80 border-x border-b border-border rounded-b-xl">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
        <Timer className="w-3 h-3" />
        <span className="font-mono">{mins}:{String(secs).padStart(2, "0")}</span>
      </div>
      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${pressureColor}`}
          style={{ width: `${progress}%` }} />
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${
          progress < 40 ? "text-green-500" : progress < 70 ? "text-amber-400" : "text-red-500"
        }`}>{pressureLabel}</span>
        <span className="text-[11px] text-muted-foreground/80 font-mono">
          {exchangeCount}/{maxExchanges}
        </span>
      </div>
    </div>
  );
}

// ─── Audio waveform bars ──────────────────────────────────────────────────────

function WaveformBars({ active, color = "#FF4D2E" }: { active: boolean; color?: string }) {
  const heights = [0.5, 0.9, 1.2, 0.7, 1.4, 0.8, 1.1, 0.6, 1.3, 0.75];
  return (
    <div className="flex items-end gap-[2px] h-5">
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-[3px] rounded-full transition-all duration-150"
          style={{
            height: active ? `${Math.round(h * 16)}px` : "3px",
            background: active ? color : "#3f3f46",
            animation: active ? `soundWave 0.5s ease-in-out infinite alternate` : "none",
            animationDelay: `${i * 0.05}s`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Session view ─────────────────────────────────────────────────────────────

function ArenaSession({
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
  const endRef = useRef<HTMLDivElement>(null);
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

  // Auto-scroll
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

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
        emoji: EMOTION_CONFIG[r.emotion as EmotionState]?.emoji ?? "😐",
        participantId: r.id,
        x: 50,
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

  return (
    <div className="flex gap-4 h-[calc(100dvh-180px)] min-h-[560px]">
      {/* ── Main column ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Environment */}
        <ArenaEnvironment
          scene={config.scene}
          participants={config.participants}
          emotions={emotions}
          pulsingId={envPulsingId}
          floatingReactions={floatingReactions}
        />

        {/* Live audio status bar */}
        <div className="flex items-center justify-between px-4 py-2 bg-card/80 border-x border-t border-border">
          <div className="flex items-center gap-3 min-w-0">
            {isSpeaking && speakingParticipant ? (
              <>
                <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: speakingParticipant.color }} />
                <span className="text-xs font-semibold truncate" style={{ color: speakingParticipant.color }}>
                  {speakingParticipant.name}
                </span>
                <WaveformBars active color={speakingParticipant.color} />
              </>
            ) : isRecording ? (
              <>
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-semibold text-red-400">Recording…</span>
                <WaveformBars active color="#ef4444" />
                {/* Live level bar */}
                <div className="w-16 h-1.5 bg-border rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full transition-all duration-75"
                    style={{ width: `${audioLevel}%` }} />
                </div>
              </>
            ) : isTranscribing ? (
              <>
                <Activity className="w-3 h-3 animate-spin text-secondary" />
                <span className="text-xs text-secondary">Transcribing…</span>
              </>
            ) : sending ? (
              <>
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30 animate-pulse" />
                <span className="text-xs text-muted-foreground/80">Thinking…</span>
              </>
            ) : (
              <>
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/20" />
                <span className="text-xs text-muted-foreground/80">
                  {audioReady ? "Ready — speak or type" : "Click mic to enable audio"}
                </span>
              </>
            )}
          </div>

          {/* Audio toggles */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => { setAmbientEnabled(v => !v); initAudio(); }}
              title="Toggle ambient sound"
              className={`flex items-center gap-1 px-2 py-1 rounded-full border text-[11px] font-medium transition-all ${
                ambientEnabled
                  ? "border-primary/30 text-primary bg-primary/5"
                  : "border-border text-muted-foreground/80"
              }`}
            >
              {ambientEnabled ? <Volume2 className="w-2.5 h-2.5" /> : <VolumeX className="w-2.5 h-2.5" />}
              Ambient
            </button>
            <button
              onClick={() => { setTtsEnabled(v => !v); if (ttsEnabled) cancelCurrentAudio(); }}
              title="Toggle character voices"
              className={`flex items-center gap-1 px-2 py-1 rounded-full border text-[11px] font-medium transition-all ${
                ttsEnabled
                  ? "border-secondary/30 text-secondary bg-secondary/5"
                  : "border-border text-muted-foreground/80"
              }`}
            >
              {ttsEnabled ? <Volume2 className="w-2.5 h-2.5" /> : <VolumeX className="w-2.5 h-2.5" />}
              Voices
            </button>
          </div>
        </div>

        {/* Pressure bar */}
        <PressureBar elapsed={elapsed} exchangeCount={userCount} maxExchanges={MAX_EXCHANGES} />

        {/* Transcript */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background border-x border-border mt-3 rounded-t-xl">
          {messages.map((m, i) => {
            const isAI = m.role === "assistant";
            return (
              <div key={i} className={`flex gap-3 ${isAI ? "" : "flex-row-reverse"}`}>
                {isAI && (
                  <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
                    <Swords className="w-3.5 h-3.5 text-primary" />
                  </div>
                )}
                <div className={`max-w-[78%] space-y-1 ${isAI ? "" : "items-end flex flex-col"}`}>
                  {isAI && m.stageDirection && (
                    <p className="text-[11px] text-muted-foreground/80 italic px-1">
                      [{m.stageDirection}]
                    </p>
                  )}
                  <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    isAI
                      ? "bg-card border border-border rounded-tl-sm text-foreground/90"
                      : "bg-primary text-primary-foreground rounded-tr-sm"
                  }`}>
                    {isAI ? (m.body ?? m.content) : m.content}
                  </div>
                  {!isAI && (
                    <p className="text-[11px] text-muted-foreground/80 px-1">You</p>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <Swords className="w-3.5 h-3.5 text-primary" />
              </div>
              <div className="px-3.5 py-2.5 bg-card border border-border rounded-2xl rounded-tl-sm">
                <div className="flex gap-1">
                  {[0, 1, 2].map(j => (
                    <div key={j} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce"
                      style={{ animationDelay: `${j * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {isDone && !scoring && (
            <div className="flex justify-center py-2">
              <div className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-xs text-primary font-semibold">
                Session complete — get your performance score
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* ── Input area ── */}
        <div className="p-3 bg-card border border-border rounded-b-xl">
          {!isDone ? (
            <div className="flex items-start gap-3">
              {/* Mic button */}
              <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
                <button
                  onClick={() => {
                    if (isRecording) void stopRecording();
                    else void startRecording();
                  }}
                  disabled={sending || isTranscribing}
                  className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 select-none ${
                    isRecording
                      ? "bg-red-500 shadow-lg shadow-red-500/40 scale-110"
                      : isTranscribing
                      ? "bg-secondary/20 border border-secondary/30 opacity-70"
                      : "bg-primary/10 border border-primary/30 hover:bg-primary/20 hover:scale-105 active:scale-95"
                  }`}
                  style={isRecording ? {
                    boxShadow: `0 0 0 ${Math.round(4 + audioLevel / 8)}px rgba(239,68,68,${0.08 + audioLevel / 600})`,
                  } : {}}
                >
                  {isTranscribing ? (
                    <Activity className="w-5 h-5 text-secondary animate-spin" />
                  ) : isRecording ? (
                    <MicOff className="w-5 h-5 text-white" />
                  ) : (
                    <Mic className="w-5 h-5 text-primary" />
                  )}
                </button>
                <span className="text-[11px] text-center text-muted-foreground/80 leading-tight max-w-[56px]">
                  {isRecording ? "Tap to stop" : isTranscribing ? "Processing…" : "Tap to speak"}
                </span>
              </div>

              {/* Text input */}
              <div className="flex-1 space-y-2">
                <Textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendTyped(); }
                  }}
                  placeholder="Or type your response… (Enter to send)"
                  disabled={isDone || sending || isRecording || isTranscribing}
                  className="min-h-[64px] max-h-[110px] resize-none bg-background border-border text-sm"
                  rows={2}
                />
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground/80">
                    {audioReady ? "🎙 Audio enabled" : "Click mic to enable audio"}
                  </p>
                  <Button
                    size="sm" className="h-8 gap-1.5 text-xs"
                    onClick={sendTyped}
                    disabled={!input.trim() || sending || isRecording || isTranscribing}
                  >
                    <Send className="w-3 h-3" /> Send
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Session complete</p>
              <Button size="sm" className="h-9 gap-1.5 text-sm" onClick={() => void handleScore()} disabled={scoring}>
                {scoring
                  ? <><Activity className="w-3.5 h-3.5 animate-spin" /> Scoring…</>
                  : <><Trophy className="w-3.5 h-3.5" /> Get Score</>}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── Right sidebar ── */}
      <div className="hidden w-52 shrink-0 space-y-3 lg:block">
        {/* Participant list with voice labels */}
        <div className="bg-card border border-border rounded-xl p-3 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Participants</p>
          {config.participants.map((p, idx) => {
            const em = emotions[p.id] ?? "neutral";
            const emConf = EMOTION_CONFIG[em];
            const isSpeakingNow = speakingParticipantIdx === idx;
            return (
              <div key={p.id} className={`flex items-center gap-2 p-1.5 rounded-lg transition-all duration-300 ${
                isSpeakingNow ? "bg-primary/5 border border-primary/20" : ""
              }`}>
                <div className="relative shrink-0">
                  <div className={`w-2 h-2 rounded-full ring-1 ${emConf.ring} transition-all duration-500`}
                    style={{ background: p.color }} />
                  {isSpeakingNow && (
                    <div className="absolute -inset-1 rounded-full animate-ping opacity-40"
                      style={{ background: p.color }} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{p.name}</p>
                  <p className={`text-[11px] transition-colors duration-500 ${isSpeakingNow ? "text-primary" : emConf.text}`}>
                    {isSpeakingNow ? "Speaking…" : emConf.label}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {isSpeakingNow && <WaveformBars active color={p.color} />}
                  {!isSpeakingNow && <span className="text-xs">{emConf.emoji}</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Reaction key */}
        <div className="bg-card border border-border rounded-xl p-3 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Reactions</p>
          {(["engaged", "nodding", "skeptical", "confused", "impressed", "hostile"] as EmotionState[]).map(em => {
            const conf = EMOTION_CONFIG[em];
            return (
              <div key={em} className="flex items-center gap-2">
                <span className="text-sm">{conf.emoji}</span>
                <span className={`text-[11px] ${conf.text}`}>{conf.label}</span>
              </div>
            );
          })}
        </div>

        {/* Tips */}
        <div className="bg-card border border-border rounded-xl p-3 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Tips</p>
          {[
            "Be specific, not vague",
            "Acknowledge before rebutting",
            "Use data to persuade",
            "Stay composed under fire",
            "Mirror their energy level",
          ].map((tip, i) => (
            <p key={i} className="text-[11px] text-muted-foreground/70 flex gap-1.5">
              <ChevronRight className="w-2.5 h-2.5 text-primary mt-0.5 shrink-0" />{tip}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Custom scenario builder ───────────────────────────────────────────────────

function CustomScenarioBuilder({ onStart }: { onStart: (config: Partial<SessionConfig> & { customPrompt: string }) => void }) {
  const [prompt, setPrompt] = useState("");
  const EXAMPLES = [
    "I want to practice a keynote speech at a major tech conference",
    "I need to prepare for a board meeting with frustrated investors",
    "Simulate a media interview where I'm defending a controversial decision",
    "I want to practice negotiating a partnership deal with a reluctant partner",
    "Help me prepare for a difficult conversation telling my team about layoffs",
    "Simulate a panel discussion on AI ethics where I'm challenged by experts",
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full text-xs text-primary font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> AI-Generated Environment
        </div>
        <h2 className="text-2xl font-bold">Design Your Scenario</h2>
        <p className="text-muted-foreground text-sm">Describe any communication challenge. The Arena generates a matching environment, participants, and pressure.</p>
      </div>

      <div className="space-y-3">
        <Textarea
          placeholder="Describe your scenario in detail… e.g. 'I want to practice pitching my startup to skeptical investors at a Demo Day event. There are 5 VCs in the room, one of whom is known for being brutally direct.'"
          className="min-h-[120px] resize-none bg-card border-border text-sm"
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
        />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Try an example</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map(ex => (
              <button key={ex} onClick={() => setPrompt(ex)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-muted border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all text-left">
                {ex}
              </button>
            ))}
          </div>
        </div>
        <Button className="w-full h-12 text-base font-semibold gap-2" disabled={!prompt.trim()}
          onClick={() => onStart({ customPrompt: prompt, arenaType: "custom", subScenario: "Custom", scenarioContext: "", scene: "office", participants: [] })}>
          <Sparkles className="w-4 h-4" /> Generate & Enter Arena
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-2">
        {[
          { icon: Zap, label: "AI-matched environment", desc: "Scene, setting, and participants chosen for your scenario" },
          { icon: Users, label: "Realistic characters", desc: "Named participants with distinct personalities and agendas" },
          { icon: BarChart3, label: "Full scoring", desc: "6-dimension performance analysis after the session" },
        ].map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 bg-card border border-border rounded-xl space-y-1.5">
            <Icon className="w-4 h-4 text-primary" />
            <p className="text-xs font-semibold">{label}</p>
            <p className="text-[11px] text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Sub-scenario panel ───────────────────────────────────────────────────────

function SubScenarioPanel({ category, onSelect, onBack }: {
  category: ArenaCategory;
  onSelect: (sub: SubScenario) => void;
  onBack: () => void;
}) {
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-200">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
          <ChevronDown className="w-4 h-4 rotate-90" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-2xl">{category.icon}</span>
          <div>
            <h2 className="text-xl font-bold">{category.label}</h2>
            <p className="text-sm text-muted-foreground">{category.description}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {category.subScenarios.map(sub => {
          const diff = DIFFICULTY_CONFIG[sub.difficulty];
          const sceneConf = SCENE_CONFIGS[sub.scene as keyof typeof SCENE_CONFIGS] ?? SCENE_CONFIGS.office;
          return (
            <div key={sub.id}
              className="group cursor-pointer border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-200 bg-card"
              onClick={() => onSelect(sub)}>
              {/* Scene preview strip */}
              <div className={`h-2 bg-gradient-to-r ${sceneConf.bg}`}
                style={{ background: `linear-gradient(to right, ${sceneConf.lightColor}40, transparent)` }} />
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base group-hover:text-primary transition-colors">{sub.label}</h3>
                  <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border shrink-0 ${diff.color}`}>
                    {diff.label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{sub.description}</p>

                {/* Participant previews */}
                <div className="flex items-center gap-1.5">
                  {sub.participants.slice(0, 4).map(p => (
                    <div key={p.id} className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border border-border"
                      style={{ background: `${p.color}22`, color: p.color, borderColor: `${p.color}40` }}>
                      {p.initials}
                    </div>
                  ))}
                  {sub.participants.length > 4 && (
                    <span className="text-[11px] text-muted-foreground">+{sub.participants.length - 4}</span>
                  )}
                  <span className="ml-auto text-[11px] text-muted-foreground flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />{sub.duration}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Eye className="w-2.5 h-2.5" /> {sceneConf.label}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-primary font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    Enter Arena <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Briefing screen ──────────────────────────────────────────────────────────

function BriefingScreen({ sub, category, onStart, onBack, starting }: {
  sub: SubScenario; category: ArenaCategory;
  onStart: () => void; onBack: () => void; starting: boolean;
}) {
  const diff = DIFFICULTY_CONFIG[sub.difficulty];
  const sceneConf = SCENE_CONFIGS[sub.scene as keyof typeof SCENE_CONFIGS] ?? SCENE_CONFIGS.office;

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-200 py-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-lg hover:bg-muted text-muted-foreground">
          <ChevronDown className="w-4 h-4 rotate-90" />
        </button>
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <span className="text-base">{category.icon}</span>
          <span>{category.label}</span> <ChevronRight className="w-3 h-3" /> <span className="text-foreground">{sub.label}</span>
        </div>
      </div>

      {/* Scene preview */}
      <div className={`relative h-36 rounded-2xl overflow-hidden bg-gradient-to-b ${sceneConf.bg}`}>
        <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 50% 0%, ${sceneConf.lightColor}25 0%, transparent 60%)` }} />
        <div className="absolute bottom-0 inset-x-0">
          <div className={`mx-6 h-5 rounded-t-xl ${sceneConf.tableColor} border-t border-white/10`} />
          <div className={`h-6 ${sceneConf.floorColor}`} />
        </div>
        <div className="absolute inset-x-0 top-6 flex justify-center gap-4">
          {sub.participants.slice(0, 5).map(p => (
            <div key={p.id} className="flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-xs font-bold"
                style={{ background: `${p.color}30`, color: p.color }}>
                {p.initials}
              </div>
              <span className="text-[11px] text-white/40 truncate max-w-[40px]">{p.name.split(" ")[0]}</span>
            </div>
          ))}
        </div>
        <div className="absolute top-3 left-4">
          <span className="text-[11px] font-semibold text-white/40 uppercase tracking-widest">{sceneConf.label}</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold">{sub.label}</h2>
          <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border ${diff.color}`}>
            {diff.label}
          </span>
        </div>
        <p className="text-muted-foreground">{sub.description}</p>
      </div>

      {/* Participants */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">Who You'll Face</p>
        <div className="space-y-2">
          {sub.participants.map(p => (
            <div key={p.id} className="flex items-center gap-3 p-2.5 bg-card border border-border rounded-xl">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                style={{ background: `${p.color}20`, color: p.color }}>
                {p.initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">{p.name}</p>
                <p className="text-[11px] text-muted-foreground capitalize">{p.role} · {p.personality}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {sub.duration}</span>
        <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {sceneConf.label}</span>
        <span className="flex items-center gap-1"><BarChart3 className="w-3 h-3" /> 6-dimension scoring</span>
      </div>

      <Button className="w-full h-13 text-base font-bold gap-2" onClick={onStart} disabled={starting}>
        {starting
          ? <><Activity className="w-4 h-4 animate-spin" /> Generating scenario…</>
          : <><Swords className="w-4 h-4" /> Enter Arena</>}
      </Button>
    </div>
  );
}

// ─── Arena Library ────────────────────────────────────────────────────────────

function ArenaLibrary({ onSelectCategory, onCustom }: {
  onSelectCategory: (cat: ArenaCategory) => void;
  onCustom: () => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = ARENA_CATEGORIES.filter(c =>
    search === "" ||
    c.label.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase())
  );
  const regularArenas = filtered.filter(c => c.id !== "custom");
  const customArena = ARENA_CATEGORIES.find(c => c.id === "custom")!;

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search 25 arenas…" value={search} onChange={e => setSearch(e.target.value)}
          className="pl-10 bg-card border-border h-11" />
        {search && (
          <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Custom scenario CTA */}
      {!search && (
        <div
          className="relative cursor-pointer group border border-primary/30 rounded-2xl p-5 overflow-hidden bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10 transition-all duration-200"
          onClick={onCustom}
        >
          <div className="absolute right-4 top-4 text-5xl opacity-20 group-hover:opacity-30 transition-opacity">🔮</div>
          <div className="space-y-1.5 relative">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary/70">MOST POWERFUL</span>
            </div>
            <h3 className="text-lg font-bold">Custom Scenario Generator</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Describe any scenario in plain English. AI generates the full environment, characters, and pressure.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="w-4 h-4" /> Build My Scenario <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {regularArenas.map(cat => (
          <div key={cat.id}
            className={`group cursor-pointer border rounded-xl p-4 transition-all duration-200 hover:shadow-md bg-card ${cat.borderColor} hover:border-opacity-60`}
            onClick={() => onSelectCategory(cat)}>
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <span className="text-2xl">{cat.icon}</span>
                <span className={`text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${cat.bgColor} ${cat.color} border ${cat.borderColor}`}>
                  {cat.subScenarios.length}
                </span>
              </div>
              <div>
                <h3 className={`font-bold text-sm group-hover:${cat.color} transition-colors`}>{cat.label}</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{cat.description}</p>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                {cat.subScenarios.slice(0, 2).map(s => (
                  <span key={s.id} className="truncate">{s.label.split(" ")[0]}</span>
                )).reduce((acc, el, i) => i === 0 ? [el] : [...acc, <span key={`sep-${i}`} className="opacity-40">·</span>, el], [] as React.ReactNode[])}
                {cat.subScenarios.length > 2 && <span className="opacity-50">+{cat.subScenarios.length - 2}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Swords className="w-8 h-8 mx-auto mb-3 opacity-20" />
          <p>No arenas match "{search}"</p>
          <button onClick={() => setSearch("")} className="text-primary text-sm mt-2 hover:underline">Clear search</button>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Arena() {
  const [phase, setPhase] = useState<Phase>("library");
  const [selectedCategory, setSelectedCategory] = useState<ArenaCategory | null>(null);
  const [selectedSub, setSelectedSub] = useState<SubScenario | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionConfig, setSessionConfig] = useState<SessionConfig | null>(null);
  const [opening, setOpening] = useState("");
  const [scores, setScores] = useState<ScoreBreakdown | null>(null);
  const [starting, setStarting] = useState(false);
  const qc = useQueryClient();

  const { data: pastSessions = [] } = useQuery<PastSession[]>({
    queryKey: ["arena-sessions"],
    queryFn: async () => { const r = await apiFetch("/api/arena/sessions"); return r.json() as Promise<PastSession[]>; },
  });

  const startSession = async (config: SessionConfig) => {
    setStarting(true);
    try {
      const body: Record<string, unknown> = {
        arenaType: config.arenaType,
        subScenario: config.subScenario,
        scenarioContext: config.scenarioContext,
        scene: config.scene,
        participants: config.participants,
      };
      if (config.customPrompt) body.customPrompt = config.customPrompt;

      const r = await apiFetch("/api/arena/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        const data = await r.json() as { sessionId: number; opening: string; scene?: string; participants?: Participant[] };
        setSessionId(data.sessionId);
        const finalConfig: SessionConfig = {
          ...config,
          scene: data.scene ?? config.scene,
          participants: data.participants ?? config.participants,
        };
        setSessionConfig(finalConfig);
        setOpening(data.opening);
        setPhase("session");
        void qc.invalidateQueries({ queryKey: ["arena-sessions"] });
      }
    } finally { setStarting(false); }
  };

  const reset = () => {
    setPhase("library");
    setSelectedCategory(null);
    setSelectedSub(null);
    setSessionId(null);
    setSessionConfig(null);
    setOpening("");
    setScores(null);
  };

  // ── Session ──
  if (phase === "session" && sessionId && sessionConfig) {
    return (
      <div className="space-y-4 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Swords className="w-4 h-4 text-primary" /> {sessionConfig.subScenario || sessionConfig.arenaType}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">{sessionConfig.arenaType} · Stay in character. You are being evaluated.</p>
          </div>
          <button onClick={reset} className="text-xs text-muted-foreground hover:text-foreground underline">Exit Arena</button>
        </div>
        <ArenaSession
          sessionId={sessionId}
          config={sessionConfig}
          opening={opening}
          onComplete={s => { setScores(s); setPhase("score"); }}
        />
      </div>
    );
  }

  // ── Score ──
  if (phase === "score" && scores && sessionConfig) {
    return (
      <div className="pb-8 max-w-xl mx-auto space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full text-xs text-primary font-semibold mb-3">
            <Trophy className="w-3.5 h-3.5" /> Session Complete
          </div>
          <h1 className="text-2xl font-bold">{sessionConfig.subScenario || sessionConfig.arenaType}</h1>
          <p className="text-muted-foreground text-sm mt-1">Performance Report</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-6">
          <ScorePanel scores={scores} scenarioTitle={sessionConfig.subScenario} onRestart={reset} />
        </div>
      </div>
    );
  }

  // ── Briefing ──
  if (phase === "briefing" && selectedSub && selectedCategory) {
    return (
      <div className="pb-8">
        <BriefingScreen
          sub={selectedSub}
          category={selectedCategory}
          starting={starting}
          onBack={() => setPhase("subscenario")}
          onStart={() => void startSession({
            arenaType: selectedCategory.label,
            subScenario: selectedSub.label,
            scenarioContext: selectedSub.systemPromptHint,
            scene: selectedSub.scene,
            participants: selectedSub.participants,
          })}
        />
      </div>
    );
  }

  // ── Sub-scenario select ──
  if (phase === "subscenario" && selectedCategory) {
    return (
      <div className="pb-8">
        <SubScenarioPanel
          category={selectedCategory}
          onBack={() => { setPhase("library"); setSelectedCategory(null); }}
          onSelect={sub => { setSelectedSub(sub); setPhase("briefing"); }}
        />
      </div>
    );
  }

  // ── Custom ──
  if (phase === "custom") {
    return (
      <div className="pb-8">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setPhase("library")} className="p-2 rounded-lg hover:bg-muted text-muted-foreground">
            <ChevronDown className="w-4 h-4 rotate-90" />
          </button>
          <h1 className="text-xl font-bold">Custom Scenario</h1>
        </div>
        <CustomScenarioBuilder
          onStart={cfg => void startSession({
            arenaType: cfg.arenaType ?? "Custom",
            subScenario: cfg.subScenario ?? "Custom",
            scenarioContext: cfg.scenarioContext ?? "",
            scene: cfg.scene ?? "office",
            participants: cfg.participants ?? [],
            customPrompt: cfg.customPrompt,
          })}
        />
        {starting && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-card border border-border rounded-2xl p-8 flex flex-col items-center gap-4">
              <Activity className="w-8 h-8 text-primary animate-spin" />
              <p className="font-semibold">Generating your scenario…</p>
              <p className="text-sm text-muted-foreground">Creating environment, participants, and pressure</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Library ──
  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Arena"
        description="25 rooms with people who push back: panels, courtrooms, investor pitches. Stay in character and get scored on six skills."
      />

      <ArenaLibrary
        onSelectCategory={cat => { setSelectedCategory(cat); setPhase("subscenario"); }}
        onCustom={() => setPhase("custom")}
      />

      {/* Past sessions */}
      {pastSessions.length > 0 && (
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" /> Recent Sessions
          </p>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {pastSessions.slice(0, 6).map(s => {
              const cat = ARENA_CATEGORIES.find(c => c.label === s.arenaType || c.id === s.arenaType);
              const overall = s.scores?.overall;
              return (
                <div key={s.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base shrink-0">{cat?.icon ?? "🎯"}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{s.scenarioTitle}</p>
                        <p className="text-[11px] text-muted-foreground">{s.arenaType}</p>
                      </div>
                    </div>
                    {overall !== undefined && (
                      <span className={`text-lg font-bold shrink-0 ${overall >= 80 ? "text-green-500" : overall >= 60 ? "text-primary" : "text-red-400"}`}>
                        {overall}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    {s.scores ? Object.entries(s.scores.breakdown).map(([k, v]) => (
                      <div key={k} title={k} className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                        <div className={`h-full rounded-full ${v >= 80 ? "bg-green-500" : v >= 60 ? "bg-primary" : "bg-red-400"}`}
                          style={{ width: `${v}%` }} />
                      </div>
                    )) : <div className="text-[11px] text-muted-foreground/80">Not yet scored</div>}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><Users className="w-2.5 h-2.5" />{s.messageCount} exchanges</span>
                    <span className="flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{new Date(s.createdAt).toLocaleDateString()}</span>
                    {s.isCompleted && <span className="text-green-500 flex items-center gap-1"><CheckCircle2 className="w-2.5 h-2.5" />Scored</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
