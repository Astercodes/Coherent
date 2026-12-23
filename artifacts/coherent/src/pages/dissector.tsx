import { PageHeader } from "@/components/layout/page-header";
import { apiFetch, errorMessage, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { useState, useRef } from "react";
import { useAnalyzeContent, useGetDissectorHistory } from "@workspace/api-client-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Microscope, Activity, Tag, Sparkles, Link2, Upload,
  Mic, MessageSquare, FileText, Check, AlertCircle,
  ChevronRight, Clock, BookOpen, Archive,
  X, CheckCircle2, ArrowRight, GitBranch, Shuffle,
  Zap, Hash, Info, History,
} from "lucide-react";
import type { DissectionResult } from "@workspace/api-client-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type InputMode = "text" | "url" | "file" | "audio" | "conversation";

type AnalysisData = DissectionResult & {
  extractedFrom?: string;
  extractedPhrases?: Array<{ phrase: string; use: string }>;
  extractedConnectors?: string[];
  extractedStructures?: Array<{ name: string; template: string }>;
  toneShifts?: Array<{ from: string; to: string; trigger: string }>;
};

type AutoSaveResult = {
  saved: number;
  breakdown: Record<string, number>;
  items: Array<{ id: number; type: string; name: string }>;
};

type DetailItem = {
  type: string;
  name: string;
  content: string;
  explanation?: string;
  examples?: string[];
  practicePrompt?: string;
  formula?: string;
};

const MODES: Array<{ id: InputMode; label: string; icon: React.ComponentType<{ className?: string }>; description: string }> = [
  { id: "text",         label: "Paste Text",         icon: FileText,      description: "Paste any text — email, speech, article" },
  { id: "url",          label: "Paste URL",           icon: Link2,         description: "YouTube video, article, or public page" },
  { id: "file",         label: "Upload File",         icon: Upload,        description: "PDF, DOCX, or TXT document" },
  { id: "audio",        label: "Upload Audio",        icon: Mic,           description: "MP3, WAV, M4A voice recording" },
  { id: "conversation", label: "Conversation",        icon: MessageSquare, description: "WhatsApp, Slack, or email thread" },
];

const SOURCE_LABELS: Record<string, string> = {
  text: "TEXT", url: "URL", file: "FILE", audio: "AUDIO", conversation: "CONVO",
};

const TONE_COLORS: Record<string, string> = {
  collaborative:  "bg-green-500/15 text-green-400 border-green-500/25",
  assertive:      "bg-orange-500/15 text-orange-400 border-orange-500/25",
  diplomatic:     "bg-blue-500/15 text-blue-400 border-blue-500/25",
  neutral:        "bg-muted text-muted-foreground border-border",
  empathetic:     "bg-purple-500/15 text-purple-400 border-purple-500/25",
  confrontational:"bg-red-500/15 text-red-400 border-red-500/25",
};

const TYPE_CONFIG: Record<string, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  pattern:    { label: "Pattern",    color: "bg-primary/10 text-primary border-primary/20",              icon: Tag },
  phrase:     { label: "Phrase",     color: "bg-blue-500/10 text-blue-400 border-blue-500/20",           icon: MessageSquare },
  connector:  { label: "Connector",  color: "bg-teal-500/10 text-teal-400 border-teal-500/20",           icon: GitBranch },
  structure:  { label: "Structure",  color: "bg-purple-500/10 text-purple-400 border-purple-500/20",     icon: Hash },
  tone_shift: { label: "Tone Shift", color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",     icon: Shuffle },
  vocabulary: { label: "Vocabulary", color: "bg-secondary/10 text-secondary border-secondary/20",        icon: BookOpen },
};

// ─── Item Detail Modal ────────────────────────────────────────────────────────

function ItemDetailModal({ item, onClose }: { item: DetailItem; onClose: () => void }) {
  const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.pattern;
  const Icon = cfg.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-4 duration-200 shadow-2xl">
        <div className="p-5 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${cfg.color} mb-2`}>
                <Icon className="w-2.5 h-2.5" />
                {cfg.label}
              </span>
              <h3 className="font-bold text-base leading-snug">{item.name}</h3>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <p className="text-sm text-foreground/80 leading-relaxed">{item.content}</p>

          {/* Formula */}
          {item.formula && (
            <div className="p-2.5 bg-secondary/5 border border-secondary/15 rounded-xl font-mono text-xs text-secondary">
              {item.formula}
            </div>
          )}

          {/* Explanation */}
          {item.explanation && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Info className="w-3 h-3" />
                Why It Works
              </p>
              <p className="text-sm text-foreground/75 leading-relaxed">{item.explanation}</p>
            </div>
          )}

          {/* Examples */}
          {item.examples && item.examples.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ChevronRight className="w-3 h-3 text-primary" />
                Examples
              </p>
              <ul className="space-y-2">
                {item.examples.map((ex, i) => (
                  <li key={i} className="text-xs text-foreground/70 italic border-l-2 border-primary/30 pl-3 leading-relaxed">
                    "{ex}"
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Practice Prompt */}
          {item.practicePrompt && (
            <div className="p-3.5 bg-primary/5 border border-primary/20 rounded-xl space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Zap className="w-3 h-3" />
                Practice Challenge
              </p>
              <p className="text-sm text-foreground/80 leading-relaxed">{item.practicePrompt}</p>
              <Button
                size="sm"
                className="w-full h-9 mt-1"
                onClick={() => { window.location.href = "/arena"; onClose(); }}
              >
                <span className="flex items-center gap-2">
                  <ArrowRight className="w-3.5 h-3.5" />
                  Practice in Arena
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Extraction section generic ───────────────────────────────────────────────

function ExtractionSection({
  icon: Icon, label, color, children, count,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
  children: React.ReactNode;
  count: number;
}) {
  if (count === 0) return null;
  return (
    <div>
      <p className={`text-[11px] font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 ${color}`}>
        <Icon className="w-3 h-3" />
        {label} <span className="text-muted-foreground/80 font-normal">({count})</span>
      </p>
      {children}
    </div>
  );
}

// ─── Analysis result panel ────────────────────────────────────────────────────

function AnalysisPanel({
  result,
  autoSave,
  autoSaveResult,
}: {
  result: AnalysisData;
  autoSave: { isPending: boolean };
  autoSaveResult: AutoSaveResult | null;
}) {
  const [detailItem, setDetailItem] = useState<DetailItem | null>(null);
  const toneClass = TONE_COLORS[result.overallTone] ?? TONE_COLORS.neutral;

  const phrases = result.extractedPhrases ?? [];
  const connectors = result.extractedConnectors ?? [];
  const structures = result.extractedStructures ?? [];
  const toneShifts = result.toneShifts ?? [];

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Analysis Report</h2>
          {result.extractedFrom && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-xs" title={result.extractedFrom}>
              From: {result.extractedFrom}
            </p>
          )}
        </div>
        <span className={`text-xs font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border ${toneClass}`}>
          {result.overallTone} tone
        </span>
      </div>

      {/* Auto-save status */}
      {autoSave.isPending ? (
        <div className="flex items-center gap-2.5 p-3 bg-primary/5 border border-primary/20 rounded-xl text-sm text-primary">
          <Activity className="w-4 h-4 animate-spin shrink-0" />
          <span>Saving intelligence to Vault…</span>
        </div>
      ) : autoSaveResult ? (
        <div className="p-3.5 bg-green-500/8 border border-green-500/20 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-green-500">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="text-sm font-semibold">{autoSaveResult.saved} items auto-saved to Vault</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(autoSaveResult.breakdown).map(([type, n]) => {
              const cfg = TYPE_CONFIG[type];
              if (!cfg || !n) return null;
              return (
                <span key={type} className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${cfg.color}`}>
                  +{n} {cfg.label}{n !== 1 ? "s" : ""}
                </span>
              );
            })}
          </div>
          <button
            onClick={() => { window.location.href = "/vault"; }}
            className="flex items-center gap-1.5 text-xs text-green-500 hover:text-green-400 transition-colors font-medium"
          >
            View in Vault <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      ) : null}

      {/* Formula Sequence */}
      <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-xl">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Formula Sequence</p>
        <p className="font-mono text-sm text-secondary font-medium leading-relaxed">{result.formulaSequence}</p>
      </div>

      {/* Patterns */}
      <ExtractionSection icon={Tag} label="Detected Patterns" color="text-primary" count={result.detectedPatterns.length}>
        <div className="space-y-2.5">
          {result.detectedPatterns.map((p, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "pattern", name: p.name, content: `Detected with ${p.confidence}% confidence.`, explanation: `The ${p.name} pattern shapes how this message lands emotionally and logically.`, examples: [p.excerpt], practicePrompt: `Use the ${p.name} pattern in a challenging conversation where you need to shift someone's perspective.` })}
              className="w-full text-left p-3.5 bg-card border border-border rounded-xl hover:border-primary/40 hover:bg-primary/3 transition-all group"
            >
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold text-sm text-primary group-hover:underline">{p.name}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${p.confidence}%` }} />
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">{p.confidence}%</span>
                </div>
              </div>
              <p className="text-xs italic text-foreground/70 border-l-2 border-primary/40 pl-2.5 leading-relaxed">
                "{p.excerpt}"
              </p>
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Phrases */}
      <ExtractionSection icon={MessageSquare} label="Reusable Phrases" color="text-blue-400" count={phrases.length}>
        <div className="space-y-2">
          {phrases.map((p, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "phrase", name: p.phrase.slice(0, 50), content: p.use, practicePrompt: `Adapt this phrase for a situation where you need to ${p.use.toLowerCase()}.` })}
              className="w-full text-left p-3 bg-card border border-border rounded-xl hover:border-blue-500/30 transition-all group"
            >
              <p className="text-xs font-medium text-foreground/90 italic mb-1">"{p.phrase}"</p>
              <p className="text-[11px] text-muted-foreground">{p.use}</p>
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Connectors */}
      <ExtractionSection icon={GitBranch} label="Connectors & Transitions" color="text-teal-400" count={connectors.length}>
        <div className="flex flex-wrap gap-1.5">
          {connectors.map((c, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "connector", name: c, content: `Transition word used to link ideas in this communication.`, practicePrompt: `Use "${c}" to connect two contrasting ideas in a professional message.` })}
              className="text-xs px-3 py-1.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 font-medium hover:bg-teal-500/20 transition-colors"
            >
              {c}
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Structures */}
      <ExtractionSection icon={Hash} label="Sentence Structures" color="text-purple-400" count={structures.length}>
        <div className="space-y-2">
          {structures.map((s, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "structure", name: s.name, content: s.template, practicePrompt: `Fill in this structure template for a leadership communication scenario.` })}
              className="w-full text-left p-3 bg-card border border-border rounded-xl hover:border-purple-500/30 transition-all"
            >
              <p className="text-xs font-semibold text-purple-400 mb-1">{s.name}</p>
              <p className="text-xs font-mono text-foreground/70 leading-relaxed">{s.template}</p>
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Tone Shifts */}
      <ExtractionSection icon={Shuffle} label="Tone Shifts" color="text-yellow-400" count={toneShifts.length}>
        <div className="space-y-2">
          {toneShifts.map((ts, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "tone_shift", name: `${ts.from} → ${ts.to}`, content: `Tone shifted from ${ts.from} to ${ts.to}. Trigger: ${ts.trigger}`, practicePrompt: `Practice intentionally shifting from ${ts.from} to ${ts.to} tone in a difficult conversation.` })}
              className="w-full text-left p-3 bg-card border border-border rounded-xl hover:border-yellow-500/30 transition-all"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-yellow-400 capitalize">{ts.from}</span>
                <ArrowRight className="w-3 h-3 text-yellow-400/60" />
                <span className="text-xs font-medium text-yellow-400 capitalize">{ts.to}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">{ts.trigger}</p>
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Vocabulary */}
      <ExtractionSection icon={BookOpen} label="Key Vocabulary" color="text-secondary" count={result.extractedVocabulary.length}>
        <div className="flex flex-wrap gap-1.5">
          {result.extractedVocabulary.map((word, i) => (
            <button
              key={i}
              onClick={() => setDetailItem({ type: "vocabulary", name: word, content: `High-impact vocabulary detected in this communication.`, practicePrompt: `Use "${word}" naturally in three different professional sentences.` })}
              className="text-xs px-2.5 py-1 rounded-full bg-muted text-foreground font-medium border border-border hover:border-secondary/40 hover:text-secondary transition-colors"
            >
              {word}
            </button>
          ))}
        </div>
      </ExtractionSection>

      {/* Strategic Insights */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">Strategic Insights</p>
        <ul className="space-y-2">
          {result.insights.map((insight, i) => (
            <li key={i} className="flex gap-2.5 text-sm">
              <ChevronRight className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
              <span className="text-foreground/85 leading-relaxed">{insight}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Detail modal */}
      {detailItem && <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} />}
    </div>
  );
}

// ─── History Drawer ────────────────────────────────────────────────────────────

function HistoryDrawer({
  history,
  onSelect,
  onClose,
}: {
  history: AnalysisData[];
  onSelect: (item: AnalysisData) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border-l border-border w-full max-w-sm h-full flex flex-col shadow-2xl animate-in slide-in-from-right-4 duration-250">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-sm">Dissection History</h2>
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
              {history.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <Archive className="w-8 h-8 text-muted-foreground/80 mb-2" />
              <p className="text-sm text-muted-foreground/80">No dissections yet</p>
            </div>
          ) : (
            history.map(item => (
              <button
                key={item.id}
                onClick={() => { onSelect(item); onClose(); }}
                className="w-full text-left p-3.5 bg-background border border-border rounded-xl hover:border-primary/40 hover:bg-primary/3 transition-all group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-primary/10 text-primary border-primary/20">
                    {SOURCE_LABELS[(item as AnalysisData & { source?: string }).source ?? "text"] ?? "TEXT"}
                  </span>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${TONE_COLORS[(item as AnalysisData & { overallTone?: string }).overallTone ?? ""] ?? TONE_COLORS.neutral}`}>
                    {(item as AnalysisData & { overallTone?: string }).overallTone}
                  </span>
                  <span className="ml-auto text-[11px] text-muted-foreground font-mono">
                    {item.detectedPatterns.length}p
                  </span>
                </div>
                <p className="text-xs text-foreground/75 line-clamp-2 leading-relaxed group-hover:text-foreground/90 transition-colors">
                  {(item as AnalysisData & { inputText?: string }).inputText ?? "—"}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Dissector() {
  const [mode, setMode] = useState<InputMode>("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [conversation, setConversation] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [result, setResult] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [autoSaveResult, setAutoSaveResult] = useState<AutoSaveResult | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  const { data: history } = useGetDissectorHistory();
  const analyzeText = useAnalyzeContent();

  const autoSave = useMutation({
    mutationFn: async (id: number) => {
      const r = await apiFetch(`/api/dissector/${id}/auto-save`, { method: "POST" });
      if (!r.ok) throw new Error("Auto-save failed");
      return r.json() as Promise<AutoSaveResult>;
    },
    onSuccess: (data) => setAutoSaveResult(data),
  });

  const triggerAutoSave = (analysisResult: AnalysisData) => {
    setResult(analysisResult);
    setError(null);
    setAutoSaveResult(null);
    if (analysisResult.id) autoSave.mutate(analysisResult.id);
  };

  const fromUrl = useMutation({
    mutationFn: async (u: string) => {
      const r = await postJson("/api/dissector/from-url", { url: u }, { quiet: true });
      return r.json() as Promise<AnalysisData>;
    },
    onSuccess: triggerAutoSave,
    onError: (e: Error) => setError(errorMessage(e)),
  });

  const fromFile = useMutation({
    mutationFn: async (f: File) => {
      const { id } = await uploadFile(f, { quiet: true });
      const r = await postJson("/api/dissector/from-file", { fileId: id }, { quiet: true });
      return r.json() as Promise<AnalysisData>;
    },
    onSuccess: triggerAutoSave,
    onError: (e: Error) => setError(errorMessage(e)),
  });

  const fromAudio = useMutation({
    mutationFn: async (f: File) => {
      const { id } = await uploadFile(f, { quiet: true });
      const r = await postJson("/api/dissector/from-audio", { fileId: id }, { quiet: true });
      return r.json() as Promise<AnalysisData>;
    },
    onSuccess: triggerAutoSave,
    onError: (e: Error) => setError(errorMessage(e)),
  });

  const isPending = analyzeText.isPending || fromUrl.isPending || fromFile.isPending || fromAudio.isPending;

  const handleAnalyze = () => {
    setError(null); setAutoSaveResult(null);
    if (mode === "text") {
      if (!text.trim()) return;
      analyzeText.mutate({ data: { text, source: "text" } }, {
        onSuccess: triggerAutoSave,
        onError: (e: Error) => setError(errorMessage(e)),
      });
    } else if (mode === "url") { if (!url.trim()) return; fromUrl.mutate(url); }
    else if (mode === "file") { if (!file) return; fromFile.mutate(file); }
    else if (mode === "audio") { if (!audio) return; fromAudio.mutate(audio); }
    else if (mode === "conversation") {
      if (!conversation.trim()) return;
      analyzeText.mutate({ data: { text: conversation, source: "text" } }, {
        onSuccess: triggerAutoSave,
        onError: (e: Error) => setError(errorMessage(e)),
      });
    }
  };

  const canSubmit = (() => {
    if (isPending) return false;
    if (mode === "text") return text.trim().length > 0;
    if (mode === "url") return url.trim().length > 0;
    if (mode === "file") return !!file;
    if (mode === "audio") return !!audio;
    if (mode === "conversation") return conversation.trim().length > 0;
    return false;
  })();

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Dissector"
        description="Paste a speech, article or conversation, and see the patterns, phrases and structure that make it work. What it finds is saved to your Vault."
      >
        {history && history.length > 0 && (
          <button
            onClick={() => setShowHistory(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-card border border-border rounded-xl text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all shrink-0"
          >
            <History className="w-4 h-4" />
            <span className="font-medium">History</span>
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-muted border border-border">{history.length}</span>
          </button>
        )}
      </PageHeader>

      <div className="grid xl:grid-cols-[1fr_1fr] gap-8 items-start">
        {/* ── Left: input panel ─────────────────────────────── */}
        <div className="space-y-5">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {MODES.map(m => (
              <button
                key={m.id}
                onClick={() => { setMode(m.id); setError(null); }}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all duration-150 ${
                  mode === m.id
                    ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                    : "bg-card border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <m.icon className="w-4 h-4" />
                <span className="text-[11px] font-semibold leading-tight">{m.label}</span>
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">{MODES.find(m => m.id === mode)?.description}</p>

          <div className="space-y-3">
            {mode === "text" && (
              <Textarea
                placeholder="Paste an email, speech, article, message…"
                className="min-h-[220px] resize-none text-sm bg-card border-border"
                value={text}
                onChange={e => setText(e.target.value)}
              />
            )}

            {mode === "conversation" && (
              <Textarea
                placeholder={"Paste a conversation thread here…\n\nWorks with:\n• WhatsApp / iMessage exports\n• Slack channel snippets\n• Email threads\n• Your own writing samples"}
                className="min-h-[220px] resize-none text-sm bg-card border-border font-mono"
                value={conversation}
                onChange={e => setConversation(e.target.value)}
              />
            )}

            {mode === "url" && (
              <div className="space-y-3">
                <Input
                  placeholder="https://youtube.com/watch?v=... or any article URL"
                  className="h-12 bg-card border-border text-sm"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAnalyze()}
                />
                <div className="flex flex-wrap gap-2">
                  {["YouTube video", "Blog post", "Interview transcript", "News article"].map(ex => (
                    <span key={ex} className="text-[11px] px-2 py-1 rounded-full bg-muted text-muted-foreground border border-border">{ex}</span>
                  ))}
                </div>
              </div>
            )}

            {(mode === "file" || mode === "audio") && (() => {
              const isAudio = mode === "audio";
              const fileState = isAudio ? audio : file;
              const setFileState = isAudio ? setAudio : setFile;
              const inputRef = isAudio ? audioRef : fileRef;
              const accept = isAudio ? ".mp3,.wav,.m4a,.ogg,.webm,.flac" : ".pdf,.doc,.docx,.txt,.md";
              const Icon = isAudio ? Mic : Upload;
              const hint = isAudio ? "MP3 · WAV · M4A · OGG — transcribed with AI then dissected" : "PDF · DOCX · TXT — up to 50 MB";

              return (
                <div
                  className="border-2 border-dashed border-border rounded-xl p-10 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setFileState(f); }}
                >
                  <input ref={inputRef} type="file" accept={accept} className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) setFileState(f); }} />
                  {fileState ? (
                    <div className="flex items-center justify-center gap-3">
                      <Check className="w-5 h-5 text-green-500" />
                      <div className="text-left">
                        <p className="text-sm font-semibold">{fileState.name}</p>
                        <p className="text-xs text-muted-foreground">{(fileState.size / 1024).toFixed(0)} KB</p>
                      </div>
                      <button className="text-xs text-muted-foreground hover:text-foreground underline ml-2"
                        onClick={e => { e.stopPropagation(); setFileState(null); }}>Change</button>
                    </div>
                  ) : (
                    <>
                      <Icon className="w-8 h-8 mx-auto mb-3 text-muted-foreground/80" />
                      <p className="text-sm font-medium text-muted-foreground">Drop here or click to browse</p>
                      <p className="text-xs text-muted-foreground/80 mt-1">{hint}</p>
                    </>
                  )}
                </div>
              );
            })()}

            {error && (
              <div className="flex items-start gap-2.5 p-3 bg-destructive/10 border border-destructive/25 rounded-lg text-sm text-destructive">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button className="w-full h-12 text-sm font-semibold group" onClick={handleAnalyze} disabled={!canSubmit}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Activity className="w-4 h-4 animate-spin" />
                  {mode === "url" ? "Extracting & analyzing…" : mode === "audio" ? "Transcribing & analyzing…" : "Analyzing…"}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 group-hover:text-secondary transition-colors" />
                  Dissect Communication
                </span>
              )}
            </Button>
          </div>

          {/* Extraction types legend */}
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
              const Icon = cfg.icon;
              return (
                <div key={type} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium ${cfg.color}`}>
                  <Icon className="w-2.5 h-2.5 shrink-0" />
                  {cfg.label}
                </div>
              );
            })}
          </div>

        </div>

        {/* ── Right: results panel ─────────────────── */}
        <div className="xl:sticky xl:top-4">
          {result ? (
            <div className="bg-card border border-border rounded-2xl p-6">
              <AnalysisPanel
                result={result}
                autoSave={autoSave}
                autoSaveResult={autoSaveResult}
              />
            </div>
          ) : (
            <div className="h-80 xl:h-[560px] flex flex-col items-center justify-center border-2 border-dashed border-border rounded-2xl p-12 text-center">
              <Microscope className="w-12 h-12 mb-4 text-muted-foreground/80" />
              <p className="font-semibold text-muted-foreground/80">Awaiting input</p>
              <p className="text-xs text-muted-foreground/80 mt-1 max-w-xs leading-relaxed">
                Feed in any communication — results across 6 intelligence categories appear here, all auto-saved to your Vault.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2 text-left w-full max-w-xs">
                {[
                  { icon: Tag, label: "Patterns", detail: "10 named techniques" },
                  { icon: MessageSquare, label: "Phrases", detail: "Verbatim, reusable" },
                  { icon: GitBranch, label: "Connectors", detail: "Transition logic" },
                  { icon: Hash, label: "Structures", detail: "Sentence frameworks" },
                  { icon: Shuffle, label: "Tone Shifts", detail: "Register changes" },
                  { icon: BookOpen, label: "Vocabulary", detail: "Power words" },
                ].map(({ icon: Icon, label, detail }) => (
                  <div key={label} className="flex items-start gap-2 p-2.5 bg-muted/30 rounded-lg border border-border/50">
                    <Icon className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-semibold text-foreground/70">{label}</p>
                      <p className="text-[11px] text-muted-foreground">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* History Drawer */}
      {showHistory && (
        <HistoryDrawer
          history={(history ?? []) as AnalysisData[]}
          onSelect={item => { setResult(item); setAutoSaveResult(null); }}
          onClose={() => setShowHistory(false)}
        />
      )}
    </div>
  );
}
