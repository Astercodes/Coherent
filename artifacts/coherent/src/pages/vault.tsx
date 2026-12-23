import { HeaderStats, PageHeader } from "@/components/layout/page-header";
import { apiFetch } from "@/lib/api";
import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Archive, BookOpen, ChevronRight, FolderOpen, GitBranch, Hash, Info, Loader2,
  MessageSquare, Plus, RefreshCw, Search, Shuffle, Sparkles, Star, Tag, Target,
  Trash2, X, Zap, AlertTriangle, ArrowRight, Trophy, Lightbulb, Pin, Pencil,
  CheckCircle2, TrendingUp, Clock, Eye, Play, RotateCcw, ChevronDown, ChevronUp,
  Mic, Volume2, VolumeX, Square,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type VaultItemType = "pattern" | "vocabulary" | "template" | "phrase" | "connector" | "structure" | "tone_shift";

type VaultItem = {
  id: number;
  dissectionId: number | null;
  type: VaultItemType;
  name: string;
  content: string;
  formula: string;
  explanation: string;
  examples: string[];
  practicePrompt: string;
  category: string;
  secondaryTags: string[];
  tone: string;
  isFavorite: boolean;
  usageCount: number;
  createdAt: string;
  sourcePerson: string;
  difficulty: string;
  languageCategory: string;
  formality: string;
  lastReviewedAt: string | null;
  masteryScore: number;
};

type VaultCollection = {
  id: number;
  name: string;
  description: string;
  emoji: string;
  color: string;
  isPinned: boolean;
  itemCount: number;
  createdAt: string;
};

type VaultStats = {
  totalVaultItems: number;
  favoritesCount: number;
  collectionsCount: number;
  neverPracticedCount: number;
  typeCounts: Record<string, number>;
  categoryCounts: Record<string, number>;
  gaps: string[];
};

type DiscoveryData = {
  neverPracticed: VaultItem[];
  needsReview: VaultItem[];
  mostUsed: VaultItem[];
  missingTypes: string[];
  randomPick: VaultItem | null;
  total: number;
};

type SwapSuggestion = {
  weakPhrase: string;
  replacement: string;
  vaultItemId: number;
  vaultItemName: string;
  type: string;
  reason: string;
};

type ScenarioData = {
  scenario: string;
  context: string;
  challenge: string;
  hint: string;
};

type ScenarioResult = {
  overallScore: number;
  scores: { coherence: number; structure: number; persuasion: number; tone: number };
  feedback: string;
  strengths: string[];
  improvements: string[];
  vaultSuggestions: string[];
};

// ─── Config ───────────────────────────────────────────────────────────────────

const TYPE_CFG: Record<VaultItemType, {
  label: string; plural: string;
  color: string; bg: string; border: string; accent: string;
  icon: React.ComponentType<{ className?: string }>;
}> = {
  pattern:    { label: "Pattern",    plural: "Patterns",    color: "text-primary",     bg: "bg-primary/10",     border: "border-primary/20",     accent: "bg-primary",      icon: Tag },
  phrase:     { label: "Phrase",     plural: "Phrases",     color: "text-blue-400",    bg: "bg-blue-500/10",    border: "border-blue-500/20",    accent: "bg-blue-500",     icon: MessageSquare },
  connector:  { label: "Connector",  plural: "Connectors",  color: "text-teal-400",    bg: "bg-teal-500/10",    border: "border-teal-500/20",    accent: "bg-teal-500",     icon: GitBranch },
  structure:  { label: "Structure",  plural: "Structures",  color: "text-purple-400",  bg: "bg-purple-500/10",  border: "border-purple-500/20",  accent: "bg-purple-500",   icon: Hash },
  tone_shift: { label: "Tone Shift", plural: "Tone Shifts", color: "text-yellow-400",  bg: "bg-yellow-500/10",  border: "border-yellow-500/20",  accent: "bg-yellow-500",   icon: Shuffle },
  vocabulary: { label: "Vocabulary", plural: "Vocabulary",  color: "text-secondary",   bg: "bg-secondary/10",   border: "border-secondary/20",   accent: "bg-secondary",    icon: BookOpen },
  template:   { label: "Template",   plural: "Templates",   color: "text-violet-400",  bg: "bg-violet-500/10",  border: "border-violet-500/20",  accent: "bg-violet-500",   icon: Tag },
};

const COLLECTION_COLORS: { key: string; label: string; cls: string; accent: string }[] = [
  { key: "orange",  label: "Orange",  cls: "bg-orange-500/20 border-orange-500/40",  accent: "bg-orange-500" },
  { key: "blue",    label: "Blue",    cls: "bg-blue-500/20 border-blue-500/40",      accent: "bg-blue-500" },
  { key: "purple",  label: "Purple",  cls: "bg-purple-500/20 border-purple-500/40",  accent: "bg-purple-500" },
  { key: "teal",    label: "Teal",    cls: "bg-teal-500/20 border-teal-500/40",      accent: "bg-teal-500" },
  { key: "yellow",  label: "Yellow",  cls: "bg-yellow-500/20 border-yellow-500/40",  accent: "bg-yellow-500" },
  { key: "pink",    label: "Pink",    cls: "bg-pink-500/20 border-pink-500/40",      accent: "bg-pink-500" },
];

const COL_COLOR = (key: string) => COLLECTION_COLORS.find(c => c.key === key) ?? COLLECTION_COLORS[0]!;

const EMOJIS = ["📁", "⚡", "🎯", "💡", "🔥", "🌟", "💬", "🏆", "🛡️", "🎤", "🤝", "🧠", "📊", "🎭", "✨", "💼", "🚀"];

type TabId = "all" | VaultItemType | "collections" | "favorites" | "discovery" | "swap" | "scenario";

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; group: string }[] = [
  { id: "all",        label: "All Items",   icon: Archive,     group: "items" },
  { id: "pattern",    label: "Patterns",    icon: Tag,         group: "items" },
  { id: "phrase",     label: "Phrases",     icon: MessageSquare, group: "items" },
  { id: "connector",  label: "Connectors",  icon: GitBranch,   group: "items" },
  { id: "structure",  label: "Structures",  icon: Hash,        group: "items" },
  { id: "tone_shift", label: "Tone Shifts", icon: Shuffle,     group: "items" },
  { id: "vocabulary", label: "Vocabulary",  icon: BookOpen,    group: "items" },
  { id: "collections",label: "Collections", icon: FolderOpen,  group: "organize" },
  { id: "favorites",  label: "Favorites",   icon: Star,        group: "organize" },
  { id: "discovery",  label: "Discovery",   icon: Sparkles,    group: "intelligence" },
  { id: "swap",       label: "Swap Mode",   icon: RefreshCw,   group: "modes" },
  { id: "scenario",   label: "Scenario",    icon: Target,      group: "modes" },
];

// ─── API Hooks ────────────────────────────────────────────────────────────────

function useVaultItems(params?: { type?: string; favorites?: boolean; q?: string; collectionId?: number }) {
  const qs = new URLSearchParams();
  if (params?.type) qs.set("type", params.type);
  if (params?.favorites) qs.set("favorites", "true");
  if (params?.q) qs.set("q", params.q);
  if (params?.collectionId) qs.set("collectionId", String(params.collectionId));
  return useQuery<VaultItem[]>({
    queryKey: ["vault-items", params],
    queryFn: async () => {
      const r = await apiFetch(`/api/vault/items?${qs}`);
      return r.json() as Promise<VaultItem[]>;
    },
  });
}

function useVaultStats() {
  return useQuery<VaultStats>({
    queryKey: ["vault-stats"],
    queryFn: async () => (await apiFetch("/api/vault/stats")).json() as Promise<VaultStats>,
  });
}

function useCollections() {
  return useQuery<VaultCollection[]>({
    queryKey: ["vault-collections"],
    queryFn: async () => (await apiFetch("/api/vault/collections")).json() as Promise<VaultCollection[]>,
  });
}

function useDiscovery() {
  return useQuery<DiscoveryData>({
    queryKey: ["vault-discovery"],
    queryFn: async () => (await apiFetch("/api/vault/discovery")).json() as Promise<DiscoveryData>,
    staleTime: 60_000,
  });
}

// ─── VaultItemCard ────────────────────────────────────────────────────────────

function VaultItemCard({
  item, onClick, onToggleFavorite, onDelete, compact = false,
}: {
  item: VaultItem;
  onClick: (item: VaultItem) => void;
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => void;
  compact?: boolean;
}) {
  const cfg = TYPE_CFG[item.type] ?? TYPE_CFG.pattern;
  const Icon = cfg.icon;

  return (
    <div
      onClick={() => onClick(item)}
      className="group relative bg-card border border-border rounded-2xl overflow-hidden cursor-pointer hover:border-primary/30 hover:shadow-lg hover:shadow-black/20 transition-all duration-200"
    >
      <div className={`h-0.5 w-full ${cfg.accent}`} />
      <div className={cn("p-4 space-y-3", compact && "p-3 space-y-2")}>
        <div className="flex items-start justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
            <Icon className="w-2.5 h-2.5" />
            {cfg.label}
          </span>
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={e => { e.stopPropagation(); onToggleFavorite(item.id); }}
              className={`p-1.5 rounded-lg transition-colors ${item.isFavorite ? "text-yellow-400" : "text-muted-foreground/80 hover:text-yellow-400"}`}
            >
              <Star className={`w-3.5 h-3.5 ${item.isFavorite ? "fill-current" : ""}`} />
            </button>
            <button
              onClick={e => { e.stopPropagation(); onDelete(item.id); }}
              className="p-1.5 rounded-lg text-muted-foreground/80 hover:text-destructive transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          {item.isFavorite && <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400 shrink-0 group-hover:hidden" />}
        </div>

        <h3 className={cn("font-semibold leading-snug", compact ? "text-xs" : "text-sm")}>{item.name}</h3>
        <p className={cn("text-muted-foreground leading-relaxed line-clamp-2", compact ? "text-[11px]" : "text-xs")}>{item.content}</p>

        {item.formula && !compact && (
          <div className={`px-2.5 py-1.5 ${cfg.bg} border ${cfg.border} rounded-lg font-mono text-[11px] ${cfg.color} truncate`}>
            {item.formula}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="flex flex-wrap gap-1">
            {item.secondaryTags.slice(0, 2).map(tag => (
              <span key={tag} className="text-[11px] px-1.5 py-0.5 rounded-full bg-muted/60 text-muted-foreground border border-border/60">{tag}</span>
            ))}
            {item.sourcePerson && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-muted/60 text-primary/70 border border-border/60">{item.sourcePerson}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {item.usageCount > 0 && <span className="text-[11px] text-muted-foreground/80">{item.usageCount}×</span>}
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/80 group-hover:text-primary/60 transition-colors" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Drill Types ──────────────────────────────────────────────────────────────

type DrillData = { scenario: string; instruction: string; tip: string };
type DrillResult = {
  score: number; usedCorrectly: boolean; naturalness: "natural" | "forced" | "missing";
  feedback: string; encouragement: string; newMasteryScore: number;
};

type VoiceStyle = "professional" | "natural" | "confident" | "calm" | "energetic";

type DrillHistoryEntry = {
  id: number; vaultItemId: number; scenario: string; response: string;
  score: number; feedback: string; encouragement: string; naturalness: string;
  masteryScoreAfter: number; voiceStyle: string; audioData: string | null;
  createdAt: string;
};

const VOICE_STYLES: { id: VoiceStyle; label: string }[] = [
  { id: "professional", label: "Professional" },
  { id: "natural",      label: "Natural" },
  { id: "confident",    label: "Confident" },
  { id: "calm",         label: "Calm" },
  { id: "energetic",    label: "Energetic" },
];

const WAVEFORM_BARS = [40, 65, 90, 75, 50, 85, 60, 95, 45, 70, 80, 55, 75, 65, 85];

// ─── Drill History List ───────────────────────────────────────────────────────

type ScoreFilter = "all" | "high" | "mid" | "low";
type RetryMode = "fresh" | "guided" | "shadow";

type RetryCoachingPanel = {
  score: number;
  feedback: string;
  encouragement: string;
  response: string;
  voiceStyle: VoiceStyle;
};

function DrillHistoryList({ itemId, onRetry }: {
  itemId: number;
  onRetry: (entry: DrillHistoryEntry, mode: RetryMode) => void;
}) {
  const { data: history, isLoading } = useQuery<DrillHistoryEntry[]>({
    queryKey: ["vault-drill-history", itemId],
    queryFn: async () => (await apiFetch(`/api/vault/items/${itemId}/drill/history`)).json() as Promise<DrillHistoryEntry[]>,
  });

  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>("all");
  const [playingTTS, setPlayingTTS]   = useState<number | null>(null);
  const [playingRec, setPlayingRec]   = useState<number | null>(null);
  const [expanded, setExpanded]       = useState<number | null>(null);
  const audioRefs = useRef<Record<number, HTMLAudioElement>>({});

  // Group entries by scenario for progression tracking (sorted oldest-first)
  const scenarioGroups = useMemo(() => {
    const groups: Record<string, DrillHistoryEntry[]> = {};
    const sorted = [...(history ?? [])].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    sorted.forEach(e => {
      const key = e.scenario.trim();
      if (!groups[key]) groups[key] = [];
      groups[key].push(e);
    });
    return groups;
  }, [history]);

  const getAttemptInfo = (entry: DrillHistoryEntry) => {
    const group = scenarioGroups[entry.scenario.trim()] ?? [];
    if (group.length <= 1) return null;
    const idx = group.findIndex(e => e.id === entry.id);
    const first = group[0];
    const delta = entry.score - first.score;
    return { attemptNum: idx + 1, total: group.length, delta, firstScore: first.score };
  };

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      Object.values(audioRefs.current).forEach(a => { try { a.pause(); } catch { /* ignore */ } });
    };
  }, []);

  const TTS_RATES:   Record<string, number> = { professional: 0.9, natural: 1.0, confident: 1.05, calm: 0.85, energetic: 1.1 };
  const TTS_PITCHES: Record<string, number> = { professional: 1.0, natural: 1.0, confident: 1.1,  calm: 0.85, energetic: 1.15 };

  const replayTTS = (entry: DrillHistoryEntry) => {
    // Stop recording playback first
    if (audioRefs.current[entry.id]) { audioRefs.current[entry.id].pause(); }
    setPlayingRec(null);
    window.speechSynthesis.cancel();
    if (playingTTS === entry.id) { setPlayingTTS(null); return; }
    const utt = new SpeechSynthesisUtterance(entry.response);
    const voices = window.speechSynthesis.getVoices();
    if (entry.voiceStyle === "professional") {
      const v = voices.find(v => v.name.includes("Google UK") || v.name.includes("Daniel"));
      if (v) utt.voice = v;
    }
    utt.rate  = TTS_RATES[entry.voiceStyle]   ?? 1.0;
    utt.pitch = TTS_PITCHES[entry.voiceStyle] ?? 1.0;
    utt.onend   = () => setPlayingTTS(null);
    utt.onerror = () => setPlayingTTS(null);
    window.speechSynthesis.speak(utt);
    setPlayingTTS(entry.id);
  };

  const replayRecording = (entry: DrillHistoryEntry) => {
    if (!entry.audioData) return;
    window.speechSynthesis.cancel();
    setPlayingTTS(null);
    // Stop all other recordings
    Object.entries(audioRefs.current).forEach(([k, a]) => {
      if (Number(k) !== entry.id) { try { a.pause(); } catch { /* ignore */ } }
    });
    if (playingRec === entry.id) {
      audioRefs.current[entry.id]?.pause();
      setPlayingRec(null);
      return;
    }
    if (!audioRefs.current[entry.id]) {
      audioRefs.current[entry.id] = new Audio(entry.audioData);
    } else {
      audioRefs.current[entry.id].src = entry.audioData;
    }
    audioRefs.current[entry.id].onended  = () => setPlayingRec(null);
    audioRefs.current[entry.id].onpause  = () => setPlayingRec(null);
    void audioRefs.current[entry.id].play().catch(() => setPlayingRec(null));
    setPlayingRec(entry.id);
  };

  const nc = {
    natural: { color: "text-green-400", label: "Natural ✓" },
    forced:  { color: "text-yellow-400", label: "Forced ⚡" },
    missing: { color: "text-red-400",    label: "Not detected ✗" },
  } as const;

  const filtered = (history ?? []).filter(e => {
    if (scoreFilter === "high") return e.score >= 80;
    if (scoreFilter === "mid")  return e.score >= 55 && e.score < 80;
    if (scoreFilter === "low")  return e.score < 55;
    return true;
  });

  if (isLoading) return (
    <div className="flex items-center gap-2 text-muted-foreground py-3">
      <Loader2 className="w-3.5 h-3.5 animate-spin" /><span className="text-xs">Loading archive…</span>
    </div>
  );

  if (!history?.length) return (
    <p className="text-xs text-muted-foreground/80 italic py-2">
      No drill attempts yet. Complete a drill to start your rehearsal archive.
    </p>
  );

  return (
    <div className="space-y-4">
      {/* Score filter bar */}
      <div className="flex gap-0.5 p-0.5 bg-muted/20 rounded-lg border border-border/40">
        {([["all","All"], ["high","80+"], ["mid","55–79"], ["low","<55"]] as [ScoreFilter, string][]).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setScoreFilter(k)}
            className={cn(
              "flex-1 text-[11px] py-1 rounded-md font-medium transition-all",
              scoreFilter === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-xs text-muted-foreground/80 italic text-center py-2">No entries at this score range.</p>
      )}

      {filtered.map(entry => {
        const isExpanded = expanded === entry.id;
        const attemptInfo = getAttemptInfo(entry);
        return (
          <div key={entry.id} className="rounded-xl border border-border/60 overflow-hidden bg-muted/10">
            {/* Header strip */}
            <button
              onClick={() => setExpanded(isExpanded ? null : entry.id)}
              className={cn(
                "flex items-center justify-between w-full px-3 py-2.5 border-b border-border/40 text-left transition-colors hover:bg-muted/20",
                entry.score >= 80 ? "bg-green-500/5" : entry.score >= 55 ? "bg-yellow-500/5" : "bg-red-500/5"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className={cn(
                  "text-[11px] font-black px-2 py-0.5 rounded-full shrink-0",
                  entry.score >= 80 ? "bg-green-500/15 text-green-400"
                    : entry.score >= 55 ? "bg-yellow-500/15 text-yellow-400"
                    : "bg-red-500/15 text-red-400"
                )}>{entry.score}</span>
                {attemptInfo && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground/80 shrink-0 font-medium whitespace-nowrap">
                    #{attemptInfo.attemptNum}/{attemptInfo.total}
                    {attemptInfo.attemptNum > 1 && attemptInfo.delta !== 0 && (
                      <span className={attemptInfo.delta > 0 ? " text-green-400/70" : " text-red-400/70"}>
                        {" "}{attemptInfo.delta > 0 ? `+${attemptInfo.delta}` : attemptInfo.delta}
                      </span>
                    )}
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground/70 truncate">{entry.scenario.slice(0, 55)}{entry.scenario.length > 55 ? "…" : ""}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-[11px] text-muted-foreground/80">
                  {new Date(entry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
                <ChevronDown className={cn("w-3 h-3 text-muted-foreground/80 transition-transform", isExpanded && "rotate-180")} />
              </div>
            </button>

            {/* Expanded content */}
            {isExpanded && (
              <div className="p-3 space-y-3">
                {/* Scenario */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-1">Scenario</p>
                  <p className="text-[11px] text-foreground/75 leading-relaxed italic">"{entry.scenario}"</p>
                </div>

                {/* Your response */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-1">Your Response</p>
                  <p className="text-[11px] text-foreground/80 leading-relaxed">"{entry.response}"</p>
                </div>

                {/* Comparison playback controls */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                    Compare Delivery
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => replayTTS(entry)}
                      className={cn(
                        "flex items-center gap-1.5 text-[11px] px-2.5 py-2 rounded-lg border justify-center transition-all",
                        playingTTS === entry.id
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                      )}
                    >
                      <Volume2 className="w-3 h-3" />
                      {playingTTS === entry.id ? "■ Stop" : "▶ AI Voice"}
                    </button>
                    {entry.audioData ? (
                      <button
                        onClick={() => replayRecording(entry)}
                        className={cn(
                          "flex items-center gap-1.5 text-[11px] px-2.5 py-2 rounded-lg border justify-center transition-all",
                          playingRec === entry.id
                            ? "border-green-500/40 bg-green-500/10 text-green-400"
                            : "border-border bg-muted/20 text-muted-foreground hover:border-green-500/30 hover:text-foreground"
                        )}
                      >
                        <Mic className="w-3 h-3" />
                        {playingRec === entry.id ? "■ Stop" : "▶ My Voice"}
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground/80 border border-dashed border-border/30 rounded-lg px-2.5 py-2">
                        <Mic className="w-3 h-3" /> No Recording
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground/80 text-center">
                    Voice: {entry.voiceStyle} · Mastery → {entry.masteryScoreAfter}%
                  </p>
                </div>

                {/* Feedback + naturalness */}
                <div className="pt-2 border-t border-border/30 space-y-1">
                  <p className="text-[11px] text-foreground/75 leading-relaxed">{entry.feedback}</p>
                  <p className="text-[11px] text-primary/60 italic">{entry.encouragement}</p>
                  <span className={`text-[11px] font-medium ${nc[entry.naturalness as keyof typeof nc]?.color ?? "text-muted-foreground"}`}>
                    {nc[entry.naturalness as keyof typeof nc]?.label ?? entry.naturalness}
                  </span>
                </div>

                {/* Retry section */}
                <div className="pt-2 border-t border-border/40 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">Retry This Scenario</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => onRetry(entry, "fresh")}
                      className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Start Fresh
                    </button>
                    <button
                      onClick={() => onRetry(entry, "guided")}
                      className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:border-yellow-500/30 hover:text-yellow-400 transition-all"
                    >
                      <Lightbulb className="w-3 h-3" />
                      Guided
                    </button>
                    <button
                      onClick={() => onRetry(entry, "shadow")}
                      className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all"
                    >
                      <Volume2 className="w-3 h-3" />
                      Shadow
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 -mt-1">
                    <p className="text-[11px] text-muted-foreground/80 text-center">No hints</p>
                    <p className="text-[11px] text-muted-foreground/80 text-center">Feedback visible</p>
                    <p className="text-[11px] text-muted-foreground/80 text-center">Listen, then speak</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Item Detail Modal ────────────────────────────────────────────────────────

function getEmojiForCollection(name: string): string {
  const l = name.toLowerCase();
  if (l.includes("leader") || l.includes("executive")) return "🏆";
  if (l.includes("negotiat") || l.includes("pitch") || l.includes("investor")) return "🤝";
  if (l.includes("conflict") || l.includes("difficult") || l.includes("pressure")) return "🔥";
  if (l.includes("emotion") || l.includes("empathy")) return "💙";
  if (l.includes("career") || l.includes("interview")) return "💼";
  if (l.includes("story")) return "🎭";
  if (l.includes("persuasion") || l.includes("influence")) return "⚡";
  if (l.includes("team") || l.includes("communication")) return "💬";
  if (l.includes("strategy") || l.includes("strategic")) return "🎯";
  return "📁";
}

function getMasteryColor(score: number) {
  if (score >= 80) return "text-green-400";
  if (score >= 50) return "text-yellow-400";
  return "text-orange-400";
}

function getMasteryLabel(score: number) {
  if (score >= 80) return "Mastered";
  if (score >= 50) return "Developing";
  return "Beginner";
}

function getLastReviewedLabel(date: string | null): string {
  if (!date) return "Never practiced";
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

function ItemDetailModal({
  item, onClose, onToggleFavorite, onDelete, collections, onAddToCollection, onRemoveFromCollection,
}: {
  item: VaultItem;
  onClose: () => void;
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => void;
  collections: VaultCollection[];
  onAddToCollection: (collectionId: number, vaultItemId: number) => void;
  onRemoveFromCollection: (collectionId: number, vaultItemId: number) => void;
}) {
  const qc = useQueryClient();
  const cfg = TYPE_CFG[item.type] ?? TYPE_CFG.pattern;
  const Icon = cfg.icon;

  // Tabs
  const [activeTab, setActiveTab] = useState<"info" | "practice">("info");

  // Local item state — updated immediately after drill evaluation
  const [localItem, setLocalItem] = useState(item);

  // Collection state
  const [showCollections, setShowCollections] = useState(false);
  const [itemCollections, setItemCollections] = useState<number[]>([]);
  const [suggestedNames, setSuggestedNames] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [creatingCollection, setCreatingCollection] = useState<string | null>(null);
  const [addedSuggestions, setAddedSuggestions] = useState<string[]>([]);

  // Drill state
  const [drill, setDrill] = useState<DrillData | null>(null);
  const [drillResponse, setDrillResponse] = useState("");
  const [drillResult, setDrillResult] = useState<DrillResult | null>(null);
  const [showTip, setShowTip] = useState(false);

  // ── TTS ──────────────────────────────────────────────────────────────────────
  const [voiceStyle, setVoiceStyle] = useState<VoiceStyle>("natural");
  const [isSpeaking, setIsSpeaking] = useState(false);
  // ── Recording ────────────────────────────────────────────────────────────────
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  // ── History ───────────────────────────────────────────────────────────────────
  const [showHistory, setShowHistory] = useState(false);

  // ── Retry ─────────────────────────────────────────────────────────────────────
  const [retryCoachingPanel, setRetryCoachingPanel] = useState<RetryCoachingPanel | null>(null);
  const [retryMode, setRetryMode] = useState<RetryMode | null>(null);

  // Cleanup TTS + recording on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
      try { if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop(); } catch { /* ignore */ }
      audioPlayerRef.current?.pause();
    };
  }, []);

  // Load which collections this item belongs to
  useEffect(() => {
    void (async () => {
      const results = await Promise.all(
        collections.map(async col => {
          const r = await apiFetch(`/api/vault/items?collectionId=${col.id}`);
          const items: VaultItem[] = await r.json() as VaultItem[];
          return { colId: col.id, has: items.some(i => i.id === item.id) };
        })
      );
      setItemCollections(results.filter(r => r.has).map(r => r.colId));
    })();
  }, [item.id, collections]);

  // Auto-load AI suggestions when collection panel opens
  useEffect(() => {
    if (showCollections && suggestedNames.length === 0 && !loadingSuggestions) {
      void (async () => {
        setLoadingSuggestions(true);
        try {
          const r = await apiFetch(`/api/vault/items/${item.id}/suggest-collections`, { method: "POST" });
          const data = await r.json() as { suggestedNames: string[] };
          setSuggestedNames(data.suggestedNames ?? []);
        } catch {
          setSuggestedNames([]);
        } finally {
          setLoadingSuggestions(false);
        }
      })();
    }
  }, [showCollections, item.id, suggestedNames.length, loadingSuggestions]);

  const toggleCollection = (colId: number) => {
    if (itemCollections.includes(colId)) {
      onRemoveFromCollection(colId, item.id);
      setItemCollections(prev => prev.filter(id => id !== colId));
    } else {
      onAddToCollection(colId, item.id);
      setItemCollections(prev => [...prev, colId]);
    }
  };

  const createAndAdd = async (name: string) => {
    setCreatingCollection(name);
    try {
      const r = await apiFetch("/api/vault/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, emoji: getEmojiForCollection(name), color: "orange" }),
      });
      const newCol = await r.json() as VaultCollection;
      await apiFetch(`/api/vault/collections/${newCol.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vaultItemId: item.id }),
      });
      setItemCollections(prev => [...prev, newCol.id]);
      setAddedSuggestions(prev => [...prev, name]);
      void qc.invalidateQueries({ queryKey: ["vault-collections"] });
      void qc.invalidateQueries({ queryKey: ["vault-stats"] });
    } finally {
      setCreatingCollection(null);
    }
  };

  // ── TTS functions ──────────────────────────────────────────────────────────
  const speakText = (text: string) => {
    if (!text.trim() || typeof window === "undefined") return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const rates: Record<VoiceStyle, number> = { professional: 0.9, natural: 1.0, confident: 1.05, calm: 0.85, energetic: 1.1 };
    const pitches: Record<VoiceStyle, number> = { professional: 1.0, natural: 1.0, confident: 1.1, calm: 0.85, energetic: 1.15 };
    const voices = window.speechSynthesis.getVoices();
    const voicePref: Record<VoiceStyle, SpeechSynthesisVoice | undefined> = {
      professional: voices.find(v => v.name.includes("Google UK") || v.name.includes("Daniel")),
      natural:      voices.find(v => v.lang === "en-US"),
      confident:    voices.find(v => v.lang.startsWith("en")),
      calm:         voices.find(v => v.lang.startsWith("en")),
      energetic:    voices.find(v => v.lang.startsWith("en")),
    };
    const picked = voicePref[voiceStyle];
    if (picked) utt.voice = picked;
    utt.rate = rates[voiceStyle];
    utt.pitch = pitches[voiceStyle];
    utt.onstart = () => setIsSpeaking(true);
    utt.onend   = () => setIsSpeaking(false);
    utt.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utt);
  };

  const stopSpeaking = () => { window.speechSynthesis.cancel(); setIsSpeaking(false); };

  // ── Recording functions ────────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType });
        setRecordingUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
    } catch { /* microphone denied */ }
  };

  const stopRecording = () => {
    try { if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop(); } catch { /* ignore */ }
    setIsRecording(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const playRecording = () => {
    if (!recordingUrl) return;
    if (!audioPlayerRef.current) audioPlayerRef.current = new Audio();
    audioPlayerRef.current.src = recordingUrl;
    audioPlayerRef.current.onended  = () => setIsPlayingRecording(false);
    audioPlayerRef.current.onpause  = () => setIsPlayingRecording(false);
    void audioPlayerRef.current.play().catch(() => setIsPlayingRecording(false));
    setIsPlayingRecording(true);
  };

  const stopPlayingRecording = () => { audioPlayerRef.current?.pause(); setIsPlayingRecording(false); };

  const formatRecTime = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  // ── Retry handler ─────────────────────────────────────────────────────────────
  const handleRetryFromHistory = (entry: DrillHistoryEntry, mode: RetryMode) => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    audioPlayerRef.current?.pause();
    setIsPlayingRecording(false);
    setIsRecording(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setDrill({ scenario: entry.scenario, instruction: "Retry: use this vault item naturally in your response.", tip: "" });
    setDrillResponse("");
    setDrillResult(null);
    setRecordingUrl(null);
    setShowTip(false);
    setRetryMode(mode);
    if (mode !== "fresh") {
      setRetryCoachingPanel({
        score: entry.score, feedback: entry.feedback, encouragement: entry.encouragement,
        response: entry.response, voiceStyle: (entry.voiceStyle as VoiceStyle) ?? "natural",
      });
    } else {
      setRetryCoachingPanel(null);
    }
    setActiveTab("practice");
    setShowHistory(false);
  };

  // ── Shadow mode: auto-play previous response TTS when drill loads ─────────────
  useEffect(() => {
    if (retryMode === "shadow" && retryCoachingPanel && drill) {
      const t = setTimeout(() => speakText(retryCoachingPanel.response), 700);
      return () => clearTimeout(t);
    }
    return undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryMode, retryCoachingPanel?.response, !!drill]);

  // Drill mutations
  const generateDrill = useMutation({
    mutationFn: async () => {
      const r = await apiFetch(`/api/vault/items/${item.id}/drill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "generate" }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json() as Promise<DrillData>;
    },
    onSuccess: data => {
      setDrill(data); setDrillResponse(""); setDrillResult(null); setShowTip(false);
      setRecordingUrl(null); setIsPlayingRecording(false); stopSpeaking();
    },
  });

  const evaluateDrill = useMutation({
    mutationFn: async () => {
      let audioData: string | null = null;
      if (recordingUrl) {
        try {
          const resp = await fetch(recordingUrl);
          const blob = await resp.blob();
          audioData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } catch { /* ignore — recording optional */ }
      }
      const r = await apiFetch(`/api/vault/items/${item.id}/drill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "evaluate", scenario: drill?.scenario, response: drillResponse, voiceStyle, audioData }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json() as Promise<DrillResult>;
    },
    onSuccess: data => {
      setDrillResult(data);
      setLocalItem(prev => ({
        ...prev,
        masteryScore: data.newMasteryScore,
        usageCount: prev.usageCount + 1,
        lastReviewedAt: new Date().toISOString(),
      }));
      void qc.invalidateQueries({ queryKey: ["vault-items"] });
      void qc.invalidateQueries({ queryKey: ["vault-stats"] });
      void qc.invalidateQueries({ queryKey: ["vault-discovery"] });
      void qc.invalidateQueries({ queryKey: ["vault-drill-history", item.id] });
    },
  });

  // Categorise AI suggestions
  const existingMatches = suggestedNames.filter(n =>
    collections.some(c => c.name.toLowerCase() === n.toLowerCase())
  );
  const newSuggestions = suggestedNames.filter(n =>
    !collections.some(c => c.name.toLowerCase() === n.toLowerCase())
  );

  const naturalnessConfig = {
    natural: { color: "text-green-400", label: "Used naturally ✓" },
    forced:  { color: "text-yellow-400", label: "Slightly forced ⚡" },
    missing: { color: "text-red-400", label: "Not detected ✗" },
  } as const;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-4 duration-200 shadow-2xl">
        <div className={`h-1 w-full rounded-t-2xl ${cfg.accent}`} />
        <div className="p-6 space-y-0">

          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                  <Icon className="w-3 h-3" />{cfg.label}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border capitalize">{item.category.replace("_", " ")}</span>
                {item.difficulty && <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border capitalize">{item.difficulty}</span>}
                {item.formality && <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border capitalize">{item.formality}</span>}
              </div>
              <h3 className="font-bold text-xl leading-snug">{item.name}</h3>
              {item.sourcePerson && <p className="text-xs text-primary/70 mt-0.5">from {item.sourcePerson}</p>}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => onToggleFavorite(item.id)} className={`p-2 rounded-lg transition-colors ${item.isFavorite ? "text-yellow-400" : "text-muted-foreground hover:text-yellow-400"}`}>
                <Star className={`w-4 h-4 ${item.isFavorite ? "fill-current" : ""}`} />
              </button>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tab Bar */}
          <div className="flex gap-1 p-1 bg-muted/30 rounded-xl border border-border/50 mb-5">
            {(["info", "practice"] as const).map(t => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all",
                  activeTab === t ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === "info" ? <><Info className="w-3.5 h-3.5" /> Details</> : <><Zap className="w-3.5 h-3.5" /> Practice</>}
              </button>
            ))}
          </div>

          {/* ── INFO TAB ── */}
          {activeTab === "info" && (
            <div className="space-y-5">
              <p className="text-sm text-foreground/80 leading-relaxed">{item.content}</p>

              {item.formula && (
                <div className={`p-3 ${cfg.bg} border ${cfg.border} rounded-xl font-mono text-xs ${cfg.color} leading-relaxed`}>{item.formula}</div>
              )}

              {item.secondaryTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.secondaryTags.map(tag => (
                    <span key={tag} className="text-[11px] px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border">{tag}</span>
                  ))}
                </div>
              )}

              {item.explanation && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"><Lightbulb className="w-3 h-3" /> Why It Works</p>
                  <p className="text-sm text-foreground/75 leading-relaxed">{item.explanation}</p>
                </div>
              )}

              {item.examples && item.examples.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-primary" /> Examples</p>
                  <ul className="space-y-2">
                    {item.examples.map((ex, i) => (
                      <li key={i} className={`text-xs text-foreground/70 italic border-l-2 ${cfg.accent.replace("bg-", "border-")} pl-3 leading-relaxed`}>"{ex}"</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Add to Collection — enhanced */}
              <div className="border-t border-border pt-4 space-y-3">
                <button
                  onClick={() => setShowCollections(v => !v)}
                  className="flex items-center justify-between w-full text-xs text-muted-foreground hover:text-foreground transition-colors group"
                >
                  <span className="flex items-center gap-1.5">
                    <FolderOpen className="w-3.5 h-3.5" />
                    Add to Collection
                    {itemCollections.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[11px] font-bold">{itemCollections.length}</span>
                    )}
                  </span>
                  {showCollections ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showCollections && (
                  <div className="space-y-4">
                    {/* Existing collections */}
                    {collections.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">Your Collections</p>
                        <div className="flex flex-wrap gap-1.5">
                          {collections.map(col => {
                            const inCol = itemCollections.includes(col.id);
                            const cc = COL_COLOR(col.color);
                            return (
                              <button
                                key={col.id}
                                onClick={() => toggleCollection(col.id)}
                                className={cn(
                                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all",
                                  inCol ? `${cc.cls} text-foreground font-medium` : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground bg-muted/30"
                                )}
                              >
                                {inCol ? <CheckCircle2 className="w-3 h-3 text-green-400" /> : <Plus className="w-3 h-3 opacity-40" />}
                                {col.emoji} {col.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* AI Suggestions */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-primary" /> AI Suggested
                        </p>
                        {loadingSuggestions && <Loader2 className="w-2.5 h-2.5 animate-spin text-muted-foreground" />}
                      </div>

                      {!loadingSuggestions && suggestedNames.length === 0 && (
                        <p className="text-xs text-muted-foreground/80 italic">No suggestions yet</p>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {/* Suggestions that match existing collections */}
                        {existingMatches.map(name => {
                          const col = collections.find(c => c.name.toLowerCase() === name.toLowerCase());
                          if (!col) return null;
                          const inCol = itemCollections.includes(col.id);
                          return (
                            <button
                              key={name}
                              onClick={() => toggleCollection(col.id)}
                              className={cn(
                                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all",
                                inCol
                                  ? "border-green-500/40 bg-green-500/10 text-green-400 font-medium"
                                  : "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
                              )}
                            >
                              {inCol ? <CheckCircle2 className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                              {col.emoji} {col.name}
                            </button>
                          );
                        })}

                        {/* New collection suggestions */}
                        {newSuggestions.map(name => {
                          const isAdded = addedSuggestions.includes(name);
                          const isCreating = creatingCollection === name;
                          return (
                            <button
                              key={name}
                              onClick={() => !isAdded && !isCreating && void createAndAdd(name)}
                              disabled={isAdded || isCreating}
                              className={cn(
                                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all",
                                isAdded
                                  ? "border-green-500/40 bg-green-500/10 text-green-400 font-medium cursor-default"
                                  : isCreating
                                    ? "border-border bg-muted/30 text-muted-foreground cursor-not-allowed"
                                    : "border-dashed border-primary/40 bg-transparent text-primary/80 hover:bg-primary/5 hover:border-primary/60"
                              )}
                            >
                              {isCreating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : isAdded ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                              {isAdded ? name : isCreating ? name : `Create: ${name}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button onClick={() => { onDelete(item.id); onClose(); }} className="flex items-center gap-1.5 text-xs text-muted-foreground/80 hover:text-destructive transition-colors">
                  <Trash2 className="w-3 h-3" /> Remove from Vault
                </button>
              </div>
            </div>
          )}

          {/* ── PRACTICE TAB ── */}
          {activeTab === "practice" && (
            <div className="space-y-5">

              {/* Mastery Overview */}
              <div className="p-4 bg-muted/20 border border-border/60 rounded-xl space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" /> Mastery Progress
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="space-y-0.5">
                    <p className="text-lg font-bold text-foreground">{localItem.usageCount}</p>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Total Uses</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className={`text-lg font-bold ${getMasteryColor(localItem.masteryScore)}`}>{localItem.masteryScore}%</p>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{getMasteryLabel(localItem.masteryScore)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-lg font-bold text-foreground">{getLastReviewedLabel(localItem.lastReviewedAt)}</p>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Last Drill</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Progress value={localItem.masteryScore} className="h-2" />
                  <p className="text-[11px] text-muted-foreground/80 text-right">{localItem.masteryScore}/100 — {getMasteryLabel(localItem.masteryScore)}</p>
                </div>
              </div>

              {/* Practice Prompt */}
              {item.practicePrompt && !drill && (
                <div className={`p-3 ${cfg.bg} border ${cfg.border} rounded-xl`}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${cfg.color} mb-1.5 flex items-center gap-1`}><Zap className="w-3 h-3" /> Practice Prompt</p>
                  <p className="text-xs text-foreground/75 leading-relaxed">{item.practicePrompt}</p>
                </div>
              )}

              {/* Generate button */}
              {!drill && !generateDrill.isPending && (
                <div className="space-y-3">
                  <Button onClick={() => generateDrill.mutate()} className="w-full gap-2 bg-primary hover:bg-primary/90 text-white font-semibold">
                    <Play className="w-4 h-4" /> Generate Drill
                  </Button>
                  <p className="text-[11px] text-center text-muted-foreground/80">AI creates a realistic scenario tailored to this item</p>
                </div>
              )}

              {generateDrill.isPending && (
                <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Generating your drill…</span>
                </div>
              )}
              {generateDrill.isError && (
                <p className="text-xs text-destructive text-center">Failed to generate drill. Try again.</p>
              )}

              {/* ── Drill active ── */}
              {drill && !drillResult && (
                <div className="space-y-4">
                  {/* Scenario */}
                  <div className="p-4 bg-muted/30 border border-border rounded-xl space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Scenario</p>
                    <p className="text-sm text-foreground/85 leading-relaxed">{drill.scenario}</p>
                  </div>

                  {/* Instruction */}
                  <div className={`px-3 py-2 ${cfg.bg} border ${cfg.border} rounded-lg`}>
                    <p className={`text-xs font-medium ${cfg.color}`}>{drill.instruction}</p>
                  </div>

                  {/* Tip */}
                  <button onClick={() => setShowTip(v => !v)} className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80 hover:text-muted-foreground transition-colors">
                    <Lightbulb className="w-3 h-3" />{showTip ? "Hide tip" : "Show tip"}
                  </button>
                  {showTip && <p className="text-xs text-muted-foreground/70 italic pl-4 border-l-2 border-border">{drill.tip}</p>}

                  {/* ── Coaching Panel (Guided / Shadow) ── */}
                  {retryCoachingPanel && retryMode !== "fresh" && (
                    <div className={cn(
                      "p-3 rounded-xl border space-y-2",
                      retryMode === "shadow"
                        ? "bg-primary/5 border-primary/20"
                        : "bg-yellow-500/5 border-yellow-500/20"
                    )}>
                      <div className="flex items-center justify-between">
                        <p className={cn(
                          "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5",
                          retryMode === "shadow" ? "text-primary/70" : "text-yellow-400/80"
                        )}>
                          {retryMode === "shadow" ? <><Volume2 className="w-3 h-3" /> Shadow Mode — Listen first, then speak</> : <><Lightbulb className="w-3 h-3" /> Guided Retry — Use feedback to improve</>}
                        </p>
                        <button
                          onClick={() => { setRetryCoachingPanel(null); setRetryMode(null); }}
                          className="text-[11px] text-muted-foreground/80 hover:text-muted-foreground transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "text-[11px] font-bold px-2 py-0.5 rounded-full",
                          retryCoachingPanel.score >= 80 ? "bg-green-500/15 text-green-400"
                            : retryCoachingPanel.score >= 55 ? "bg-yellow-500/15 text-yellow-400"
                            : "bg-red-500/15 text-red-400"
                        )}>Previous: {retryCoachingPanel.score}/100</span>
                        <span className="text-[11px] text-muted-foreground/80 capitalize">{retryCoachingPanel.voiceStyle} voice</span>
                      </div>
                      <p className="text-[11px] text-foreground/70 leading-relaxed">{retryCoachingPanel.feedback}</p>
                      <p className="text-[11px] text-primary/60 italic">{retryCoachingPanel.encouragement}</p>
                      {retryMode === "shadow" && (
                        <button
                          onClick={() => isSpeaking ? stopSpeaking() : speakText(retryCoachingPanel.response)}
                          className={cn(
                            "flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg border w-full justify-center transition-all",
                            isSpeaking
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-primary/30 bg-primary/5 text-primary/80 hover:bg-primary/10"
                          )}
                        >
                          <Volume2 className="w-3 h-3" />
                          {isSpeaking ? "■ Stop" : "▶ Replay Previous Response"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Voice Style Selector */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Volume2 className="w-3 h-3" /> Playback Voice
                    </p>
                    <div className="flex gap-1.5 flex-wrap">
                      {VOICE_STYLES.map(vs => (
                        <button
                          key={vs.id}
                          onClick={() => setVoiceStyle(vs.id)}
                          className={cn(
                            "text-[11px] px-2.5 py-1 rounded-lg border transition-all",
                            voiceStyle === vs.id
                              ? "bg-primary/20 border-primary/40 text-primary font-medium"
                              : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
                          )}
                        >
                          {vs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Response textarea */}
                  <Textarea
                    value={drillResponse}
                    onChange={e => setDrillResponse(e.target.value)}
                    placeholder="Type your response. Use the item naturally in your answer…"
                    rows={4}
                    className="resize-none text-sm bg-muted/20"
                  />

                  {/* TTS Playback button */}
                  {drillResponse.trim() && (
                    <button
                      onClick={() => isSpeaking ? stopSpeaking() : speakText(drillResponse)}
                      className={cn(
                        "flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border w-full justify-center transition-all",
                        isSpeaking
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:border-primary/30"
                      )}
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {isSpeaking ? "Stop Playback" : "Hear Your Response Aloud"}
                    </button>
                  )}

                  {/* Voice Recording Section */}
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Mic className="w-3 h-3" /> Voice Recording
                    </p>

                    {/* Animated waveform + timer while recording */}
                    {isRecording && (
                      <div className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <div className="flex items-end gap-0.5 h-6 flex-1">
                          {WAVEFORM_BARS.map((h, i) => (
                            <div
                              key={i}
                              className="rounded-full bg-red-400"
                              style={{
                                width: "3px",
                                height: `${h}%`,
                                transformOrigin: "bottom",
                                animation: `waveBar ${0.5 + (i % 5) * 0.12}s ease-in-out infinite alternate`,
                                animationDelay: `${i * 45}ms`,
                              }}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-mono text-red-400 shrink-0">{formatRecTime(recordingSeconds)}</span>
                        <span className="text-[11px] font-bold text-red-500/70 uppercase tracking-wider shrink-0 animate-pulse">● REC</span>
                      </div>
                    )}

                    {/* Recorded clip — ready to replay */}
                    {recordingUrl && !isRecording && (
                      <div className="flex items-center gap-2 p-2.5 bg-muted/20 border border-border rounded-lg">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                          <Mic className="w-3 h-3 text-primary" />
                        </div>
                        <span className="text-xs text-foreground/70 flex-1">Recording saved</span>
                        <button
                          onClick={() => isPlayingRecording ? stopPlayingRecording() : playRecording()}
                          className={cn(
                            "text-[11px] px-2.5 py-1 rounded-md border transition-all",
                            isPlayingRecording
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
                          )}
                        >
                          {isPlayingRecording ? "■ Stop" : "▶ Replay"}
                        </button>
                        <button
                          onClick={() => { setRecordingUrl(null); setIsPlayingRecording(false); }}
                          className="p-1 text-muted-foreground/80 hover:text-destructive transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Record / Re-record / Stop buttons */}
                    <div className="flex gap-2">
                      {!isRecording && (
                        <button
                          onClick={() => void startRecording()}
                          className={cn(
                            "flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-all",
                            recordingUrl
                              ? "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
                              : "border-dashed border-primary/40 text-primary/80 hover:bg-primary/5 hover:border-primary/60"
                          )}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {recordingUrl ? "Re-record" : "Record Voice Response"}
                        </button>
                      )}
                      {isRecording && (
                        <button
                          onClick={stopRecording}
                          className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" /> Stop Recording
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Evaluate actions */}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => generateDrill.mutate()} disabled={generateDrill.isPending} className="gap-1.5 text-xs">
                      <RotateCcw className="w-3.5 h-3.5" /> New Variation
                    </Button>
                    <Button
                      onClick={() => evaluateDrill.mutate()}
                      disabled={!drillResponse.trim() || evaluateDrill.isPending}
                      className="flex-1 gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold"
                    >
                      {evaluateDrill.isPending
                        ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Evaluating…</>
                        : <><Zap className="w-3.5 h-3.5" /> Evaluate Response</>}
                    </Button>
                  </div>
                </div>
              )}

              {/* ── Drill result ── */}
              {drillResult && (
                <div className="space-y-4">
                  {/* Score */}
                  <div className="flex items-center gap-4 p-4 bg-muted/20 border border-border rounded-xl">
                    <div className={cn(
                      "w-14 h-14 rounded-full flex items-center justify-center text-xl font-black border-2 shrink-0",
                      drillResult.score >= 80 ? "border-green-500/50 bg-green-500/10 text-green-400"
                        : drillResult.score >= 55 ? "border-yellow-500/50 bg-yellow-500/10 text-yellow-400"
                        : "border-red-500/50 bg-red-500/10 text-red-400"
                    )}>
                      {drillResult.score}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-semibold">
                        {drillResult.score >= 80 ? "Excellent!" : drillResult.score >= 55 ? "Good effort" : "Keep drilling"}
                      </p>
                      <p className={`text-xs font-medium ${naturalnessConfig[drillResult.naturalness]?.color ?? "text-muted-foreground"}`}>
                        {naturalnessConfig[drillResult.naturalness]?.label ?? drillResult.naturalness}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Mastery → {drillResult.newMasteryScore}%{drillResult.score > 55 ? " ↑" : ""}
                      </p>
                    </div>
                  </div>

                  {/* Playback controls in result view */}
                  <div className="flex gap-2">
                    {drillResponse.trim() && (
                      <button
                        onClick={() => isSpeaking ? stopSpeaking() : speakText(drillResponse)}
                        className={cn(
                          "flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg border flex-1 justify-center transition-all",
                          isSpeaking
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                        )}
                      >
                        {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                        {isSpeaking ? "Stop" : "Hear Aloud"}
                      </button>
                    )}
                    {recordingUrl && (
                      <button
                        onClick={() => isPlayingRecording ? stopPlayingRecording() : playRecording()}
                        className={cn(
                          "flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg border flex-1 justify-center transition-all",
                          isPlayingRecording
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                        )}
                      >
                        <Mic className="w-3 h-3" />
                        {isPlayingRecording ? "Stop" : "Replay Recording"}
                      </button>
                    )}
                  </div>

                  {/* Feedback */}
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-foreground/80">{drillResult.feedback}</p>
                    <p className="text-xs text-primary/70 italic">{drillResult.encouragement}</p>
                  </div>

                  {/* Your response */}
                  <div className="p-3 bg-muted/20 rounded-lg border border-border/50 text-xs text-muted-foreground/80 italic leading-relaxed">
                    "{drillResponse}"
                  </div>

                  {/* Actions */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => {
                          setDrillResult(null); setDrillResponse("");
                          setRetryCoachingPanel(null); setRetryMode(null);
                        }}
                        className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Start Fresh
                      </button>
                      <button
                        onClick={() => {
                          setRetryCoachingPanel({ score: drillResult.score, feedback: drillResult.feedback, encouragement: drillResult.encouragement, response: drillResponse, voiceStyle });
                          setRetryMode("guided");
                          setDrillResult(null); setDrillResponse("");
                        }}
                        className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-yellow-500/30 bg-yellow-500/5 text-yellow-400/80 hover:bg-yellow-500/10 transition-all"
                      >
                        <Lightbulb className="w-3.5 h-3.5" /> Guided Retry
                      </button>
                      <button
                        onClick={() => {
                          setRetryCoachingPanel({ score: drillResult.score, feedback: drillResult.feedback, encouragement: drillResult.encouragement, response: drillResponse, voiceStyle });
                          setRetryMode("shadow");
                          setDrillResult(null); setDrillResponse("");
                        }}
                        className="flex flex-col items-center gap-1 text-[11px] px-1.5 py-2 rounded-lg border border-primary/30 bg-primary/5 text-primary/80 hover:bg-primary/10 transition-all"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Shadow Retry
                      </button>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => { generateDrill.mutate(); setRetryCoachingPanel(null); setRetryMode(null); }} disabled={generateDrill.isPending} className="gap-1.5 text-xs w-full">
                      <Play className="w-3.5 h-3.5" /> New Scenario
                    </Button>
                  </div>
                </div>
              )}

              {/* ── Drill History ── */}
              <div className="border-t border-border pt-4 space-y-3">
                <button
                  onClick={() => setShowHistory(v => !v)}
                  className="flex items-center justify-between w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Practice History
                  </span>
                  {showHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {showHistory && <DrillHistoryList itemId={item.id} onRetry={handleRetryFromHistory} />}
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// ─── Items Grid View ──────────────────────────────────────────────────────────

function ItemsGridView({
  typeFilter, favoritesOnly = false, onItemClick, onToggleFavorite, onDelete,
}: {
  typeFilter: VaultItemType | null;
  favoritesOnly?: boolean;
  onItemClick: (item: VaultItem) => void;
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const [search, setSearch] = useState("");
  const [nlpResults, setNlpResults] = useState<VaultItem[] | null>(null);
  const [filterTone, setFilterTone] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("");
  const [filterFormality, setFilterFormality] = useState("");
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nlpSearch = useMutation({
    mutationFn: async (q: string) => {
      const r = await apiFetch("/api/vault/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q }) });
      if (!r.ok) throw new Error("Search failed");
      return r.json() as Promise<VaultItem[]>;
    },
  });

  const { data: allItems = [], isLoading } = useVaultItems({ type: typeFilter ?? undefined, favorites: favoritesOnly || undefined });

  const displayItems = useMemo(() => {
    let items = nlpResults ?? allItems;
    if (filterTone) items = items.filter(i => i.tone?.toLowerCase().includes(filterTone.toLowerCase()));
    if (filterDifficulty) items = items.filter(i => i.difficulty === filterDifficulty);
    if (filterFormality) items = items.filter(i => i.formality === filterFormality);
    return items;
  }, [nlpResults, allItems, filterTone, filterDifficulty, filterFormality]);

  const handleSearch = useCallback((val: string) => {
    setSearch(val);
    setNlpResults(null);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    if (val.trim().length >= 3) {
      searchDebounce.current = setTimeout(() => {
        nlpSearch.mutate(val.trim(), { onSuccess: setNlpResults });
      }, 600);
    }
  }, [nlpSearch]);

  const tones = useMemo(() => [...new Set(allItems.map(i => i.tone).filter(Boolean))], [allItems]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
      </div>
    );
  }

  if (allItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center border-2 border-dashed border-border rounded-2xl">
        <Archive className="w-14 h-14 text-muted-foreground/80" />
        <div>
          <p className="font-semibold text-muted-foreground/80">
            {favoritesOnly ? "No favorites yet" : typeFilter ? `No ${TYPE_CFG[typeFilter]?.plural ?? "items"} yet` : "Your Vault is empty"}
          </p>
          <p className="text-xs text-muted-foreground/80 mt-1 max-w-xs mx-auto leading-relaxed">
            {favoritesOnly ? "Star any vault item to add it to your favorites collection." : "Use the Dissector to analyze any text and automatically extract communication intelligence."}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { window.location.href = "/dissector"; }}>Go to Dissector</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => handleSearch(e.target.value)}
          placeholder="Search vault — AI-powered search on Enter…"
          className="pl-10 pr-10 h-11 bg-card border-border rounded-xl"
          onKeyDown={e => { if (e.key === "Enter" && search.trim()) nlpSearch.mutate(search.trim(), { onSuccess: setNlpResults }); }}
        />
        {nlpSearch.isPending && <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
        {(nlpResults || search) && !nlpSearch.isPending && (
          <button onClick={() => { setNlpResults(null); setSearch(""); }} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/80 hover:text-foreground">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {nlpResults && (
        <p className="text-xs text-muted-foreground">
          <Sparkles className="inline w-3 h-3 text-primary mr-1" />
          AI found <span className="text-primary font-medium">{nlpResults.length} items</span> for "{search}"
        </p>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        {tones.length > 0 && (
          <select
            value={filterTone}
            onChange={e => setFilterTone(e.target.value)}
            className="h-8 px-2 text-xs bg-card border border-border rounded-lg text-muted-foreground focus:outline-none focus:border-primary/50"
          >
            <option value="">All Tones</option>
            {tones.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        {[{ val: "", label: "All Difficulty" }, { val: "beginner", label: "Beginner" }, { val: "intermediate", label: "Intermediate" }, { val: "advanced", label: "Advanced" }].map(opt => (
          <button
            key={opt.val}
            onClick={() => setFilterDifficulty(opt.val)}
            className={cn(
              "px-3 py-1 rounded-full text-xs border transition-all",
              filterDifficulty === opt.val ? "bg-primary/10 text-primary border-primary/30" : "bg-card border-border text-muted-foreground hover:text-foreground"
            )}
          >{opt.label}</button>
        ))}
        {["formal", "informal", "hybrid"].map(f => (
          <button
            key={f}
            onClick={() => setFilterFormality(filterFormality === f ? "" : f)}
            className={cn(
              "px-3 py-1 rounded-full text-xs border transition-all capitalize",
              filterFormality === f ? "bg-secondary/10 text-secondary border-secondary/30" : "bg-card border-border text-muted-foreground hover:text-foreground"
            )}
          >{f}</button>
        ))}
      </div>

      {/* Grid */}
      {displayItems.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground/80 text-sm">No items match this filter.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayItems.map(item => (
            <VaultItemCard
              key={item.id} item={item} onClick={onItemClick}
              onToggleFavorite={onToggleFavorite} onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Collections View ─────────────────────────────────────────────────────────

function CollectionsView({
  onItemClick, onToggleFavorite, onDelete,
}: {
  onItemClick: (item: VaultItem) => void;
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const qc = useQueryClient();
  const { data: collections = [], isLoading } = useCollections();
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newEmoji, setNewEmoji] = useState("📁");
  const [newColor, setNewColor] = useState("orange");

  const createCollection = useMutation({
    mutationFn: async () => {
      const r = await apiFetch("/api/vault/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, description: newDesc, emoji: newEmoji, color: newColor }),
      });
      return r.json();
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["vault-collections"] });
      setCreating(false); setNewName(""); setNewDesc("");
    },
  });

  const deleteCollection = useMutation({
    mutationFn: async (id: number) => { await apiFetch(`/api/vault/collections/${id}`, { method: "DELETE" }); },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vault-collections"] }),
  });

  const pinCollection = useMutation({
    mutationFn: async ({ id, isPinned }: { id: number; isPinned: boolean }) => {
      await apiFetch(`/api/vault/collections/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPinned }),
      });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vault-collections"] }),
  });

  const { data: collectionItems = [] } = useVaultItems(viewingId ? { collectionId: viewingId } : undefined);
  const viewingCol = collections.find(c => c.id === viewingId);

  if (isLoading) return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>;

  if (viewingId && viewingCol) {
    const cc = COL_COLOR(viewingCol.color);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setViewingId(null)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${cc.cls} border`}>{viewingCol.emoji}</div>
          <div>
            <h2 className="font-bold">{viewingCol.name}</h2>
            {viewingCol.description && <p className="text-xs text-muted-foreground">{viewingCol.description}</p>}
          </div>
          <Badge variant="outline" className="ml-auto">{collectionItems.length} items</Badge>
        </div>
        {collectionItems.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground/80 border-2 border-dashed border-border rounded-2xl">
            <FolderOpen className="w-10 h-10 mx-auto mb-3 text-muted-foreground/80" />
            <p className="text-sm">No items in this collection yet.</p>
            <p className="text-xs mt-1">Open any vault item and use "Add to Collection".</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {collectionItems.map(item => (
              <VaultItemCard key={item.id} item={item} onClick={onItemClick} onToggleFavorite={onToggleFavorite} onDelete={onDelete} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Collections</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Curated communication toolkits for every situation</p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)} className="h-9 gap-1.5">
          <Plus className="w-3.5 h-3.5" /> New Collection
        </Button>
      </div>

      {creating && (
        <div className="bg-card border border-primary/30 rounded-2xl p-5 space-y-4 animate-in slide-in-from-top-2">
          <h3 className="font-semibold text-sm">New Collection</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Collection name…" className="h-10" />
            </div>
            <div className="col-span-2">
              <Input value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Description (optional)…" className="h-10" />
            </div>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-2 uppercase tracking-wider">Icon</p>
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map(e => (
                <button key={e} onClick={() => setNewEmoji(e)} className={cn("w-8 h-8 rounded-lg text-base flex items-center justify-center transition-all border", newEmoji === e ? "border-primary bg-primary/10" : "border-border hover:border-primary/30")}>{e}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-2 uppercase tracking-wider">Color</p>
            <div className="flex gap-2">
              {COLLECTION_COLORS.map(c => (
                <button key={c.key} onClick={() => setNewColor(c.key)} className={cn("w-6 h-6 rounded-full border-2 transition-all", c.accent, newColor === c.key ? "border-white scale-110" : "border-transparent")} />
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button size="sm" onClick={() => createCollection.mutate()} disabled={!newName.trim() || createCollection.isPending} className="flex-1 h-9">
              {createCollection.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Create Collection"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCreating(false)} className="h-9">Cancel</Button>
          </div>
        </div>
      )}

      {collections.length === 0 && !creating ? (
        <div className="py-20 text-center text-muted-foreground/80 border-2 border-dashed border-border rounded-2xl">
          <FolderOpen className="w-10 h-10 mx-auto mb-3 text-muted-foreground/80" />
          <p className="text-sm font-medium">No collections yet</p>
          <p className="text-xs mt-1">Create collections to organize your vault into communication toolkits</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map(col => {
            const cc = COL_COLOR(col.color);
            return (
              <div
                key={col.id}
                onClick={() => setViewingId(col.id)}
                className={cn("group relative bg-card border rounded-2xl overflow-hidden cursor-pointer hover:shadow-lg hover:shadow-black/20 transition-all duration-200", cc.cls)}
              >
                <div className={`h-1 w-full ${cc.accent}`} />
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${cc.cls} border`}>{col.emoji}</div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e => { e.stopPropagation(); pinCollection.mutate({ id: col.id, isPinned: !col.isPinned }); }} className={cn("p-1.5 rounded-lg transition-colors", col.isPinned ? "text-yellow-400" : "text-muted-foreground/80 hover:text-yellow-400")}>
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={e => { e.stopPropagation(); deleteCollection.mutate(col.id); }} className="p-1.5 rounded-lg text-muted-foreground/80 hover:text-destructive transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {col.isPinned && <Pin className="w-3.5 h-3.5 text-yellow-400 shrink-0 group-hover:hidden" />}
                  </div>
                  <div>
                    <h3 className="font-bold">{col.name}</h3>
                    {col.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{col.description}</p>}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{col.itemCount} items</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/80 group-hover:text-foreground/60 transition-colors" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Discovery View ───────────────────────────────────────────────────────────

function DiscoveryView({
  onItemClick, onToggleFavorite, onDelete,
}: {
  onItemClick: (item: VaultItem) => void;
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const { data, isLoading, refetch } = useDiscovery();

  if (isLoading) return <div className="space-y-6">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>;

  const Section = ({ title, subtitle, icon: Icon, items, color }: { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; items: VaultItem[]; color: string }) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${color}`}><Icon className="w-4 h-4" /></div>
          <div>
            <h3 className="font-semibold text-sm">{title}</h3>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <Badge variant="outline" className="ml-auto text-xs">{items.length}</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.slice(0, 6).map(item => (
            <VaultItemCard key={item.id} item={item} onClick={onItemClick} onToggleFavorite={onToggleFavorite} onDelete={onDelete} compact />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" /> Discovery Feed</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Smart recommendations to keep your communication mine active</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void refetch()} className="h-8 gap-1.5 text-xs">
          <RotateCcw className="w-3 h-3" /> Refresh
        </Button>
      </div>

      {data?.randomPick && (
        <div className="bg-gradient-to-br from-primary/10 to-secondary/5 border border-primary/20 rounded-2xl p-6 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
            <Lightbulb className="w-3 h-3" /> Today's Pick
          </p>
          <div onClick={() => onItemClick(data.randomPick!)} className="cursor-pointer">
            <h3 className="font-bold text-lg">{data.randomPick.name}</h3>
            <p className="text-sm text-foreground/70 mt-1 leading-relaxed line-clamp-3">{data.randomPick.content}</p>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <span className={`text-[11px] px-2 py-1 rounded-lg border font-bold uppercase tracking-wider ${TYPE_CFG[data.randomPick.type]?.bg} ${TYPE_CFG[data.randomPick.type]?.color} ${TYPE_CFG[data.randomPick.type]?.border}`}>
              {TYPE_CFG[data.randomPick.type]?.label}
            </span>
            {data.randomPick.usageCount === 0 && <span className="text-[11px] text-muted-foreground">Never practiced</span>}
          </div>
        </div>
      )}

      {data && data.total === 0 && (
        <div className="py-20 text-center border-2 border-dashed border-border rounded-2xl text-muted-foreground/80">
          <Sparkles className="w-10 h-10 mx-auto mb-3 text-muted-foreground/80" />
          <p className="font-medium">Vault is empty</p>
          <p className="text-xs mt-1">Add items through the Dissector to see smart recommendations</p>
        </div>
      )}

      <Section
        title="Never Practiced"
        subtitle="Items you've saved but haven't used yet"
        icon={Clock}
        items={data?.neverPracticed ?? []}
        color="bg-yellow-500/10 text-yellow-400"
      />

      <Section
        title="Needs Review"
        subtitle="Items you haven't revisited in 14+ days"
        icon={Eye}
        items={data?.needsReview ?? []}
        color="bg-blue-500/10 text-blue-400"
      />

      <Section
        title="Your Best"
        subtitle="Most frequently used communication assets"
        icon={Trophy}
        items={data?.mostUsed ?? []}
        color="bg-primary/10 text-primary"
      />

      {(data?.missingTypes ?? []).length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400"><AlertTriangle className="w-4 h-4" /></div>
            <div>
              <h3 className="font-semibold text-sm">Fill the Gaps</h3>
              <p className="text-xs text-muted-foreground">Your vault is missing these types of intelligence</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(data?.missingTypes ?? []).map(t => {
              const cfg = TYPE_CFG[t as VaultItemType];
              if (!cfg) return null;
              const Icon = cfg.icon;
              return (
                <span key={t} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                  <Icon className="w-3 h-3" /> Add {cfg.plural}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Swap Mode View ───────────────────────────────────────────────────────────

function SwapModeView() {
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<SwapSuggestion[] | null>(null);
  const [message, setMessage] = useState("");

  const swapMutation = useMutation({
    mutationFn: async (t: string) => {
      const r = await apiFetch("/api/vault/swap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) });
      if (!r.ok) throw new Error("Swap failed");
      return r.json() as Promise<{ suggestions: SwapSuggestion[]; message?: string }>;
    },
    onSuccess: (data) => {
      setSuggestions(data.suggestions);
      setMessage(data.message ?? "");
    },
  });

  const highlightWeak = (inputText: string, sgs: SwapSuggestion[]) => {
    let html = inputText;
    for (const s of sgs) {
      html = html.replace(s.weakPhrase, `<mark class="bg-orange-500/20 text-orange-300 rounded px-0.5">${s.weakPhrase}</mark>`);
    }
    return html;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2"><RefreshCw className="w-5 h-5 text-primary" /> Swap Mode</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Paste any text and let your Vault upgrade it — weak phrases replaced with your strongest communication assets</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Input */}
        <div className="space-y-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Text</label>
          <Textarea
            value={text}
            onChange={e => { setText(e.target.value); setSuggestions(null); }}
            placeholder="Paste a sentence, paragraph, email draft, or presentation opening…"
            className="min-h-[220px] bg-card border-border rounded-xl text-sm resize-none"
          />
          <Button
            onClick={() => swapMutation.mutate(text)}
            disabled={!text.trim() || swapMutation.isPending}
            className="w-full h-10 gap-2"
          >
            {swapMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing…</> : <><Sparkles className="w-4 h-4" /> Analyze with Vault</>}
          </Button>
        </div>

        {/* Results */}
        <div className="space-y-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vault Upgrades</label>
          {!suggestions && !swapMutation.isPending && (
            <div className="min-h-[220px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-muted-foreground/80 gap-3">
              <RefreshCw className="w-8 h-8" />
              <p className="text-sm text-center">Paste text and click Analyze<br />to see suggested upgrades</p>
            </div>
          )}
          {swapMutation.isPending && (
            <div className="min-h-[220px] border border-border rounded-xl flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <p className="text-xs">Scanning your vault for better options…</p>
              </div>
            </div>
          )}
          {suggestions && suggestions.length === 0 && (
            <div className="min-h-[220px] border border-border rounded-xl flex flex-col items-center justify-center gap-3 text-muted-foreground/80">
              <CheckCircle2 className="w-8 h-8 text-green-400/60" />
              <p className="text-sm text-center">{message || "No weak phrases found — your text looks strong!"}</p>
            </div>
          )}
          {suggestions && suggestions.length > 0 && (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {suggestions.map((s, i) => {
                const typeCfg = TYPE_CFG[s.type as VaultItemType] ?? TYPE_CFG.phrase;
                return (
                  <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-2.5">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground/80 uppercase tracking-wider">Weak phrase</p>
                      <p className="text-xs text-orange-300 line-through opacity-70">"{s.weakPhrase}"</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-px flex-1 bg-border" />
                      <ArrowRight className="w-3.5 h-3.5 text-primary shrink-0" />
                      <div className="h-px flex-1 bg-border" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground/80 uppercase tracking-wider">Vault upgrade</p>
                      <p className="text-xs text-green-300 font-medium">"{s.replacement}"</p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${typeCfg.bg} ${typeCfg.color} ${typeCfg.border}`}>{s.vaultItemName}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground/70 italic">{s.reason}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Highlighted original */}
      {suggestions && suggestions.length > 0 && text && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Original — Highlighted</p>
          <div
            className="bg-card border border-border rounded-xl p-4 text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: highlightWeak(text, suggestions) }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Scenario Mode View ───────────────────────────────────────────────────────

function ScenarioModeView() {
  const [scenario, setScenario] = useState<ScenarioData | null>(null);
  const [response, setResponse] = useState("");
  const [result, setResult] = useState<ScenarioResult | null>(null);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const r = await apiFetch("/api/vault/scenario", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "generate" }),
      });
      if (!r.ok) throw new Error("Generation failed");
      return r.json() as Promise<ScenarioData>;
    },
    onSuccess: (data) => { setScenario(data); setResponse(""); setResult(null); },
  });

  const evaluateMutation = useMutation({
    mutationFn: async () => {
      const r = await apiFetch("/api/vault/scenario", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "evaluate", scenario: scenario?.scenario, response }),
      });
      if (!r.ok) throw new Error("Evaluation failed");
      return r.json() as Promise<ScenarioResult>;
    },
    onSuccess: setResult,
  });

  const ScoreBar = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={`font-bold ${color}`}>{value}</span>
      </div>
      <Progress value={value} className="h-1.5" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2"><Target className="w-5 h-5 text-primary" /> Scenario Mode</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Practice real-world communication under pressure using only your Vault assets</p>
        </div>
        <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending} size="sm" className="h-9 gap-1.5 shrink-0">
          {generateMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          {scenario ? "New Scenario" : "Generate Scenario"}
        </Button>
      </div>

      {!scenario && !generateMutation.isPending && (
        <div className="py-24 text-center border-2 border-dashed border-border rounded-2xl flex flex-col items-center gap-4 text-muted-foreground/80">
          <Target className="w-12 h-12 text-muted-foreground/80" />
          <div>
            <p className="font-medium">Ready for a challenge?</p>
            <p className="text-xs mt-1">Generate a real-world scenario and craft your best response using Vault patterns and phrases</p>
          </div>
          <Button onClick={() => generateMutation.mutate()} className="mt-2" size="sm">Generate First Scenario</Button>
        </div>
      )}

      {generateMutation.isPending && (
        <div className="py-16 text-center border border-border rounded-2xl flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm">Generating scenario…</p>
        </div>
      )}

      {scenario && (
        <div className="space-y-5">
          {/* Scenario card */}
          <div className="bg-gradient-to-br from-card to-muted/20 border border-primary/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-lg">Scenario</span>
              <span className="text-[11px] bg-muted border border-border text-muted-foreground px-2.5 py-1 rounded-lg">{scenario.context}</span>
            </div>
            <p className="text-base font-medium leading-relaxed">{scenario.scenario}</p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-muted/40 rounded-xl p-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> The Challenge</p>
                <p className="text-xs text-muted-foreground">{scenario.challenge}</p>
              </div>
              <div className="bg-muted/40 rounded-xl p-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-secondary flex items-center gap-1"><Lightbulb className="w-3 h-3" /> Hint</p>
                <p className="text-xs text-muted-foreground">{scenario.hint}</p>
              </div>
            </div>
          </div>

          {/* Response */}
          {!result && (
            <div className="space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Response <span className="text-muted-foreground/80 font-normal normal-case">(use your Vault patterns & phrases)</span></label>
              <Textarea
                value={response}
                onChange={e => setResponse(e.target.value)}
                placeholder="Craft your response here — draw on Vault patterns, phrases, and structures…"
                className="min-h-[160px] bg-card border-border rounded-xl text-sm resize-none"
              />
              <Button
                onClick={() => evaluateMutation.mutate()}
                disabled={!response.trim() || response.trim().length < 20 || evaluateMutation.isPending}
                className="w-full h-10 gap-2"
              >
                {evaluateMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating…</> : <><Sparkles className="w-4 h-4" /> Evaluate Response</>}
              </Button>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Overall score */}
              <div className="bg-card border border-border rounded-2xl p-6 text-center space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Overall Score</p>
                <div className="text-6xl font-black text-primary">{result.overallScore}</div>
                <div className="text-sm text-muted-foreground">/100</div>
                <p className="text-sm leading-relaxed text-foreground/80 mt-3">{result.feedback}</p>
              </div>

              {/* Score breakdown */}
              <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-semibold">Score Breakdown</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <ScoreBar label="Coherence" value={result.scores.coherence} color="text-blue-400" />
                  <ScoreBar label="Structure" value={result.scores.structure} color="text-purple-400" />
                  <ScoreBar label="Persuasion" value={result.scores.persuasion} color="text-primary" />
                  <ScoreBar label="Tone" value={result.scores.tone} color="text-teal-400" />
                </div>
              </div>

              {/* Strengths & improvements */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-green-400 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Strengths</h3>
                  <ul className="space-y-2">
                    {result.strengths.map((s, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-green-400 mt-0.5">•</span>{s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-orange-400 flex items-center gap-1.5"><TrendingUp className="w-4 h-4" /> Improve</h3>
                  <ul className="space-y-2">
                    {result.improvements.map((s, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-orange-400 mt-0.5">•</span>{s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {result.vaultSuggestions?.length > 0 && (
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Vault Suggestions</p>
                  <div className="flex flex-wrap gap-2">
                    {result.vaultSuggestions.map((s, i) => (
                      <span key={i} className="text-xs bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-lg">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              <Button variant="outline" onClick={() => { setResult(null); setResponse(""); }} className="w-full h-10 gap-2">
                <RotateCcw className="w-4 h-4" /> Try Again
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Vault Page ──────────────────────────────────────────────────────────

export default function Vault() {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [detailItem, setDetailItem] = useState<VaultItem | null>(null);
  const qc = useQueryClient();

  const { data: stats } = useVaultStats();
  const { data: collections = [] } = useCollections();

  const toggleFavorite = useMutation({
    mutationFn: async (id: number) => { await apiFetch(`/api/vault/items/${id}/favorite`, { method: "PATCH" }); },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["vault-items"] });
      void qc.invalidateQueries({ queryKey: ["vault-stats"] });
      if (detailItem) setDetailItem(prev => prev ? { ...prev, isFavorite: !prev.isFavorite } : null);
    },
  });

  const deleteItem = useMutation({
    mutationFn: async (id: number) => { await apiFetch(`/api/vault/items/${id}`, { method: "DELETE" }); },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["vault-items"] });
      void qc.invalidateQueries({ queryKey: ["vault-stats"] });
      void qc.invalidateQueries({ queryKey: ["vault-discovery"] });
      setDetailItem(null);
    },
  });

  const addToCollection = useMutation({
    mutationFn: async ({ collectionId, vaultItemId }: { collectionId: number; vaultItemId: number }) => {
      await apiFetch(`/api/vault/collections/${collectionId}/items`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vaultItemId }),
      });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vault-collections"] }),
  });

  const removeFromCollection = useMutation({
    mutationFn: async ({ collectionId, vaultItemId }: { collectionId: number; vaultItemId: number }) => {
      await apiFetch(`/api/vault/collections/${collectionId}/items/${vaultItemId}`, { method: "DELETE" });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vault-collections"] }),
  });

  const totalItems = stats?.totalVaultItems ?? 0;
  const typeCounts = stats?.typeCounts ?? {};

  const itemsInTab = (tab: TabId): number => {
    if (tab === "all") return totalItems;
    if (tab === "favorites") return stats?.favoritesCount ?? 0;
    if (tab === "collections") return stats?.collectionsCount ?? 0;
    return typeCounts[tab] ?? 0;
  };

  const isItemsTab = (tab: TabId) => tab === "all" || Object.keys(TYPE_CFG).includes(tab) || tab === "favorites";

  // Group separators
  const tabGroups = ["items", "organize", "intelligence", "modes"];
  const groupLabels: Record<string, string> = { items: "Intelligence", organize: "Organize", intelligence: "Discovery", modes: "Practice" };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader title="Vault" description="Every pattern, phrase and structure you've kept. Drill one until it comes out on its own.">
        <HeaderStats
          stats={[
            { label: "Items", value: totalItems },
            { label: "Favorites", value: stats?.favoritesCount ?? 0 },
            { label: "Collections", value: stats?.collectionsCount ?? 0 },
            { label: "Not drilled", value: stats?.neverPracticedCount ?? 0 },
          ]}
        />
      </PageHeader>

      {/* Tab Bar */}
      <div className="overflow-x-auto pb-1">
        <div className="flex items-center gap-1 min-w-max">
          {tabGroups.map((group, gi) => {
            const groupTabs = TABS.filter(t => t.group === group);
            return (
              <div key={group} className="flex items-center gap-1">
                {gi > 0 && <div className="w-px h-5 bg-border mx-1" />}
                {groupTabs.map(tab => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  const n = itemsInTab(tab.id);
                  const isModesTab = tab.group === "modes" || tab.group === "intelligence";
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all whitespace-nowrap",
                        active
                          ? isModesTab
                            ? "bg-primary text-primary-foreground border-primary shadow-sm"
                            : "bg-card border-border shadow-sm text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                      {n > 0 && !isModesTab && (
                        <span className={cn("font-mono text-[11px] px-1.5 py-0.5 rounded-full", active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground/80")}>{n}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div>
        {activeTab === "all" && (
          <ItemsGridView typeFilter={null} onItemClick={setDetailItem} onToggleFavorite={id => toggleFavorite.mutate(id)} onDelete={id => deleteItem.mutate(id)} />
        )}
        {(Object.keys(TYPE_CFG) as VaultItemType[]).includes(activeTab as VaultItemType) && (
          <ItemsGridView typeFilter={activeTab as VaultItemType} onItemClick={setDetailItem} onToggleFavorite={id => toggleFavorite.mutate(id)} onDelete={id => deleteItem.mutate(id)} />
        )}
        {activeTab === "favorites" && (
          <ItemsGridView typeFilter={null} favoritesOnly onItemClick={setDetailItem} onToggleFavorite={id => toggleFavorite.mutate(id)} onDelete={id => deleteItem.mutate(id)} />
        )}
        {activeTab === "collections" && (
          <CollectionsView onItemClick={setDetailItem} onToggleFavorite={id => toggleFavorite.mutate(id)} onDelete={id => deleteItem.mutate(id)} />
        )}
        {activeTab === "discovery" && (
          <DiscoveryView onItemClick={setDetailItem} onToggleFavorite={id => toggleFavorite.mutate(id)} onDelete={id => deleteItem.mutate(id)} />
        )}
        {activeTab === "swap" && <SwapModeView />}
        {activeTab === "scenario" && <ScenarioModeView />}
      </div>

      {/* Detail modal */}
      {detailItem && (
        <ItemDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
          onToggleFavorite={id => toggleFavorite.mutate(id)}
          onDelete={id => deleteItem.mutate(id)}
          collections={collections}
          onAddToCollection={(colId, itemId) => addToCollection.mutate({ collectionId: colId, vaultItemId: itemId })}
          onRemoveFromCollection={(colId, itemId) => removeFromCollection.mutate({ collectionId: colId, vaultItemId: itemId })}
        />
      )}
    </div>
  );
}
