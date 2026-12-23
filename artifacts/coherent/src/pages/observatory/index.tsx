import { HeaderStats, PageHeader } from "@/components/layout/page-header";
import { apiFetch, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Telescope, Plus, Play, Eye, Brain, MessageCircle, Network, Link2,
  Zap, RotateCcw, Scale, Palette, Gem, Video, Mic, FileText, BookOpen,
  ChevronRight, Clock, CheckCircle, BarChart3, Sparkles, Archive, Globe, Upload, X, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type Session = {
  id: number;
  title: string;
  description: string;
  sourceType: "video" | "audio" | "text" | "file";
  status: "active" | "completed" | "archived";
  minedCount: number;
  notesCount: number;
  createdAt: string;
  updatedAt: string;
};

type Metrics = {
  observationScore: number; reflectionDepth: number; conceptMastery: number;
  criticalThinking: number; connectionScore: number; curiosityIndex: number;
  mentalFlexibility: number; retentionScore: number; creationScore: number; wisdomScore: number;
};

type WisdomEntry = {
  id: number; rawInsight: string; refinedPrinciple: string;
  why: string; nextReviewAt: string | null; createdAt: string;
};

// ─── Lab Definitions ──────────────────────────────────────────────────────────

const LABS = [
  { id: "observation", label: "Observation Lab", icon: Eye, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", desc: "Notice hidden patterns, unstated assumptions, and missing evidence.", activity: "5 Deep Questions" },
  { id: "reflection", label: "Reflection Lab", icon: Brain, color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20", desc: "AI-guided 5-level progressive journaling — each answer unlocks the next.", activity: "5-Level Deep Dive" },
  { id: "socratic", label: "Socratic Lab", icon: MessageCircle, color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20", desc: "State a belief. The AI becomes Socrates and dismantles it.", activity: "Intellectual Dialogue" },
  { id: "concept", label: "Concept Lab", icon: Network, color: "text-teal-400", bg: "bg-teal-500/10", border: "border-teal-500/20", desc: "Extract every idea and map it into a structured knowledge web.", activity: "Concept Extraction" },
  { id: "connection", label: "Connection Lab", icon: Link2, color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20", desc: "Bridge this content to existing knowledge across all domains.", activity: "Cross-Domain Linking" },
  { id: "challenge", label: "Challenge Lab", icon: Zap, color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20", desc: "Real-world application scenarios at 3 difficulty levels.", activity: "3-Level Challenges" },
  { id: "reconstruction", label: "Reconstruct Lab", icon: RotateCcw, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", desc: "Close the content. Rebuild from memory. AI scores your retention.", activity: "Memory Reconstruction" },
  { id: "debate", label: "Debate Lab", icon: Scale, color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20", desc: "Defend both sides with equal force. Develop intellectual flexibility.", activity: "Dual-Perspective Defense" },
  { id: "creation", label: "Creation Lab", icon: Palette, color: "text-pink-400", bg: "bg-pink-500/10", border: "border-pink-500/20", desc: "Build original frameworks, analogies, stories, or mental models.", activity: "Original Construction" },
  { id: "wisdom", label: "Wisdom Lab", icon: Gem, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", desc: "Distil one timeless principle. AI refines it. Archived for 90-day review.", activity: "Principle Archive" },
];

const METRIC_DEFS = [
  { key: "observationScore", label: "Observation", color: "#3B82F6" },
  { key: "reflectionDepth", label: "Reflection", color: "#8B5CF6" },
  { key: "conceptMastery", label: "Concept Mastery", color: "#14B8A6" },
  { key: "criticalThinking", label: "Critical Thinking", color: "#F97316" },
  { key: "connectionScore", label: "Connections", color: "#22C55E" },
  { key: "curiosityIndex", label: "Curiosity", color: "#EC4899" },
  { key: "mentalFlexibility", label: "Flexibility", color: "#7C3AED" },
  { key: "retentionScore", label: "Retention", color: "#EF4444" },
  { key: "creationScore", label: "Creation", color: "#EC4899" },
  { key: "wisdomScore", label: "Wisdom", color: "#F59E0B" },
] as const;

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useSessions() {
  return useQuery<Session[]>({
    queryKey: ["observatory-sessions"],
    queryFn: async () => (await apiFetch("/api/observatory/sessions")).json() as Promise<Session[]>,
  });
}

function useMetrics() {
  return useQuery<{ aggregate: Metrics | null; bySession: unknown[] }>({
    queryKey: ["observatory-metrics"],
    queryFn: async () => (await apiFetch("/api/observatory/metrics")).json() as Promise<{ aggregate: Metrics | null; bySession: unknown[] }>,
  });
}

function useWisdom() {
  return useQuery<WisdomEntry[]>({
    queryKey: ["observatory-wisdom"],
    queryFn: async () => (await apiFetch("/api/observatory/wisdom")).json() as Promise<WisdomEntry[]>,
  });
}

// ─── New Session Modal ────────────────────────────────────────────────────────

function NewSessionModal({ open, onClose, onCreated }: {
  open: boolean; onClose: () => void; onCreated: (id: number) => void;
}) {
  const [title, setTitle] = useState("");
  const [sourceType, setSourceType] = useState<"text" | "video" | "audio" | "file">("text");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileSelect(f: File) {
    setFile(f);
    if (!title.trim()) setTitle(f.name.replace(/\.[^/.]+$/, ""));
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (sourceType === "file") {
        if (!file) throw new Error("No file selected");
        const { id } = await uploadFile(file);
        const r = await postJson("/api/observatory/upload", { fileId: id, title: title.trim() || file.name });
        const data = await r.json() as { session: Session };
        return data.session;
      }
      const r = await apiFetch("/api/observatory/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), sourceType,
          sourceUrl: sourceUrl.trim() || undefined,
          sourceText: sourceText.trim() || undefined,
        }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json() as Promise<Session>;
    },
    onSuccess: s => onCreated(s.id),
  });

  const canSubmit = title.trim() && (sourceType !== "file" || !!file);

  const TYPES = [
    { id: "text" as const, label: "Text / Article", icon: FileText },
    { id: "video" as const, label: "Video", icon: Video },
    { id: "audio" as const, label: "Audio / Podcast", icon: Mic },
    { id: "file" as const, label: "Document / PDF", icon: BookOpen },
  ];

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm">
            <Telescope className="w-4 h-4 text-primary" /> New Study Session
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-1">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Session Title</label>
            <Input placeholder="e.g. Simon Sinek — How Great Leaders Inspire Action" value={title} onChange={e => setTitle(e.target.value)} className="bg-muted/30 border-border" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Content Type</label>
            <div className="grid grid-cols-4 gap-2">
              {TYPES.map(t => {
                const Icon = t.icon;
                return (
                  <button key={t.id} onClick={() => setSourceType(t.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-[11px] font-medium transition-all ${
                      sourceType === t.id ? "bg-primary/10 border-primary/40 text-primary" : "bg-muted/20 border-border text-muted-foreground hover:border-border/80"
                    }`}
                  >
                    <Icon className="w-4 h-4" />{t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(sourceType === "video" || sourceType === "audio") && (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">URL</label>
              <Input placeholder="https://youtube.com/watch?v=..." value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} className="bg-muted/30 border-border font-mono text-xs" />
            </div>
          )}

          {sourceType === "file" ? (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Upload Document <span className="font-normal normal-case">— PDF, DOCX, or TXT</span>
              </label>
              <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt,.md" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }} />
              {file ? (
                <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/30 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{file.name}</p>
                    <p className="text-[11px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                  </div>
                  <button onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }}
                    className="p-1 rounded text-muted-foreground hover:text-foreground">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => {
                    e.preventDefault(); setDragOver(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                  className={`w-full flex flex-col items-center gap-2 p-6 rounded-xl border-2 border-dashed transition-all text-center ${
                    dragOver ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/30 hover:bg-muted/20"
                  }`}
                >
                  <Upload className={`w-6 h-6 ${dragOver ? "text-primary" : "text-muted-foreground/80"}`} />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Click to browse or drag & drop</p>
                    <p className="text-[11px] text-muted-foreground/80 mt-0.5">PDF · DOCX · TXT — up to 20 MB</p>
                  </div>
                </button>
              )}
            </div>
          ) : (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Content / Transcript <span className="font-normal normal-case text-muted-foreground/80">(paste text to power all 10 labs)</span>
              </label>
              <Textarea placeholder="Paste the full text, transcript, or key passages here…" value={sourceText} onChange={e => setSourceText(e.target.value)} className="bg-muted/30 border-border resize-none h-28 text-sm" />
            </div>
          )}

          <Button className="w-full gap-2" disabled={!canSubmit || createMutation.isPending} onClick={() => createMutation.mutate()}>
            {createMutation.isPending ? <div className="w-4 h-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" /> : <Play className="w-4 h-4" />}
            {createMutation.isPending && sourceType === "file" ? "Processing file…" : "Begin Session"}
          </Button>
          {createMutation.isError && (
            <p className="text-xs text-destructive text-center">{(createMutation.error as Error).message}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Thinking Evolution Map ───────────────────────────────────────────────────

function ThinkingEvolutionMap({ aggregate }: { aggregate: Metrics | null }) {
  if (!aggregate) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center gap-3 text-muted-foreground/80">
        <Globe className="w-10 h-10" />
        <p className="text-xs max-w-xs">Complete lab exercises in a study session to see your cognitive profile emerge here</p>
      </div>
    );
  }

  const data = [
    { metric: "Observe", value: aggregate.observationScore },
    { metric: "Reflect", value: aggregate.reflectionDepth },
    { metric: "Critical", value: aggregate.criticalThinking },
    { metric: "Concept", value: aggregate.conceptMastery },
    { metric: "Connect", value: aggregate.connectionScore },
    { metric: "Flexible", value: aggregate.mentalFlexibility },
    { metric: "Retain", value: aggregate.retentionScore },
    { metric: "Create", value: aggregate.creationScore },
    { metric: "Curious", value: aggregate.curiosityIndex },
    { metric: "Wisdom", value: aggregate.wisdomScore },
  ];

  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#ffffff08" />
        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 9, fill: "#ffffff40" }} />
        <Radar name="You" dataKey="value" stroke="#FF4D2E" fill="#FF4D2E" fillOpacity={0.15} dot={{ fill: "#FF4D2E", r: 2 }} />
        <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", borderRadius: 8, fontSize: 11 }} formatter={(v: number) => [`${v}/100`, ""]} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// ─── History Section ──────────────────────────────────────────────────────────

function HistorySection({ sessions, navigate, sourceIcons }: {
  sessions: Session[];
  navigate: (path: string) => void;
  sourceIcons: Record<string, React.ComponentType<{ className?: string }>>;
}) {
  const [tab, setTab] = useState<"active" | "completed">("active");
  const active = sessions.filter(s => s.status === "active");
  const completed = sessions.filter(s => s.status === "completed");
  const shown = tab === "active" ? active : completed;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" /> History
          <span className="text-muted-foreground font-normal text-xs">· {sessions.length}</span>
        </h2>
        <div className="flex items-center gap-1 bg-muted/30 border border-border rounded-lg p-0.5">
          <button onClick={() => setTab("active")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
              tab === "active" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            Active{active.length > 0 && <span className="text-muted-foreground">·{active.length}</span>}
          </button>
          <button onClick={() => setTab("completed")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
              tab === "completed" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}>
            <CheckCircle className="w-3 h-3 text-green-400" />
            Completed{completed.length > 0 && <span className="text-muted-foreground">·{completed.length}</span>}
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground/80">
          {tab === "active" ? <Play className="w-8 h-8" /> : <Archive className="w-8 h-8" />}
          <p className="text-xs">{tab === "active" ? "No active sessions" : "No completed sessions yet"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {shown.map(session => {
            const Icon = sourceIcons[session.sourceType] ?? FileText;
            const isActive = session.status === "active";
            return (
              <motion.div key={session.id} layout
                className={`group border rounded-2xl p-4 cursor-pointer transition-all ${
                  isActive
                    ? "bg-card border-border hover:border-primary/20 hover:shadow-md"
                    : "bg-card/50 border-border/50 hover:border-border hover:bg-card"
                }`}
                onClick={() => navigate(`/observatory/${session.id}`)}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive ? "bg-green-500/10 border border-green-500/20" : "bg-muted/30 border border-border"
                    }`}>
                      <Icon className={`w-4 h-4 ${isActive ? "text-green-400" : "text-muted-foreground"}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-snug truncate">{session.title}</p>
                      <p className="text-[11px] text-muted-foreground capitalize">{session.sourceType} session</p>
                    </div>
                  </div>
                  {isActive ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                      <span className="text-[11px] text-green-400 font-medium">Active</span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-0.5 shrink-0">
                      <CheckCircle className="w-3 h-3 text-green-400" />Done
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-0.5"><Sparkles className="w-3 h-3" /> {session.minedCount} mined</span>
                    <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" /> {new Date(session.updatedAt).toLocaleDateString()}</span>
                  </div>
                  <span className="text-[11px] text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                    Open <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Observatory() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [newSessionOpen, setNewSessionOpen] = useState(false);

  const { data: sessions = [], isLoading } = useSessions();
  const { data: metricsData } = useMetrics();
  const { data: wisdom = [] } = useWisdom();

  const aggregate = metricsData?.aggregate ?? null;
  const SOURCE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    video: Video, audio: Mic, text: FileText, file: BookOpen,
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Observatory"
        description="Study one speech, video or article in depth. Ten labs each train a different part of how you think before you speak."
      >
        <HeaderStats
          stats={[
            { label: "Sessions", value: sessions.length },
            { label: "Mined", value: sessions.reduce((a, s) => a + s.minedCount, 0) },
            { label: "Wisdom", value: wisdom.length },
          ]}
        />
        <Button size="lg" onClick={() => setNewSessionOpen(true)}>
          <Plus /> New session
        </Button>
      </PageHeader>

      {/* ── Metrics + Evolution Map ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" /> Cognitive Metrics
            </h2>
            {aggregate && (
              <span className="text-[11px] font-mono text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">
                {metricsData?.bySession?.length ?? 0} sessions
              </span>
            )}
          </div>
          {aggregate ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {METRIC_DEFS.map(m => {
                const score = aggregate[m.key] ?? 0;
                return (
                  <div key={m.key} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground">{m.label}</span>
                      <span className="text-[11px] font-bold tabular-nums" style={{ color: m.color }}>{score}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted/40">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, backgroundColor: m.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center gap-2 text-muted-foreground/80">
              <Sparkles className="w-8 h-8" />
              <p className="text-xs">Use cognitive labs in a session to build your metrics</p>
            </div>
          )}
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" /> Thinking Evolution Map
          </h2>
          <ThinkingEvolutionMap aggregate={aggregate} />
        </div>
      </div>

      {/* ── 10 Cognitive Labs ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" /> The 10 Cognitive Labs
          </h2>
          <p className="text-xs text-muted-foreground">Accessible inside any study session</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {LABS.map((lab, i) => {
            const Icon = lab.icon;
            return (
              <motion.div key={lab.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                onClick={() => setNewSessionOpen(true)}
                className={`group cursor-pointer bg-card border ${lab.border} rounded-2xl p-3.5 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 space-y-2.5`}
              >
                <div className={`w-8 h-8 rounded-xl ${lab.bg} border ${lab.border} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${lab.color}`} />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold leading-snug">{lab.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">{lab.desc}</p>
                </div>
                <div className={`text-[11px] font-bold uppercase tracking-wider ${lab.color} flex items-center gap-1`}>
                  <Sparkles className="w-2.5 h-2.5" />{lab.activity}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Wisdom Archive ── */}
      {wisdom.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Gem className="w-4 h-4 text-amber-400" /> Wisdom Archive
            <span className="text-muted-foreground font-normal text-xs">· {wisdom.length} principles</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wisdom.slice(0, 4).map(w => (
              <div key={w.id} className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <Gem className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-sm font-medium leading-relaxed">{w.refinedPrinciple || w.rawInsight}</p>
                </div>
                {w.why && <p className="text-[11px] text-muted-foreground pl-5 italic leading-relaxed">{w.why}</p>}
                {w.nextReviewAt && (
                  <div className="pl-5 flex items-center gap-1 text-[11px] text-amber-400/60">
                    <Clock className="w-3 h-3" />
                    Review: {new Date(w.nextReviewAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── History ── */}
      {sessions.length > 0 && (
        <HistorySection sessions={sessions} navigate={navigate} sourceIcons={SOURCE_ICONS} />
      )}

      {/* ── Empty State ── */}
      {!isLoading && sessions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-5">
          <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Telescope className="w-10 h-10 text-primary/50" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold">Begin Your First Session</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Load any content — speech, article, video, or podcast — and engage through 10 cognitive labs designed to make you a sharper thinker.
            </p>
          </div>
          <Button onClick={() => setNewSessionOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Start Your First Session
          </Button>
        </div>
      )}

      <NewSessionModal
        open={newSessionOpen}
        onClose={() => setNewSessionOpen(false)}
        onCreated={id => {
          setNewSessionOpen(false);
          void qc.invalidateQueries({ queryKey: ["observatory-sessions"] });
          navigate(`/observatory/${id}`);
        }}
      />
    </div>
  );
}
