import { apiFetch } from "@/lib/api";
import { useState, useCallback, useRef, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PDFViewerPanel } from "@/pages/library/PDFViewerPanel";
import {
  Eye, Layers, Mic, Play, Pause, Hash, Tag, MessageSquare, CheckCircle,
  Clock, ChevronLeft, ChevronRight, X, Plus, Trash2, Sparkles, Info,
  Loader2, FileText, Zap, ArrowRight, Telescope, StickyNote, RotateCcw,
  Brain, MessageCircle, Network, Link2, Scale, Palette, Gem, Send,
  AlertCircle, Star, RefreshCw, Shuffle, Quote,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Layer = "raw" | "patterns" | "phrases" | "structures" | "tone";

type MinedItem = {
  id: number; sessionId: number; type: string; name: string; content: string;
  explanation: string; formula: string; examples: string[];
  practicePrompt: string; timestampSeconds: number | null;
  vaultItemId: number | null; isAutoDetected: boolean;
  category: string; secondaryTags: string[]; createdAt: string;
};

type Note = {
  id: number; sessionId: number; content: string;
  timestampSeconds: number | null; createdAt: string;
};

type ObservatoryConcept = {
  id: number; sessionId: number; name: string; definition: string;
  examples: string[]; connections: string[]; practiceQuestions: string[]; createdAt: string;
};

type AutoHighlight = { text: string; type: string; reason: string };

type ObservatorySession = {
  id: number; title: string; description: string;
  sourceType: "video" | "audio" | "text" | "file";
  sourceUrl: string | null; sourceText: string | null; sourceFileName: string | null;
  activeLayer: Layer; status: "active" | "completed" | "archived";
  minedItems: MinedItem[]; notes: Note[];
  minedCount: number; notesCount: number;
  createdAt: string; updatedAt: string;
};

// ─── Config ───────────────────────────────────────────────────────────────────

const ITEM_TYPE_CONFIG: Record<string, {
  label: string; icon: React.ComponentType<{ className?: string }>;
  bg: string; color: string; border: string; accent: string;
}> = {
  pattern: { label: "Pattern", icon: Sparkles, bg: "bg-primary/10", color: "text-primary", border: "border-primary/20", accent: "bg-primary" },
  phrase: { label: "Phrase", icon: MessageSquare, bg: "bg-blue-500/10", color: "text-blue-400", border: "border-blue-500/20", accent: "bg-blue-500" },
  connector: { label: "Connector", icon: Link2, bg: "bg-green-500/10", color: "text-green-400", border: "border-green-500/20", accent: "bg-green-500" },
  structure: { label: "Structure", icon: Hash, bg: "bg-purple-500/10", color: "text-purple-400", border: "border-purple-500/20", accent: "bg-purple-500" },
  tone_shift: { label: "Tone Shift", icon: Shuffle, bg: "bg-amber-500/10", color: "text-amber-400", border: "border-amber-500/20", accent: "bg-amber-500" },
  vocabulary: { label: "Vocabulary", icon: Tag, bg: "bg-teal-500/10", color: "text-teal-400", border: "border-teal-500/20", accent: "bg-teal-500" },
  template: { label: "Template", icon: FileText, bg: "bg-pink-500/10", color: "text-pink-400", border: "border-pink-500/20", accent: "bg-pink-500" },
};

const LAYERS: Array<{ id: Layer; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "raw", label: "Raw", icon: Eye },
  { id: "patterns", label: "Patterns", icon: Tag },
  { id: "phrases", label: "Phrases", icon: MessageSquare },
  { id: "structures", label: "Structure", icon: Hash },
  { id: "tone", label: "Tone", icon: Shuffle },
];

const LAB_TABS = [
  { id: "mining" as const, label: "Mine", icon: Sparkles, color: "text-primary" },
  { id: "notes" as const, label: "Notes", icon: StickyNote, color: "text-foreground" },
  { id: "observation" as const, label: "Observe", icon: Eye, color: "text-blue-400" },
  { id: "reflection" as const, label: "Reflect", icon: Brain, color: "text-purple-400" },
  { id: "socratic" as const, label: "Socratic", icon: MessageCircle, color: "text-orange-400" },
  { id: "concept" as const, label: "Concept", icon: Network, color: "text-teal-400" },
  { id: "connection" as const, label: "Connect", icon: Link2, color: "text-green-400" },
  { id: "challenge" as const, label: "Challenge", icon: Zap, color: "text-yellow-400" },
  { id: "reconstruction" as const, label: "Rebuild", icon: RotateCcw, color: "text-red-400" },
  { id: "debate" as const, label: "Debate", icon: Scale, color: "text-violet-400" },
  { id: "creation" as const, label: "Create", icon: Palette, color: "text-pink-400" },
  { id: "wisdom" as const, label: "Wisdom", icon: Gem, color: "text-amber-400" },
] as const;

type RightTab = typeof LAB_TABS[number]["id"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTimestamp(s: number | null): string {
  if (s == null) return "";
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
}

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
  return m ? m[1] : null;
}

async function postLab(sessionId: number, lab: string, body: object): Promise<Response> {
  return apiFetch(`/api/observatory/sessions/${sessionId}/labs/${lab}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useSession(id: number) {
  return useQuery<ObservatorySession>({
    queryKey: ["observatory-session", id],
    queryFn: async () => {
      const r = await apiFetch(`/api/observatory/sessions/${id}`);
      if (!r.ok) throw new Error("Session not found");
      return r.json() as Promise<ObservatorySession>;
    },
    refetchOnWindowFocus: false,
  });
}

// ─── SelectionMineBar ─────────────────────────────────────────────────────────

function SelectionMineBar({ selectedText, onMine, onDismiss, isMining, position }: {
  selectedText: string; onMine: (t: string) => void; onDismiss: () => void;
  isMining: boolean; position: { x: number; y: number } | null;
}) {
  if (!selectedText || !position) return null;
  return (
    <div className="fixed z-50 animate-in fade-in-0 zoom-in-95 duration-150"
      style={{ left: Math.min(position.x, window.innerWidth - 260), top: position.y - 52 }}>
      <div className="flex items-center gap-2 bg-card border border-primary/30 shadow-xl shadow-black/30 rounded-xl px-3 py-2">
        <span className="text-xs text-muted-foreground max-w-[140px] truncate">"{selectedText.slice(0, 40)}"</span>
        <button onClick={() => onMine(selectedText)} disabled={isMining}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60">
          {isMining ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}Mine this
        </button>
        <button onClick={onDismiss} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  );
}

// ─── TextViewer ───────────────────────────────────────────────────────────────

function TextViewer({ text, autoHighlights, layer, minedItems, onSelectionChange }: {
  text: string; autoHighlights: AutoHighlight[]; layer: Layer;
  minedItems: MinedItem[]; onSelectionChange: (t: string, pos: { x: number; y: number } | null) => void;
}) {
  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection();
    const selected = sel?.toString().trim() ?? "";
    if (selected.length > 5) {
      const range = sel?.getRangeAt(0);
      const rect = range?.getBoundingClientRect();
      if (rect) onSelectionChange(selected, { x: rect.left + rect.width / 2, y: rect.top });
    } else { onSelectionChange("", null); }
  }, [onSelectionChange]);

  const getHighlightedText = (): React.ReactNode => {
    if (layer === "raw") return <span>{text}</span>;
    const highlights: Array<{ start: number; end: number; type: string; label: string }> = [];
    for (const item of minedItems) {
      const idx = text.toLowerCase().indexOf(item.content.toLowerCase().slice(0, 40));
      if (idx !== -1) highlights.push({ start: idx, end: idx + item.content.length, type: item.type, label: item.name });
    }
    for (const h of autoHighlights) {
      if ((layer === "patterns" && h.type === "pattern") ||
        (layer === "phrases" && (h.type === "phrase" || h.type === "connector")) ||
        (layer === "structures" && h.type === "structure") ||
        (layer === "tone" && h.type === "tone_shift")) {
        const idx = text.indexOf(h.text);
        if (idx !== -1) highlights.push({ start: idx, end: idx + h.text.length, type: h.type, label: h.reason });
      }
    }
    if (highlights.length === 0) return <span>{text}</span>;
    highlights.sort((a, b) => a.start - b.start);
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    for (const h of highlights) {
      if (h.start > cursor) parts.push(<span key={`t-${cursor}`}>{text.slice(cursor, h.start)}</span>);
      const cfg = ITEM_TYPE_CONFIG[h.type] ?? ITEM_TYPE_CONFIG.pattern;
      parts.push(
        <mark key={`h-${h.start}`} title={h.label}
          className={`${cfg.bg} ${cfg.color} rounded px-0.5 cursor-pointer border-b-2 ${cfg.accent.replace("bg-", "border-")}`}>
          {text.slice(h.start, h.end)}
        </mark>
      );
      cursor = h.end;
    }
    if (cursor < text.length) parts.push(<span key="te">{text.slice(cursor)}</span>);
    return <>{parts}</>;
  };

  return (
    <div className="text-sm leading-8 text-foreground/90 select-text cursor-text" onMouseUp={handleMouseUp}>
      {getHighlightedText()}
    </div>
  );
}

// ─── VideoPlayer ──────────────────────────────────────────────────────────────

function VideoPlayer({ url, onTimeUpdate }: { url: string; onTimeUpdate: (t: number) => void }) {
  const youtubeId = getYouTubeId(url);
  if (youtubeId) {
    return (
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        <iframe className="absolute inset-0 w-full h-full rounded-xl"
          src={`https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      </div>
    );
  }
  return <video className="w-full rounded-xl bg-black" controls onTimeUpdate={e => onTimeUpdate(e.currentTarget.currentTime)} src={url} />;
}

// ─── AudioPlayer ──────────────────────────────────────────────────────────────

function AudioPlayer({ url, onTimeUpdate }: { url: string; onTimeUpdate: (t: number) => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-center gap-3">
        <div className="h-20 w-20 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
          <Mic className="w-10 h-10 text-purple-400" />
        </div>
        <div><p className="font-semibold">Audio Session</p><p className="text-xs text-muted-foreground truncate max-w-xs">{url}</p></div>
      </div>
      <audio ref={audioRef} src={url}
        onTimeUpdate={e => { setCurrentTime(e.currentTarget.currentTime); onTimeUpdate(e.currentTarget.currentTime); }}
        onDurationChange={e => setDuration(e.currentTarget.duration)}
        onEnded={() => setIsPlaying(false)} />
      <div className="space-y-2">
        <input type="range" min={0} max={duration || 100} value={currentTime}
          onChange={e => { const t = parseFloat(e.target.value); if (audioRef.current) audioRef.current.currentTime = t; setCurrentTime(t); }}
          className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary" />
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>{formatTimestamp(currentTime)}</span><span>{formatTimestamp(duration)}</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3">
        <button onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, currentTime - 10); }}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"><RotateCcw className="w-4 h-4" /></button>
        <button onClick={() => { if (!audioRef.current) return; if (isPlaying) audioRef.current.pause(); else void audioRef.current.play(); setIsPlaying(!isPlaying); }}
          className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground hover:bg-primary/90 transition-colors">
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>
        <button onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.min(duration, currentTime + 10); }}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors"><ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

// ─── MinedItemCard ────────────────────────────────────────────────────────────

function MinedItemCard({ item, onDelete, onExpand }: { item: MinedItem; onDelete: () => void; onExpand: () => void }) {
  const cfg = ITEM_TYPE_CONFIG[item.type] ?? ITEM_TYPE_CONFIG.pattern;
  const Icon = cfg.icon;
  return (
    <div onClick={onExpand}
      className="group bg-muted/30 border border-border rounded-xl p-3 cursor-pointer hover:border-primary/20 hover:bg-card transition-all space-y-2">
      <div className="flex items-start justify-between gap-2">
        <span className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
          <Icon className="w-2.5 h-2.5" />{cfg.label}
        </span>
        <div className="flex items-center gap-1">
          {item.timestampSeconds != null && (
            <span className="text-[11px] text-muted-foreground/80 flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" />{formatTimestamp(item.timestampSeconds)}
            </span>
          )}
          {item.vaultItemId && (
            <span className="text-[11px] text-green-400 flex items-center gap-0.5"><CheckCircle className="w-2.5 h-2.5" />Vault</span>
          )}
          <button onClick={e => { e.stopPropagation(); onDelete(); }}
            className="p-0.5 text-muted-foreground/80 hover:text-destructive opacity-0 group-hover:opacity-100 transition-all">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
      <p className="text-xs font-semibold leading-snug">{item.name}</p>
      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">{item.content}</p>
      {item.formula && (
        <div className={`px-2 py-1 ${cfg.bg} ${cfg.border} border rounded font-mono text-[11px] ${cfg.color} truncate`}>{item.formula}</div>
      )}
    </div>
  );
}

// ─── MinedItemDetail ──────────────────────────────────────────────────────────

function MinedItemDetail({ item, onClose }: { item: MinedItem; onClose: () => void }) {
  const cfg = ITEM_TYPE_CONFIG[item.type] ?? ITEM_TYPE_CONFIG.pattern;
  const Icon = cfg.icon;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-150">
        <div className={`h-1 w-full rounded-t-2xl ${cfg.accent}`} />
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                <Icon className="w-3 h-3" />{cfg.label}
              </span>
              <h3 className="font-bold text-lg mt-2">{item.name}</h3>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
          </div>
          <p className="text-sm text-foreground/80 leading-relaxed">{item.content}</p>
          {item.formula && (
            <div className={`p-3 ${cfg.bg} border ${cfg.border} rounded-xl font-mono text-xs ${cfg.color}`}>{item.formula}</div>
          )}
          {item.explanation && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"><Info className="w-3 h-3" />Why It Works</p>
              <p className="text-sm text-foreground/75 leading-relaxed">{item.explanation}</p>
            </div>
          )}
          {item.examples?.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Examples</p>
              <ul className="space-y-1.5">
                {item.examples.map((ex, i) => (
                  <li key={i} className={`text-xs italic border-l-2 ${cfg.accent.replace("bg-", "border-")} pl-2.5 text-foreground/70 leading-relaxed`}>"{ex}"</li>
                ))}
              </ul>
            </div>
          )}
          {item.practicePrompt && (
            <div className={`p-4 ${cfg.bg} border ${cfg.border} rounded-xl space-y-3`}>
              <p className={`text-[11px] font-semibold uppercase tracking-wider ${cfg.color} flex items-center gap-1.5`}>
                <Zap className="w-3 h-3" />Practice Challenge
              </p>
              <p className="text-sm text-foreground/80 leading-relaxed">{item.practicePrompt}</p>
              <Button size="sm" className="w-full h-9" onClick={() => window.location.href = "/arena"}>
                <ArrowRight className="w-3.5 h-3.5 mr-2" />Practice in Arena
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Lab Shared Banner ────────────────────────────────────────────────────────

function LabBanner({ icon: Icon, label, desc, color, bg, border }: {
  icon: React.ComponentType<{ className?: string }>; label: string; desc: string;
  color: string; bg: string; border: string;
}) {
  return (
    <div className={`p-3 ${bg} border ${border} rounded-xl space-y-1`}>
      <p className={`text-[11px] font-bold uppercase tracking-wider ${color} flex items-center gap-1.5`}>
        <Icon className="w-3 h-3" />{label}
      </p>
      <p className="text-[11px] text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}

// ─── Context Selection Banner ─────────────────────────────────────────────────

function ContextBanner({ context, onClear }: { context: string; onClear: () => void }) {
  const [focused, setFocused] = useState(false);

  return (
    <div className={`rounded-xl border overflow-hidden transition-all ${
      focused
        ? "border-primary/50 bg-primary/8 shadow-sm shadow-primary/10"
        : "border-amber-500/35 bg-amber-500/5"
    }`}>
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-1.5">
          {focused
            ? <CheckCircle className="w-3.5 h-3.5 text-primary" />
            : <Quote className="w-3.5 h-3.5 text-amber-400" />
          }
          <p className={`text-[11px] font-bold ${focused ? "text-primary" : "text-amber-400"}`}>
            {focused ? "Lab focused on this passage" : "Text selected"}
          </p>
        </div>
        <button onClick={onClear} className="text-muted-foreground/80 hover:text-foreground transition-colors p-0.5">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <button
        onClick={() => setFocused(f => !f)}
        className={`w-full text-left border-t px-3 py-2.5 transition-all hover:bg-primary/5 active:bg-primary/10 ${
          focused ? "border-primary/20" : "border-amber-500/20"
        }`}
      >
        <p className="text-[11px] leading-relaxed italic text-foreground/75 line-clamp-4">"{context}"</p>
        <p className={`text-[11px] font-semibold mt-1.5 ${focused ? "text-primary" : "text-amber-400/80"}`}>
          {focused ? "✓ Click to unfocus" : "→ Click to focus this lab on this passage"}
        </p>
      </button>
    </div>
  );
}

// ─── Observation Lab ──────────────────────────────────────────────────────────

function ObservationLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const r = await postLab(sessionId, "observation", { action: "generate_questions", ...(context ? { context } : {}) });
      const d = await r.json() as { questions: string[] };
      setQuestions(d.questions ?? []);
      setSaved(false);
    } finally { setLoading(false); }
  };

  const save = async () => {
    setSaving(true);
    try {
      for (const [i, prompt] of questions.entries()) {
        if (answers[i]?.trim()) {
          await postLab(sessionId, "observation", { action: "save", prompt, response: answers[i] });
        }
      }
      setSaved(true);
    } finally { setSaving(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Eye} label="Observation Lab" color="text-blue-400" bg="bg-blue-500/5" border="border-blue-500/20"
        desc="Generate 5 deep questions that surface what others miss — patterns, omissions, and hidden assumptions." />

      {context && <ContextBanner context={context} onClear={() => setQuestions([])} />}

      {questions.length === 0 ? (
        <Button size="sm" className="w-full gap-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/30"
          onClick={() => void generate()} disabled={loading}>
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {loading ? "Generating…" : context ? "Generate Questions for This Passage" : "Generate Observation Questions"}
        </Button>
      ) : (
        <div className="space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="space-y-1.5">
              <p className="text-[11px] font-semibold leading-relaxed text-foreground/90">{i + 1}. {q}</p>
              <Textarea placeholder="Your observation…" value={answers[i] ?? ""}
                onChange={e => setAnswers(prev => ({ ...prev, [i]: e.target.value }))}
                className="bg-muted/30 border-border resize-none h-14 text-xs" />
            </div>
          ))}
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => { setQuestions([]); setSaved(false); }} className="h-7 text-xs gap-1">
              <RefreshCw className="w-3 h-3" />Redo
            </Button>
            {saved ? (
              <div className="flex items-center gap-1.5 text-xs text-green-400 ml-auto">
                <CheckCircle className="w-3.5 h-3.5" />Saved
              </div>
            ) : (
              <Button size="sm" className="ml-auto gap-1.5 h-7 text-xs" onClick={() => void save()}
                disabled={saving || !Object.values(answers).some(a => a.trim())}>
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                Save Observations
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Reflection Lab ───────────────────────────────────────────────────────────

const REFLECTION_LEVELS = [
  "What stood out most — and what was your initial reaction?",
  "Why did it stand out? What did it confirm or challenge?",
  "Which belief, assumption, or mental model changed?",
  "How will this influence a future decision or action?",
  "What questions remain unanswered?",
];

function ReflectionLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [level, setLevel] = useState(1);
  const [response, setResponse] = useState("");
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [savedLevels, setSavedLevels] = useState<number[]>([]);

  const prompt = REFLECTION_LEVELS[level - 1] ?? "";

  const submit = async () => {
    if (!response.trim()) return;
    setSaving(true);
    try {
      const r = await postLab(sessionId, "reflection", { action: "save", level, response });
      const d = await r.json() as { completed: boolean };
      setSavedLevels(prev => [...prev, level]);
      setResponse("");
      if (d.completed) { setCompleted(true); } else { setLevel(l => Math.min(l + 1, 5)); }
    } finally { setSaving(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Brain} label="Reflection Lab" color="text-purple-400" bg="bg-purple-500/5" border="border-purple-500/20"
        desc="5-level AI-guided reflection. Each answer unlocks the next, taking you progressively deeper." />

      {context && <ContextBanner context={context} onClear={() => {}} />}

      {/* Level progress */}
      <div className="flex items-center gap-1">
        {[1,2,3,4,5].map(l => (
          <div key={l} className={`flex-1 h-1 rounded-full transition-all ${
            savedLevels.includes(l) ? "bg-purple-500" : l === level && !completed ? "bg-purple-500/40" : "bg-muted/40"
          }`} />
        ))}
      </div>

      {completed ? (
        <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl text-center space-y-2">
          <div className="text-2xl">🧠</div>
          <p className="text-sm font-bold text-purple-400">Reflection Complete</p>
          <p className="text-xs text-muted-foreground">You have explored all 5 levels of reflection for this content.</p>
          <Button size="sm" variant="outline" className="text-xs h-7 mt-1" onClick={() => { setLevel(1); setSavedLevels([]); setCompleted(false); }}>
            <RefreshCw className="w-3 h-3 mr-1" />Reflect Again
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Level {level} of 5</p>
            </div>
            <p className="text-xs font-semibold leading-relaxed text-foreground/90">{prompt}</p>
          </div>
          <Textarea placeholder="Write your reflection here…" value={response} onChange={e => setResponse(e.target.value)}
            className="bg-muted/30 border-border resize-none h-28 text-xs" />
          <Button size="sm" className="w-full gap-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30"
            onClick={() => void submit()} disabled={saving || !response.trim()}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
            {level < 5 ? "Submit & Go Deeper" : "Complete Reflection"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Socratic Lab ─────────────────────────────────────────────────────────────

function SocraticLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [statement, setStatement] = useState(context ?? "");
  const [challenges, setChallenges] = useState<string[]>([]);
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (challenges.length === 0) setStatement(context ?? "");
  }, [context, challenges.length]);

  const challenge = async () => {
    if (!statement.trim()) return;
    setLoading(true);
    try {
      const r = await postLab(sessionId, "socratic", { action: "challenge", statement });
      const d = await r.json() as { challenges: string[] };
      setChallenges(d.challenges ?? []);
      setSaved(false);
    } finally { setLoading(false); }
  };

  const save = async () => {
    for (const [i, prompt] of challenges.entries()) {
      if (responses[i]?.trim()) {
        await postLab(sessionId, "socratic", { action: "save", prompt, response: responses[i] });
      }
    }
    setSaved(true);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={MessageCircle} label="Socratic Lab" color="text-orange-400" bg="bg-orange-500/5" border="border-orange-500/20"
        desc="State a belief from this content. The AI becomes Socrates and challenges your assumptions relentlessly." />

      {context && <ContextBanner context={context} onClear={() => { setChallenges([]); setStatement(""); }} />}

      {challenges.length === 0 ? (
        <div className="space-y-2">
          <Textarea placeholder="State a claim or belief from this content… e.g. 'Great leaders inspire through purpose, not fear'" value={statement}
            onChange={e => setStatement(e.target.value)} className="bg-muted/30 border-border resize-none h-20 text-xs" />
          <Button size="sm" className="w-full gap-2 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/30"
            onClick={() => void challenge()} disabled={loading || !statement.trim()}>
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-3.5 h-3.5" />}
            {loading ? "Socrates is thinking…" : "Challenge This Belief"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-2 bg-muted/30 border border-border rounded-lg">
            <p className="text-[11px] text-muted-foreground">Your claim:</p>
            <p className="text-xs font-medium italic">"{statement}"</p>
          </div>
          {challenges.map((c, i) => (
            <div key={i} className="space-y-1.5">
              <p className="text-[11px] font-semibold leading-relaxed text-orange-400/90">〝{c}〟</p>
              <Textarea placeholder="Your answer…" value={responses[i] ?? ""} onChange={e => setResponses(p => ({ ...p, [i]: e.target.value }))}
                className="bg-muted/30 border-border resize-none h-12 text-xs" />
            </div>
          ))}
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => { setChallenges([]); setSaved(false); }}>
              <RefreshCw className="w-3 h-3" />New Claim
            </Button>
            {saved ? (
              <div className="flex items-center gap-1.5 text-xs text-green-400 ml-auto"><CheckCircle className="w-3.5 h-3.5" />Saved</div>
            ) : (
              <Button size="sm" className="ml-auto h-7 text-xs gap-1" onClick={() => void save()}
                disabled={!Object.values(responses).some(r => r.trim())}>
                <CheckCircle className="w-3 h-3" />Save Thinking
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Concept Lab ──────────────────────────────────────────────────────────────

function ConceptLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [concepts, setConcepts] = useState<ObservatoryConcept[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data: existingConcepts } = useQuery<ObservatoryConcept[]>({
    queryKey: ["observatory-concepts", sessionId],
    queryFn: async () => (await apiFetch(`/api/observatory/sessions/${sessionId}/concepts`)).json() as Promise<ObservatoryConcept[]>,
  });

  const extract = async () => {
    setLoading(true);
    try {
      const r = await postLab(sessionId, "concept", { action: "extract", ...(context ? { context } : {}) });
      const d = await r.json() as { concepts: ObservatoryConcept[] };
      setConcepts(d.concepts ?? []);
    } finally { setLoading(false); }
  };

  const displayConcepts = concepts.length > 0 ? concepts : (existingConcepts ?? []);

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Network} label="Concept Lab" color="text-teal-400" bg="bg-teal-500/5" border="border-teal-500/20"
        desc="AI extracts every key concept from this content — with definitions, examples, and connections." />

      {context && <ContextBanner context={context} onClear={() => setConcepts([])} />}

      <Button size="sm" className="w-full gap-2 bg-teal-500/10 text-teal-400 hover:bg-teal-500/20 border border-teal-500/30"
        onClick={() => void extract()} disabled={loading}>
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Network className="w-3.5 h-3.5" />}
        {loading ? "Extracting Concepts…" : context ? "Extract Concepts from This Passage" : displayConcepts.length > 0 ? "Re-extract Concepts" : "Extract Concepts"}
      </Button>

      {displayConcepts.length > 0 && (
        <div className="space-y-2">
          {displayConcepts.map((c, i) => (
            <div key={c.id} className="bg-teal-500/5 border border-teal-500/20 rounded-xl overflow-hidden">
              <button className="w-full flex items-center justify-between p-3 text-left" onClick={() => setExpanded(expanded === i ? null : i)}>
                <span className="text-xs font-bold text-teal-400">{c.name}</span>
                <ChevronRight className={`w-3.5 h-3.5 text-teal-400/60 transition-transform ${expanded === i ? "rotate-90" : ""}`} />
              </button>
              {expanded === i && (
                <div className="px-3 pb-3 space-y-2 border-t border-teal-500/10 pt-2">
                  <p className="text-[11px] text-foreground/80 leading-relaxed">{c.definition}</p>
                  {c.examples.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Examples</p>
                      {c.examples.map((ex, j) => <p key={j} className="text-[11px] text-muted-foreground italic">· {ex}</p>)}
                    </div>
                  )}
                  {c.connections.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {c.connections.map((cn, j) => (
                        <span key={j} className="text-[11px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-1.5 py-0.5 rounded-full">{cn}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Connection Lab ───────────────────────────────────────────────────────────

function ConnectionLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [connections, setConnections] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    if (!connections.trim()) return;
    setSaving(true);
    try {
      await postLab(sessionId, "connection", { connections });
      setSaved(true);
    } finally { setSaving(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Link2} label="Connection Lab" color="text-green-400" bg="bg-green-500/5" border="border-green-500/20"
        desc="How does this connect to other knowledge, experiences, books, or domains you know?" />
      {context && <ContextBanner context={context} onClear={() => {}} />}
      <div className="space-y-1.5">
        <p className="text-[11px] text-muted-foreground">
          Connect across: other books, personal experiences, disciplines, historical events, current trends…
        </p>
        <Textarea placeholder={"e.g. This reminds me of Kahneman's thinking in 'Thinking Fast & Slow' — specifically how...\nAlso connects to my experience at work when...\nI see a parallel in physics: just like...\n"} value={connections}
          onChange={e => { setConnections(e.target.value); setSaved(false); }}
          className="bg-muted/30 border-border resize-none h-40 text-xs" />
      </div>
      {saved ? (
        <div className="flex items-center gap-1.5 text-xs text-green-400"><CheckCircle className="w-3.5 h-3.5" />Connections saved</div>
      ) : (
        <Button size="sm" className="w-full gap-2 bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/30"
          onClick={() => void save()} disabled={saving || !connections.trim()}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
          Save Connections
        </Button>
      )}
    </div>
  );
}

// ─── Challenge Lab ────────────────────────────────────────────────────────────

function ChallengeLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [challenges, setChallenges] = useState<Array<{ level: string; title: string; scenario: string }>>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<{ score: number; feedback: string; strengths: string; gaps: string } | null>(null);

  const LEVEL_COLORS: Record<string, string> = {
    easy: "text-green-400 bg-green-500/10 border-green-500/20",
    medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
    hard: "text-red-400 bg-red-500/10 border-red-500/20",
  };

  const generate = async () => {
    setLoading(true); setSelected(null); setResult(null); setResponse("");
    try {
      const r = await postLab(sessionId, "challenge", { action: "generate", ...(context ? { context } : {}) });
      const d = await r.json() as { challenges: typeof challenges };
      setChallenges(d.challenges ?? []);
    } finally { setLoading(false); }
  };

  const evaluate = async () => {
    if (selected === null || !response.trim()) return;
    setEvaluating(true);
    try {
      const r = await postLab(sessionId, "challenge", { action: "evaluate", challenge: challenges[selected]?.scenario, response });
      const d = await r.json() as typeof result;
      setResult(d);
    } finally { setEvaluating(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Zap} label="Challenge Lab" color="text-yellow-400" bg="bg-yellow-500/5" border="border-yellow-500/20"
        desc="3 thinking challenges at easy/medium/hard. Pick one and apply your understanding to a real-world scenario." />

      {context && <ContextBanner context={context} onClear={() => setChallenges([])} />}

      {challenges.length === 0 ? (
        <Button size="sm" className="w-full gap-2 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 border border-yellow-500/30"
          onClick={() => void generate()} disabled={loading}>
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
          {loading ? "Generating…" : context ? "Generate Challenges for This Passage" : "Generate Challenges"}
        </Button>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2">
            {challenges.map((c, i) => (
              <button key={i} onClick={() => { setSelected(i); setResult(null); setResponse(""); }}
                className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                  selected === i ? "bg-yellow-500/10 border-yellow-500/30" : "bg-muted/20 border-border hover:border-border/80"
                }`}>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold uppercase px-1.5 py-0.5 rounded border ${LEVEL_COLORS[c.level] ?? LEVEL_COLORS.medium}`}>{c.level}</span>
                  <span className="text-[11px] font-semibold">{c.title}</span>
                </div>
                {selected === i && <p className="text-[11px] text-muted-foreground leading-relaxed">{c.scenario}</p>}
              </button>
            ))}
          </div>

          {selected !== null && !result && (
            <div className="space-y-2">
              <Textarea placeholder="Your response to this challenge…" value={response} onChange={e => setResponse(e.target.value)}
                className="bg-muted/30 border-border resize-none h-24 text-xs" />
              <Button size="sm" className="w-full gap-2 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 border border-yellow-500/30"
                onClick={() => void evaluate()} disabled={evaluating || !response.trim()}>
                {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
                Evaluate My Thinking
              </Button>
            </div>
          )}

          {result && (
            <div className="p-3 bg-card border border-border rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Score</p>
                <span className="text-lg font-bold text-yellow-400">{result.score}/100</span>
              </div>
              <p className="text-[11px] leading-relaxed text-foreground/80">{result.feedback}</p>
              {result.strengths && <p className="text-[11px] text-green-400">✓ {result.strengths}</p>}
              {result.gaps && <p className="text-[11px] text-muted-foreground">△ {result.gaps}</p>}
              <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={() => { setResult(null); setResponse(""); }}>
                <RefreshCw className="w-3 h-3" />Try Another Response
              </Button>
            </div>
          )}

          <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={() => void generate()} disabled={loading}>
            <RefreshCw className="w-3 h-3" />New Challenges
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Reconstruction Lab ───────────────────────────────────────────────────────

function ReconstructionLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [reconstruction, setReconstruction] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<{ score: number; accuracy: string; missed: string[]; captured: string; nextStep: string } | null>(null);

  const evaluate = async () => {
    if (!reconstruction.trim()) return;
    setEvaluating(true);
    try {
      const r = await postLab(sessionId, "reconstruct", { reconstruction, ...(context ? { context } : {}) });
      const d = await r.json() as typeof result;
      setResult(d);
    } finally { setEvaluating(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={RotateCcw} label="Reconstruct Lab" color="text-red-400" bg="bg-red-500/5" border="border-red-500/20"
        desc="Without looking at the content, write everything you understood and remember. AI evaluates your retention." />

      {context && <ContextBanner context={context} onClear={() => setResult(null)} />}

      <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
        <p className="text-[11px] text-amber-400 flex items-center gap-1.5"><AlertCircle className="w-3 h-3" />
          {context ? "Reconstruct only THIS highlighted passage from memory — then look back." : "Challenge: Resist looking at the content on the left while you write."}</p>
      </div>

      {!result ? (
        <div className="space-y-2">
          <Textarea placeholder="Write everything you recall from this content — key ideas, arguments, examples, frameworks, quotes…" value={reconstruction}
            onChange={e => setReconstruction(e.target.value)} className="bg-muted/30 border-border resize-none h-40 text-xs" />
          <Button size="sm" className="w-full gap-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30"
            onClick={() => void evaluate()} disabled={evaluating || !reconstruction.trim()}>
            {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
            {evaluating ? "Evaluating Recall…" : "Evaluate My Recall"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-3 bg-card border border-border rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Retention Score</p>
              <span className="text-xl font-bold text-red-400">{result?.score ?? 0}/100</span>
            </div>
            <p className="text-[11px] leading-relaxed text-foreground/80">{result?.accuracy}</p>
            {result?.captured && <p className="text-[11px] text-green-400 leading-relaxed">✓ {result.captured}</p>}
            {result?.missed && result.missed.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Key ideas you missed:</p>
                {result.missed.map((m, i) => <p key={i} className="text-[11px] text-red-400/80">· {m}</p>)}
              </div>
            )}
            {result?.nextStep && <p className="text-[11px] text-muted-foreground italic border-t border-border pt-2">{result.nextStep}</p>}
          </div>
          <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={() => { setResult(null); setReconstruction(""); }}>
            <RefreshCw className="w-3 h-3" />Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Debate Lab ───────────────────────────────────────────────────────────────

function DebateLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [concept, setConcept] = useState(context ? context.slice(0, 150) : "");
  const [debate, setDebate] = useState<{
    pro?: { position: string; arguments: string[] };
    con?: { position: string; arguments: string[] };
    challenge?: string;
  } | null>(null);
  const [defense, setDefense] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const generate = async () => {
    if (!concept.trim()) return;
    setLoading(true); setDebate(null); setSaved(false);
    try {
      const r = await postLab(sessionId, "debate", { action: "generate", concept });
      setDebate(await r.json() as typeof debate);
    } finally { setLoading(false); }
  };

  const save = async () => {
    await postLab(sessionId, "debate", { action: "respond", concept, prompt: debate?.challenge, argument: defense });
    setSaved(true);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Scale} label="Debate Lab" color="text-violet-400" bg="bg-violet-500/5" border="border-violet-500/20"
        desc="Enter a concept. AI presents both sides with equal rigor. Then defend the side you DISAGREE with." />

      {!debate ? (
        <div className="space-y-2">
          <Textarea placeholder="Enter a concept or claim from this content to debate…" value={concept}
            onChange={e => setConcept(e.target.value)} className="bg-muted/30 border-border resize-none h-16 text-xs" />
          <Button size="sm" className="w-full gap-2 bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 border border-violet-500/30"
            onClick={() => void generate()} disabled={loading || !concept.trim()}>
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}
            {loading ? "Building Both Sides…" : "Generate Debate"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pro side */}
          <div className="p-3 bg-green-500/5 border border-green-500/20 rounded-xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-green-400">For — {debate.pro?.position}</p>
            {debate.pro?.arguments.map((a, i) => <p key={i} className="text-[11px] text-foreground/70 leading-relaxed">· {a}</p>)}
          </div>
          {/* Con side */}
          <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-400">Against — {debate.con?.position}</p>
            {debate.con?.arguments.map((a, i) => <p key={i} className="text-[11px] text-foreground/70 leading-relaxed">· {a}</p>)}
          </div>
          {/* Challenge */}
          {debate.challenge && (
            <div className="p-3 bg-violet-500/10 border border-violet-500/30 rounded-xl space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-violet-400">Your Challenge</p>
              <p className="text-[11px] font-medium text-foreground/90">{debate.challenge}</p>
              <Textarea placeholder="Defend the opposing view in 3-5 sentences…" value={defense}
                onChange={e => { setDefense(e.target.value); setSaved(false); }}
                className="bg-muted/30 border-border resize-none h-20 text-xs" />
              {saved ? (
                <div className="flex items-center gap-1.5 text-xs text-green-400"><CheckCircle className="w-3.5 h-3.5" />Defense saved</div>
              ) : (
                <Button size="sm" className="w-full gap-1.5 h-7 text-xs bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 border border-violet-500/30"
                  onClick={() => void save()} disabled={!defense.trim()}>
                  <Send className="w-3 h-3" />Save Defense
                </Button>
              )}
            </div>
          )}
          <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={() => { setDebate(null); setConcept(""); }}>
            <RefreshCw className="w-3 h-3" />New Debate
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Creation Lab ─────────────────────────────────────────────────────────────

type CreationType = "framework" | "analogy" | "story" | "model";
type CreationMode = "user" | "ai";

function CreationLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [mode, setMode] = useState<CreationMode>("user");
  const [creationType, setCreationType] = useState<CreationType>("framework");
  const [prompt, setPrompt] = useState("");
  const [creation, setCreation] = useState("");
  const [aiCreation, setAiCreation] = useState("");
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<{ score: number; feedback: string; originality: string; suggestion: string } | null>(null);

  const TYPES: Array<{ id: CreationType; label: string; icon: string }> = [
    { id: "framework", label: "Framework", icon: "🏗" },
    { id: "analogy", label: "Analogy", icon: "🔗" },
    { id: "story", label: "Story", icon: "📖" },
    { id: "model", label: "Model", icon: "🧩" },
  ];

  const getPrompt = async (type: CreationType) => {
    setCreationType(type); setPrompt(""); setResult(null); setCreation(""); setAiCreation("");
    setLoading(true);
    try {
      const r = await postLab(sessionId, "creation", { action: "get_prompt", type });
      const d = await r.json() as { prompt: string };
      setPrompt(d.prompt ?? "");
    } finally { setLoading(false); }
  };

  const aiGenerate = async (type: CreationType) => {
    setCreationType(type); setAiCreation(""); setResult(null); setCreation("");
    setLoading(true);
    try {
      const r = await postLab(sessionId, "creation", {
        action: "ai_create", type, ...(context ? { context } : {})
      });
      const d = await r.json() as { creation: string };
      setAiCreation(d.creation ?? "");
    } finally { setLoading(false); }
  };

  const evaluate = async (text: string) => {
    if (!text.trim()) return;
    setEvaluating(true);
    try {
      const r = await postLab(sessionId, "creation", { action: "evaluate", type: creationType, creation: text });
      setResult(await r.json() as typeof result);
    } finally { setEvaluating(false); }
  };

  const switchMode = (m: CreationMode) => {
    setMode(m);
    setPrompt(""); setCreation(""); setAiCreation(""); setResult(null);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Palette} label="Creation Lab" color="text-pink-400" bg="bg-pink-500/5" border="border-pink-500/20"
        desc="Build something original from what you learned — a framework, analogy, story, or mental model." />

      {context && <ContextBanner context={context} onClear={() => { setPrompt(""); setAiCreation(""); }} />}

      {/* Mode toggle */}
      <div className="flex rounded-lg border border-border overflow-hidden">
        <button onClick={() => switchMode("user")}
          className={`flex-1 py-1.5 text-[11px] font-semibold transition-all ${
            mode === "user" ? "bg-pink-500/15 text-pink-400 border-r border-pink-500/20" : "text-muted-foreground hover:text-foreground border-r border-border"
          }`}>
          ✍️ You Create
        </button>
        <button onClick={() => switchMode("ai")}
          className={`flex-1 py-1.5 text-[11px] font-semibold transition-all ${
            mode === "ai" ? "bg-pink-500/15 text-pink-400" : "text-muted-foreground hover:text-foreground"
          }`}>
          ✨ AI Creates
        </button>
      </div>

      {/* Type picker */}
      <div className="grid grid-cols-4 gap-1.5">
        {TYPES.map(t => (
          <button key={t.id}
            onClick={() => mode === "user" ? void getPrompt(t.id) : void aiGenerate(t.id)}
            className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[11px] font-medium transition-all ${
              creationType === t.id && (prompt || aiCreation)
                ? "bg-pink-500/10 border-pink-500/30 text-pink-400"
                : "bg-muted/20 border-border text-muted-foreground hover:border-border/80"
            }`}>
            <span className="text-base">{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          {mode === "ai" ? "AI is creating…" : "Getting prompt…"}
        </div>
      )}

      {/* USER MODE */}
      {mode === "user" && prompt && !loading && (
        <div className="space-y-2">
          <div className="p-2.5 bg-pink-500/5 border border-pink-500/20 rounded-lg">
            <p className="text-[11px] font-medium text-pink-400 leading-relaxed">{prompt}</p>
          </div>
          <Textarea placeholder={`Write your ${creationType} here…`} value={creation}
            onChange={e => { setCreation(e.target.value); setResult(null); }}
            className="bg-muted/30 border-border resize-none h-32 text-xs" />
          {!result ? (
            <Button size="sm" className="w-full gap-2 bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 border border-pink-500/30"
              onClick={() => void evaluate(creation)} disabled={evaluating || !creation.trim()}>
              {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
              {evaluating ? "Evaluating…" : "Evaluate My Creation"}
            </Button>
          ) : (
            <CreationResult result={result} onRedo={() => { setResult(null); setCreation(""); }} />
          )}
        </div>
      )}

      {/* AI MODE */}
      {mode === "ai" && aiCreation && !loading && (
        <div className="space-y-2">
          <div className="p-3 bg-pink-500/5 border border-pink-500/20 rounded-xl space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-400 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />AI-Generated {creationType}
            </p>
            <p className="text-[11px] leading-relaxed text-foreground/85 whitespace-pre-wrap">{aiCreation}</p>
          </div>
          {!result ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1 h-7 text-xs gap-1"
                onClick={() => void aiGenerate(creationType)} disabled={loading}>
                <RefreshCw className="w-3 h-3" />Regenerate
              </Button>
              <Button size="sm" className="flex-1 h-7 text-xs gap-1 bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 border border-pink-500/30"
                onClick={() => void evaluate(aiCreation)} disabled={evaluating}>
                {evaluating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Star className="w-3 h-3" />}
                Evaluate
              </Button>
            </div>
          ) : (
            <CreationResult result={result} onRedo={() => { setResult(null); setAiCreation(""); }} />
          )}
        </div>
      )}
    </div>
  );
}

function CreationResult({ result, onRedo }: {
  result: { score: number; feedback: string; originality: string; suggestion: string };
  onRedo: () => void;
}) {
  return (
    <div className="p-3 bg-card border border-border rounded-xl space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Score</p>
        <span className="text-xl font-bold text-pink-400">{result.score}/100</span>
      </div>
      <p className="text-[11px] leading-relaxed text-foreground/80">{result.feedback}</p>
      {result.originality && <p className="text-[11px] text-teal-400">✦ {result.originality}</p>}
      {result.suggestion && <p className="text-[11px] text-muted-foreground italic border-t border-border pt-2">💡 {result.suggestion}</p>}
      <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={onRedo}>
        <RefreshCw className="w-3 h-3" />Try Again
      </Button>
    </div>
  );
}

// ─── Wisdom Lab ───────────────────────────────────────────────────────────────

type WisdomEntry = { id: number; rawInsight: string; refinedPrinciple: string; why: string; reviewQuestion: string; nextReviewAt: string | null };

function WisdomLab({ sessionId, context }: { sessionId: number; context?: string }) {
  const [insight, setInsight] = useState(context ? context.slice(0, 300) : "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ wisdom: WisdomEntry; principle: string; why: string; reviewQuestion: string } | null>(null);

  const { data: sessionWisdom = [], refetch } = useQuery<WisdomEntry[]>({
    queryKey: ["observatory-session-wisdom", sessionId],
    queryFn: async () => {
      const all = await (await apiFetch("/api/observatory/wisdom")).json() as WisdomEntry[];
      return all;
    },
  });

  const refineAndSave = async () => {
    if (!insight.trim()) return;
    setLoading(true);
    try {
      const r = await postLab(sessionId, "wisdom", { insight });
      setResult(await r.json() as typeof result);
      setInsight("");
      void refetch();
    } finally { setLoading(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <LabBanner icon={Gem} label="Wisdom Lab" color="text-amber-400" bg="bg-amber-500/5" border="border-amber-500/20"
        desc="Distil one timeless principle from this content. AI refines it. Stored for 90-day review." />

      {result ? (
        <div className="space-y-3">
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5"><Gem className="w-3 h-3" />Refined Principle</p>
            <p className="text-sm font-semibold leading-relaxed text-foreground">{result.principle}</p>
            {result.why && <p className="text-[11px] text-muted-foreground italic leading-relaxed">{result.why}</p>}
            {result.reviewQuestion && (
              <div className="border-t border-amber-500/20 pt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400/70 mb-0.5">90-day review question</p>
                <p className="text-[11px] text-foreground/70 italic">{result.reviewQuestion}</p>
              </div>
            )}
          </div>
          <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1" onClick={() => setResult(null)}>
            <Plus className="w-3 h-3" />Add Another Principle
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            If you could take only ONE principle away from this content and apply it for the rest of your life — what would it be?
          </p>
          <Textarea placeholder="Write your raw insight here…" value={insight} onChange={e => setInsight(e.target.value)}
            className="bg-muted/30 border-border resize-none h-24 text-xs" />
          <Button size="sm" className="w-full gap-2 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/30"
            onClick={() => void refineAndSave()} disabled={loading || !insight.trim()}>
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Gem className="w-3.5 h-3.5" />}
            {loading ? "Refining…" : "Refine & Archive"}
          </Button>
        </div>
      )}

      {sessionWisdom.length > 0 && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Wisdom Archive · {sessionWisdom.length}</p>
          {sessionWisdom.slice(0, 5).map(w => (
            <div key={w.id} className="p-2.5 bg-amber-500/5 border border-amber-500/20 rounded-lg space-y-1">
              <p className="text-[11px] font-semibold leading-relaxed">{w.refinedPrinciple || w.rawInsight}</p>
              {w.why && <p className="text-[11px] text-muted-foreground italic">{w.why}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Session Page ────────────────────────────────────────────────────────

export default function ObservatorySession() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = parseInt(params.id ?? "0", 10);
  const qc = useQueryClient();

  const [activeLayer, setActiveLayer] = useState<Layer>("raw");
  const [rightTab, setRightTab] = useState<RightTab>("mining");
  const [selectedText, setSelectedText] = useState("");
  const [selectionPos, setSelectionPos] = useState<{ x: number; y: number } | null>(null);
  const [noteText, setNoteText] = useState("");
  const [currentTime, setCurrentTime] = useState(0);
  const [expandedItem, setExpandedItem] = useState<MinedItem | null>(null);
  const [autoHighlights, setAutoHighlights] = useState<AutoHighlight[]>([]);
  const [autoDetecting, setAutoDetecting] = useState(false);
  const [justMined, setJustMined] = useState(0);

  const { data: session, isLoading } = useSession(id);

  useEffect(() => {
    if (session?.activeLayer) setActiveLayer(session.activeLayer);
  }, [session?.activeLayer]);

  useEffect(() => {
    if (!session || session.sourceType === "text") return;
    const interval = setInterval(() => {
      if (currentTime > 0) {
        void apiFetch(`/api/observatory/sessions/${id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lastPosition: currentTime }),
        });
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [id, currentTime, session]);

  const mineMutation = useMutation({
    mutationFn: async (text: string) => {
      const r = await apiFetch(`/api/observatory/sessions/${id}/mine`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, timestampSeconds: currentTime > 0 ? currentTime : undefined }),
      });
      if (!r.ok) throw new Error("Mining failed");
      return r.json() as Promise<{ mined: MinedItem[]; savedToVault: number }>;
    },
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: ["observatory-session", id] });
      setSelectedText(""); setSelectionPos(null);
      setJustMined(data.savedToVault);
      setRightTab("mining");
      setTimeout(() => setJustMined(0), 3000);
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async (content: string) => {
      const r = await apiFetch(`/api/observatory/sessions/${id}/notes`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, timestampSeconds: currentTime > 0 ? currentTime : undefined }),
      });
      return r.json() as Promise<Note>;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["observatory-session", id] }); setNoteText(""); },
  });

  const deleteMinedMutation = useMutation({
    mutationFn: async (minedId: number) => { await apiFetch(`/api/observatory/sessions/${id}/mined/${minedId}`, { method: "DELETE" }); },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["observatory-session", id] }),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: number) => { await apiFetch(`/api/observatory/sessions/${id}/notes/${noteId}`, { method: "DELETE" }); },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["observatory-session", id] }),
  });

  const handleAutoDetect = async () => {
    if (!session?.sourceText) return;
    setAutoDetecting(true);
    try {
      const r = await apiFetch(`/api/observatory/sessions/${id}/auto-detect`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: session.sourceText }),
      });
      const data = await r.json() as { highlights: AutoHighlight[] };
      setAutoHighlights(data.highlights ?? []);
      if (data.highlights?.length) setActiveLayer("patterns");
    } finally { setAutoDetecting(false); }
  };

  const handleLayerChange = (layer: Layer) => {
    setActiveLayer(layer);
    void apiFetch(`/api/observatory/sessions/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeLayer: layer }),
    });
  };

  const handleSelectionChange = useCallback((text: string, pos: { x: number; y: number } | null) => {
    setSelectedText(text); setSelectionPos(pos);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Telescope className="w-10 h-10 animate-pulse text-primary/40" />
          <p className="text-sm">Loading session…</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 h-96 text-center">
        <p className="text-lg font-semibold">Session not found</p>
        <Button variant="outline" onClick={() => navigate("/observatory")}>
          <ChevronLeft className="w-4 h-4 mr-2" />Back to Observatory
        </Button>
      </div>
    );
  }

  const isTextSession = session.sourceType === "text";
  const isVideoSession = session.sourceType === "video";
  const isAudioSession = session.sourceType === "audio";
  const isFileSession = session.sourceType === "file";

  const activeTabConfig = LAB_TABS.find(t => t.id === rightTab);

  return (
    <div className="flex flex-col h-[calc(100%+2rem)] -m-4 md:h-[calc(100%+4rem)] md:-m-8">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/observatory")}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <Telescope className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">{session.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {justMined > 0 && (
            <span className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-2.5 py-1 rounded-lg animate-in fade-in-0 duration-200">
              <CheckCircle className="w-3 h-3" />{justMined} items → Vault
            </span>
          )}
          <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5"
            onClick={() => void apiFetch(`/api/observatory/sessions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "completed" }) })}>
            <CheckCircle className="w-3 h-3" />Complete
          </Button>
          <button onClick={() => navigate("/arena")}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-lg hover:bg-primary/20 transition-colors">
            <ArrowRight className="w-3 h-3" />Practice in Arena
          </button>
        </div>
      </div>

      {/* ── Layer bar (text sessions) ── */}
      {isTextSession && (
        <div className="flex items-center gap-1 px-5 py-2 border-b border-border bg-card/50 shrink-0">
          <Layers className="w-3.5 h-3.5 text-muted-foreground mr-1" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-2">Layer:</span>
          {LAYERS.map(l => (
            <button key={l.id} onClick={() => handleLayerChange(l.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                activeLayer === l.id ? "bg-primary/10 text-primary border-primary/30" : "text-muted-foreground border-transparent hover:border-border hover:text-foreground"
              }`}>
              <l.icon className="w-3 h-3" />{l.label}
            </button>
          ))}
          <div className="ml-auto">
            <button onClick={() => void handleAutoDetect()} disabled={autoDetecting}
              className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary transition-colors disabled:opacity-50">
              {autoDetecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              Auto-detect
            </button>
          </div>
        </div>
      )}

      {/* ── Split screen ── */}
      <div className="flex flex-1 flex-col overflow-hidden min-h-0 lg:flex-row">

        {/* ── LEFT: Content ── */}
        <div className={`flex-1 border-r border-border min-w-0 ${isFileSession && session.sourceUrl ? "overflow-hidden" : "overflow-y-auto p-5 md:p-6"}`}>
          {isTextSession && session.sourceText && (
            <div className="max-w-3xl mx-auto">
              <TextViewer text={session.sourceText} autoHighlights={autoHighlights}
                layer={activeLayer} minedItems={session.minedItems} onSelectionChange={handleSelectionChange} />
            </div>
          )}
          {isVideoSession && session.sourceUrl && (
            <div className="max-w-3xl mx-auto space-y-4">
              <VideoPlayer url={session.sourceUrl} onTimeUpdate={setCurrentTime} />
              <div className="p-4 bg-card border border-border rounded-xl">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2"><Info className="w-3 h-3" />Select transcript text to mine</p>
                {session.sourceText ? (
                  <TextViewer text={session.sourceText} autoHighlights={autoHighlights} layer={activeLayer} minedItems={session.minedItems} onSelectionChange={handleSelectionChange} />
                ) : (
                  <p className="text-sm text-muted-foreground italic">No transcript added — pause video and manually enter phrases in the Mine tab.</p>
                )}
              </div>
            </div>
          )}
          {isAudioSession && session.sourceUrl && (
            <div className="max-w-xl mx-auto space-y-4">
              <AudioPlayer url={session.sourceUrl} onTimeUpdate={setCurrentTime} />
              <div className="p-4 bg-card border border-border rounded-xl">
                {session.sourceText ? (
                  <TextViewer text={session.sourceText} autoHighlights={autoHighlights} layer={activeLayer} minedItems={session.minedItems} onSelectionChange={handleSelectionChange} />
                ) : (
                  <p className="text-sm text-muted-foreground italic">No transcript — use Mine tab to capture key moments.</p>
                )}
              </div>
            </div>
          )}
          {isFileSession && session.sourceUrl && (
            <div className="h-full flex flex-col" onMouseUp={() => {
              const sel = window.getSelection()?.toString().trim() ?? "";
              if (sel.length > 5) handleSelectionChange(sel, null);
            }}>
              <PDFViewerPanel url={session.sourceUrl} />
            </div>
          )}
          {isFileSession && !session.sourceUrl && session.sourceText && (
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground">
                <FileText className="w-3.5 h-3.5" />
                <span>{session.sourceFileName ?? "Document"} — extracted text</span>
              </div>
              <TextViewer text={session.sourceText} autoHighlights={autoHighlights}
                layer={activeLayer} minedItems={session.minedItems} onSelectionChange={handleSelectionChange} />
            </div>
          )}
          {!session.sourceText && !session.sourceUrl && (
            <div className="flex flex-col items-center justify-center h-64 text-center gap-3 text-muted-foreground/80">
              <FileText className="w-12 h-12" />
              <p className="text-sm">No content loaded for this session.</p>
            </div>
          )}
        </div>

        {/* ── RIGHT: Lab Panel ── */}
        <div className="h-1/2 shrink-0 flex flex-col overflow-hidden border-t border-border bg-card/30 lg:h-auto lg:w-80 lg:border-t-0 xl:w-96">

          {/* Lab Navigator */}
          <div className="border-b border-border shrink-0 bg-card/50">
            <div className="overflow-x-auto scrollbar-none">
              <div className="flex gap-0.5 p-2 min-w-max">
                {LAB_TABS.map(tab => {
                  const Icon = tab.icon;
                  const isActive = rightTab === tab.id;
                  return (
                    <button key={tab.id} onClick={() => setRightTab(tab.id)}
                      title={tab.label}
                      className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider border whitespace-nowrap transition-all min-w-[44px] ${
                        isActive
                          ? `${tab.color} bg-card border-border`
                          : "text-muted-foreground/80 border-transparent hover:text-muted-foreground hover:bg-muted/30"
                      }`}>
                      <Icon className={`w-3.5 h-3.5 ${isActive ? tab.color : ""}`} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {activeTabConfig && rightTab !== "mining" && rightTab !== "notes" && (
              <div className={`px-3 py-1.5 border-t border-border/50 flex items-center gap-1.5`}>
                <activeTabConfig.icon className={`w-3 h-3 ${activeTabConfig.color}`} />
                <span className={`text-[11px] font-semibold ${activeTabConfig.color}`}>{activeTabConfig.label}</span>
              </div>
            )}
          </div>

          {/* ── MINE TAB ── */}
          {rightTab === "mining" && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {selectedText ? (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />Selected Text
                  </p>
                  <p className="text-xs italic text-foreground/70 leading-relaxed line-clamp-3">"{selectedText}"</p>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1 h-8 text-xs gap-1.5"
                      onClick={() => mineMutation.mutate(selectedText)} disabled={mineMutation.isPending}>
                      {mineMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}Mine this
                    </Button>
                    <button onClick={() => { setSelectedText(""); setSelectionPos(null); }}
                      className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-muted/30 border border-dashed border-border rounded-xl text-center">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {isTextSession ? "Select any text on the left to mine it" : "Pause the media and type a key phrase below"}
                  </p>
                  {!isTextSession && (
                    <Textarea placeholder="Type a phrase to mine…" className="mt-2.5 text-xs bg-card border-border resize-none h-16"
                      onKeyDown={e => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          const val = (e.target as HTMLTextAreaElement).value.trim();
                          if (val) { mineMutation.mutate(val); (e.target as HTMLTextAreaElement).value = ""; }
                        }
                      }} />
                  )}
                </div>
              )}

              {autoHighlights.length > 0 && (
                <div className="p-3 bg-secondary/5 border border-secondary/20 rounded-xl space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
                    <Eye className="w-3 h-3" />{autoHighlights.length} Auto-detected
                  </p>
                  <div className="space-y-1">
                    {autoHighlights.slice(0, 3).map((h, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className={`text-[11px] px-1 py-0.5 rounded border ${ITEM_TYPE_CONFIG[h.type]?.bg ?? "bg-muted"} ${ITEM_TYPE_CONFIG[h.type]?.color ?? ""} ${ITEM_TYPE_CONFIG[h.type]?.border ?? "border-border"} shrink-0`}>{h.type}</span>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">"{h.text}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {session.minedItems.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                    Mined Intelligence · {session.minedItems.length}
                  </p>
                  {session.minedItems.map(item => (
                    <MinedItemCard key={item.id} item={item}
                      onDelete={() => deleteMinedMutation.mutate(item.id)}
                      onExpand={() => setExpandedItem(item)} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground/80">
                  <Sparkles className="w-8 h-8" />
                  <p className="text-xs">No items mined yet</p>
                </div>
              )}

              {session.minedItems.length > 0 && (
                <button onClick={() => navigate("/arena")}
                  className="w-full flex items-center justify-between px-3 py-2.5 bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-xl text-xs font-medium text-primary transition-colors">
                  <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" />Practice {session.minedItems.length} patterns</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* ── NOTES TAB ── */}
          {rightTab === "notes" && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="space-y-2">
                <Textarea value={noteText} onChange={e => setNoteText(e.target.value)}
                  placeholder="Write an insight, observation, or reflection…"
                  className="bg-muted/30 border-border resize-none h-24 text-xs" />
                <div className="flex items-center justify-between gap-2">
                  {currentTime > 0 && (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />at {formatTimestamp(currentTime)}
                    </span>
                  )}
                  <Button size="sm" className="ml-auto h-7 text-xs gap-1.5"
                    onClick={() => { if (noteText.trim()) addNoteMutation.mutate(noteText.trim()); }}
                    disabled={!noteText.trim() || addNoteMutation.isPending}>
                    <Plus className="w-3 h-3" />Add Note
                  </Button>
                </div>
              </div>
              {session.notes.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">Notes · {session.notes.length}</p>
                  {session.notes.map(note => (
                    <div key={note.id} className="group bg-muted/30 border border-border rounded-xl p-3 space-y-2 hover:border-border/80 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        {note.timestampSeconds != null && (
                          <span className="text-[11px] text-muted-foreground/80 flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />{formatTimestamp(note.timestampSeconds)}
                          </span>
                        )}
                        <button onClick={() => deleteNoteMutation.mutate(note.id)}
                          className="p-0.5 text-muted-foreground/80 hover:text-destructive opacity-0 group-hover:opacity-100 ml-auto transition-all">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-xs text-foreground/80 leading-relaxed">{note.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground/80">
                  <StickyNote className="w-8 h-8" />
                  <p className="text-xs">No notes yet</p>
                </div>
              )}
            </div>
          )}

          {/* ── COGNITIVE LABS ── */}
          {rightTab === "observation" && <ObservationLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "reflection" && <ReflectionLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "socratic" && <SocraticLab key={selectedText} sessionId={id} context={selectedText || undefined} />}
          {rightTab === "concept" && <ConceptLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "connection" && <ConnectionLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "challenge" && <ChallengeLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "reconstruction" && <ReconstructionLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "debate" && <DebateLab key={selectedText} sessionId={id} context={selectedText || undefined} />}
          {rightTab === "creation" && <CreationLab sessionId={id} context={selectedText || undefined} />}
          {rightTab === "wisdom" && <WisdomLab key={selectedText} sessionId={id} context={selectedText || undefined} />}
        </div>
      </div>

      {/* Floating mine bar */}
      <SelectionMineBar selectedText={selectedText}
        onMine={text => mineMutation.mutate(text)}
        onDismiss={() => { setSelectedText(""); setSelectionPos(null); }}
        isMining={mineMutation.isPending} position={selectionPos} />

      {/* Mined item detail modal */}
      {expandedItem && <MinedItemDetail item={expandedItem} onClose={() => setExpandedItem(null)} />}
    </div>
  );
}
