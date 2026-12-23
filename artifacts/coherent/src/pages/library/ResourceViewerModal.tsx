import { apiFetch, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  X, Telescope, Video, Mic, FileText, Highlighter, Zap, Play,
  ExternalLink, Loader2, Check, Activity, Sparkles, Hash, Clock,
  BookOpen, Upload, Link2, PlusCircle, ChevronDown,
  Camera, Download, Scissors, Radio, StopCircle, RefreshCw, Mic2,
  Brain, NotebookPen, AlignLeft, Tag, ChevronRight, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PDFViewerPanel } from "./PDFViewerPanel";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ResourceType = "video" | "audio" | "text" | "document";

export type TranscriptSegment = { text: string; start: number; end: number };

export type Resource = {
  id: number; title: string; type: ResourceType; categoryId: number | null;
  tags: string[]; source: string; url: string | null; description: string;
  progressStatus: string; progressPosition: number;
  lastStudiedAt: string | null; observatorySessionId: number | null;
  notes: string; createdAt: string; updatedAt: string;
  transcript?: string | null;
  transcriptSegments?: TranscriptSegment[] | null;
  fileUrl?: string | null;
};

export type HighlightColor = "yellow" | "blue" | "green" | "pink" | "orange";

type Highlight = {
  id: number; resourceId: number; text: string; color: HighlightColor;
  context: string; createdAt: string;
};

type MinedItem = {
  id: number; resourceId: number; vaultItemId: number | null;
  type: string; name: string; content: string; explanation: string; formula: string;
  timestampSeconds: number | null; context: string; createdAt: string;
};

type LedgerNote = { id: number; resourceId: number; content: string; tags: string[]; createdAt: string; };
type SavedClip = { id: string; start: number; end: number | null; text: string; timestamp: string; };

type AnalysisData = {
  summary?: string;
  communicationScore?: number;
  patterns?: { name: string; description: string; formula: string }[];
  persuasion?: { technique: string; example: string; effect: string }[];
  toneAnalysis?: string;
  structuralBreakdown?: string;
  powerPhrases?: string[];
};

// ─── Constants ─────────────────────────────────────────────────────────────────

const HIGHLIGHT_COLORS: Record<HighlightColor, { label: string; bg: string; border: string; text: string; dot: string; pill: string }> = {
  yellow: { label: "Phrase",     bg: "bg-yellow-400/20",  border: "border-yellow-400/40", text: "text-yellow-300", dot: "bg-yellow-400", pill: "bg-yellow-400/15 text-yellow-300 border-yellow-400/30" },
  blue:   { label: "Structure",  bg: "bg-blue-400/20",    border: "border-blue-400/40",   text: "text-blue-300",   dot: "bg-blue-400",   pill: "bg-blue-400/15 text-blue-300 border-blue-400/30" },
  green:  { label: "Connector",  bg: "bg-green-400/20",   border: "border-green-400/40",  text: "text-green-300",  dot: "bg-green-400",  pill: "bg-green-400/15 text-green-300 border-green-400/30" },
  pink:   { label: "Story",      bg: "bg-pink-400/20",    border: "border-pink-400/40",   text: "text-pink-300",   dot: "bg-pink-400",   pill: "bg-pink-400/15 text-pink-300 border-pink-400/30" },
  orange: { label: "Tone Shift", bg: "bg-orange-400/20",  border: "border-orange-400/40", text: "text-orange-300", dot: "bg-orange-400", pill: "bg-orange-400/15 text-orange-300 border-orange-400/30" },
};

const ITEM_TYPE_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  phrase:     { text: "text-yellow-400",  bg: "bg-yellow-400/10",  border: "border-yellow-400/25" },
  structure:  { text: "text-blue-400",    bg: "bg-blue-400/10",    border: "border-blue-400/25" },
  connector:  { text: "text-green-400",   bg: "bg-green-400/10",   border: "border-green-400/25" },
  vocabulary: { text: "text-purple-400",  bg: "bg-purple-400/10",  border: "border-purple-400/25" },
  tone_shift: { text: "text-orange-400",  bg: "bg-orange-400/10",  border: "border-orange-400/25" },
  pattern:    { text: "text-[#FF4D2E]",   bg: "bg-[#FF4D2E]/10",   border: "border-[#FF4D2E]/25" },
  template:   { text: "text-teal-400",    bg: "bg-teal-400/10",    border: "border-teal-400/25" },
};

const TYPE_ICON: Record<ResourceType, React.FC<{ className?: string }>> = {
  video: Video, audio: Mic, text: FileText, document: BookOpen,
};

const TYPE_STYLE: Record<ResourceType, string> = {
  video:    "bg-red-500/15 border-red-500/30 text-red-400",
  audio:    "bg-purple-500/15 border-purple-500/30 text-purple-400",
  document: "bg-teal-500/15 border-teal-500/30 text-teal-400",
  text:     "bg-blue-500/15 border-blue-500/30 text-blue-400",
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}
function extractVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}
type EmbedInfo = { type: "youtube" | "vimeo" | "audio" | "spotify" | "direct" | null; url: string };
function getEmbedInfo(url: string): EmbedInfo {
  if (!url) return { type: null, url: "" };
  const ytId = extractYouTubeId(url);
  if (ytId) return { type: "youtube", url: `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&enablejsapi=1` };
  const vimeoId = extractVimeoId(url);
  if (vimeoId) return { type: "vimeo", url: `https://player.vimeo.com/video/${vimeoId}` };
  // Spotify: convert share URL → embed URL
  const spotifyMatch = url.match(/open\.spotify\.com\/(track|episode|album|playlist|show)\/([A-Za-z0-9]+)/);
  if (spotifyMatch) return { type: "spotify", url: `https://open.spotify.com/embed/${spotifyMatch[1]}/${spotifyMatch[2]}?utm_source=oembed` };
  if (/\.(mp3|m4a|ogg|wav|aac)(\?|$)/i.test(url)) return { type: "audio", url };
  return { type: "direct", url };
}
function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function applyHighlightsToHtml(raw: string, highlights: Highlight[]): string {
  let html = escapeHtml(raw);
  const sorted = [...highlights].sort((a, b) => b.text.length - a.text.length);
  for (const h of sorted) {
    const escaped = escapeHtml(h.text);
    if (!escaped.trim()) continue;
    const cfg = HIGHLIGHT_COLORS[h.color];
    const mark = `<mark style="border-radius:4px;padding:1px 3px" class="${cfg.bg} ${cfg.border} border" data-hid="${h.id}">${escaped}</mark>`;
    html = html.replace(new RegExp(escapeRegex(escaped), "g"), mark);
  }
  return html.replace(/\n/g, "<br/>");
}

// ─── AddContentPanel ────────────────────────────────────────────────────────────

function AddContentPanel({
  resource, BASE, onContentAdded,
}: {
  resource: Resource;
  BASE: string;
  onContentAdded: (content: string, url?: string, transcript?: string, fileUrl?: string) => void;
}) {
  const [mode, setMode] = useState<"upload" | "link" | "paste">("upload");
  const [url, setUrl] = useState(resource.url ?? "");
  const [pasteText, setPasteText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const { id } = await uploadFile(file);
      const res = await postJson(`${BASE}/api/library/resources/${resource.id}/upload`, { fileId: id });
      const data = await res.json() as { content?: string; transcript?: string; url?: string; fileUrl?: string };
      if (data.content || data.transcript || data.fileUrl) {
        onContentAdded(data.content ?? "", data.url, data.transcript, data.fileUrl);
      }
    } finally {
      setUploading(false);
    }
  }

  async function saveUrl() {
    if (!url.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`${BASE}/api/library/resources/${resource.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      onContentAdded("", url.trim());
    } finally { setSaving(false); }
  }

  async function savePaste() {
    if (!pasteText.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`${BASE}/api/library/resources/${resource.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: pasteText.trim() }),
      });
      onContentAdded(pasteText.trim());
    } finally { setSaving(false); }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
      {/* Hero */}
      <div className="mb-8 text-center space-y-2">
        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#FF4D2E]/20 to-[#FF4D2E]/5 border border-[#FF4D2E]/30 flex items-center justify-center mx-auto mb-4">
          <PlusCircle className="w-7 h-7 text-[#FF4D2E]" />
        </div>
        <h3 className="text-lg font-bold text-foreground">Add Content to Study</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Upload a file or link a source — then highlight, mine, and practice from it.
        </p>
      </div>

      {/* Mode tabs */}
      <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-xl border border-border mb-6 w-full max-w-md">
        {([
          { id: "upload", label: "Upload File", icon: Upload },
          { id: "link",   label: "Paste Link",  icon: Link2 },
          { id: "paste",  label: "Paste Text",  icon: FileText },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setMode(t.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all",
              mode === t.id ? "bg-[#FF4D2E] text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <t.icon className="w-3.5 h-3.5" />{t.label}
          </button>
        ))}
      </div>

      <div className="w-full max-w-md space-y-3">
        {/* Upload mode */}
        {mode === "upload" && (
          <>
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files[0];
                if (f) void handleFile(f);
              }}
              className={cn(
                "relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all",
                dragOver
                  ? "border-[#FF4D2E] bg-[#FF4D2E]/10"
                  : "border-border hover:border-[#FF4D2E]/50 hover:bg-[#FF4D2E]/5"
              )}
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="w-8 h-8 text-[#FF4D2E] animate-spin" />
                  <p className="text-sm font-semibold text-foreground">Extracting content…</p>
                  <p className="text-xs text-muted-foreground">AI is reading your file</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-[#FF4D2E]/10 flex items-center justify-center">
                    <Upload className="w-6 h-6 text-[#FF4D2E]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Drop your file here</p>
                    <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {["PDF", "DOCX", "TXT", "EPUB", "MP3", "MP4"].map(ext => (
                      <span key={ext} className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-border text-muted-foreground/80">
                        {ext}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file"
              accept=".pdf,.docx,.txt,.epub,.mp3,.mp4,.m4a,.ogg,.wav"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) void handleFile(f); }}
            />
          </>
        )}

        {/* Link mode */}
        {mode === "link" && (
          <div className="space-y-3">
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              onKeyDown={e => e.key === "Enter" && saveUrl()}
              placeholder="Paste YouTube, Vimeo, Spotify, podcast, or any URL…"
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:border-[#FF4D2E]/50"
            />
            <div className="flex flex-wrap gap-2">
              {["youtube.com", "vimeo.com", "spotify.com", "open.spotify.com", "podcasts.apple.com"].map(domain => (
                <button key={domain} onClick={() => setUrl(`https://${domain}/`)}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border text-muted-foreground/80 hover:border-[#FF4D2E]/40 hover:text-[#FF4D2E] transition-colors">
                  {domain}
                </button>
              ))}
            </div>
            <button
              onClick={saveUrl}
              disabled={saving || !url.trim()}
              className="w-full py-3 bg-[#FF4D2E] text-white rounded-xl text-sm font-bold hover:bg-[#FF4D2E]/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              {saving ? "Saving…" : "Attach Link"}
            </button>
          </div>
        )}

        {/* Paste text mode */}
        {mode === "paste" && (
          <div className="space-y-3">
            <textarea
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
              placeholder="Paste transcript, article, speech, or any text content you want to study and mine…"
              rows={8}
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:border-[#FF4D2E]/50 resize-none"
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground/80">
              <span>{pasteText.length} chars</span>
              <span>~{Math.ceil(pasteText.split(/\s+/).filter(Boolean).length / 200)} min read</span>
            </div>
            <button
              onClick={savePaste}
              disabled={saving || pasteText.trim().length < 10}
              className="w-full py-3 bg-[#FF4D2E] text-white rounded-xl text-sm font-bold hover:bg-[#FF4D2E]/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {saving ? "Saving…" : "Save Content"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ResourceViewerModal ───────────────────────────────────────────────────────

export function ResourceViewerModal({
  resource: initialResource,
  categoryName,
  onClose,
  onOpenObservatory,
}: {
  resource: Resource;
  categoryName: string;
  onClose: () => void;
  onOpenObservatory: (r: Resource) => void;
}) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [resource, setResource] = useState(initialResource);
  const [activeTab, setActiveTab] = useState<"transcript" | "analysis" | "ledger" | "extracted" | "practice" | "highlights">("transcript");
  const [showTranscriptPanel, setShowTranscriptPanel] = useState(false);

  // Data
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [minedItems, setMinedItems] = useState<MinedItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Transcript + timed segments
  const [transcript, setTranscript] = useState(resource.transcript ?? "");
  const [segments, setSegments] = useState<TranscriptSegment[]>(
    Array.isArray(resource.transcriptSegments) ? resource.transcriptSegments as TranscriptSegment[] : []
  );
  const initType: "timed" | "analysis" | null =
    Array.isArray(resource.transcriptSegments) && (resource.transcriptSegments as TranscriptSegment[]).length > 0
      ? "timed"
      : resource.transcript ? "analysis" : null;
  const [transcriptType, setTranscriptType] = useState<"timed" | "analysis" | null>(initType);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  // Analysis
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  // Insight Ledger
  const [ledgerNotes, setLedgerNotes] = useState<LedgerNote[]>([]);
  const [newLedgerContent, setNewLedgerContent] = useState("");
  const [newLedgerTags, setNewLedgerTags] = useState<string[]>([]);
  const [ledgerTagInput, setLedgerTagInput] = useState("");

  // Shadow Clips (saved transcript segments)
  const [savedClips, setSavedClips] = useState<SavedClip[]>([]);

  // Playback time tracking for active segment highlighting
  const [currentTime, setCurrentTime] = useState(0);

  // Video seeking refs (YouTube IFrame + uploaded video)
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Selection popup
  const [selPopup, setSelPopup] = useState<{ text: string; x: number; y: number } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Mining
  const [miningText, setMiningText] = useState("");
  const [miningLoading, setMiningLoading] = useState(false);
  const [miningResult, setMiningResult] = useState<MinedItem | null>(null);

  // Practice
  const [practicingItem, setPracticingItem] = useState<MinedItem | null>(null);
  const [scenario, setScenario] = useState<{ scenario: string; instruction: string } | null>(null);
  const [drillResp, setDrillResp] = useState("");
  const [drillResult, setDrillResult] = useState<{ score: number; feedback: string; encouragement: string } | null>(null);
  const [drillLoading, setDrillLoading] = useState(false);

  const embed = resource.url ? getEmbedInfo(resource.url) : null;
  const TypeIcon = TYPE_ICON[resource.type];
  const isPdfMode = !!(resource.fileUrl && /\.pdf$/i.test(resource.fileUrl));
  const hasContent = !!(resource.description || resource.url || transcript || resource.fileUrl);
  const practicableItems = minedItems.filter(m => m.vaultItemId);

  // ── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    setDataLoading(true);
    Promise.all([
      apiFetch(`${BASE}/api/library/resources/${resource.id}/highlights`).then(r => r.json()),
      apiFetch(`${BASE}/api/library/resources/${resource.id}/mined`).then(r => r.json()),
      apiFetch(`${BASE}/api/library/resources/${resource.id}/ledger`).then(r => r.json()),
    ]).then(([hl, mi, ln]) => {
      setHighlights(Array.isArray(hl) ? hl as Highlight[] : []);
      setMinedItems(Array.isArray(mi) ? mi as MinedItem[] : []);
      setLedgerNotes(Array.isArray(ln) ? ln as LedgerNote[] : []);
    }).finally(() => setDataLoading(false));
  }, [resource.id, BASE]);

  // Track video playback time for active segment highlighting
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const handler = () => setCurrentTime(v.currentTime);
    v.addEventListener("timeupdate", handler);
    return () => v.removeEventListener("timeupdate", handler);
  });

  // ── Text selection → popup ─────────────────────────────────────────────────
  const onMouseUp = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { setSelPopup(null); return; }
    const text = sel.toString().trim();
    if (text.length < 3) { setSelPopup(null); return; }
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const cRect = contentRef.current?.getBoundingClientRect();
    if (!cRect) return;
    const x = rect.left + rect.width / 2 - cRect.left;
    const y = rect.top - cRect.top;
    setSelPopup({ text, x, y });
  }, []);

  // ── Highlight ──────────────────────────────────────────────────────────────
  async function saveHighlight(text: string, color: HighlightColor) {
    const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/highlights`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, color }),
    });
    const h = await res.json() as Highlight;
    setHighlights(hs => [h, ...hs]);
    setSelPopup(null);
    window.getSelection()?.removeAllRanges();
    setActiveTab("highlights");
  }

  async function deleteHighlight(id: number) {
    await apiFetch(`${BASE}/api/library/highlights/${id}`, { method: "DELETE" });
    setHighlights(hs => hs.filter(h => h.id !== id));
  }

  // ── Mine ──────────────────────────────────────────────────────────────────
  async function startMining(text: string) {
    setMiningText(text);
    setMiningResult(null);
    setMiningLoading(true);
    setActiveTab("extracted");
    setSelPopup(null);
    window.getSelection()?.removeAllRanges();
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/mine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, resourceTitle: resource.title }),
      });
      const item = await res.json() as MinedItem;
      setMiningResult(item);
      setMinedItems(mi => [item, ...mi]);
    } finally {
      setMiningLoading(false);
    }
  }

  // ── Video seeking ─────────────────────────────────────────────────────────
  function seekTo(seconds: number) {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: "seekTo", args: [seconds, true] }),
      "*"
    );
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play().catch(() => {});
    }
  }

  // ── Transcript ────────────────────────────────────────────────────────────
  async function generateTranscript() {
    setTranscriptLoading(true);
    setActiveTab("transcript");
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/transcript`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: resource.url, title: resource.title, description: resource.description }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Server error ${res.status}: ${errText.slice(0, 200)}`);
      }
      const data = await res.json() as { transcript: string; segments?: TranscriptSegment[]; type?: "timed" | "analysis" };
      setTranscript(data.transcript);
      if (Array.isArray(data.segments) && data.segments.length > 0) {
        setSegments(data.segments);
      }
      setTranscriptType(data.type ?? (data.segments?.length ? "timed" : "analysis"));
    } catch (err) {
      console.error("Transcript generation failed:", err);
    } finally {
      setTranscriptLoading(false);
    }
  }

  // ── Practice (mini drill) ─────────────────────────────────────────────────
  async function startPractice(item: MinedItem) {
    if (!item.vaultItemId) return;
    setPracticingItem(item);
    setScenario(null);
    setDrillResult(null);
    setDrillResp("");
    setDrillLoading(true);
    try {
      const res = await apiFetch(`${BASE}/api/vault/items/${item.vaultItemId}/drill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "generate" }),
      });
      const d = await res.json() as { scenario: string; instruction: string; tip: string };
      setScenario(d);
    } finally { setDrillLoading(false); }
  }

  async function submitDrill() {
    if (!practicingItem?.vaultItemId || !drillResp.trim()) return;
    setDrillLoading(true);
    try {
      const res = await apiFetch(`${BASE}/api/vault/items/${practicingItem.vaultItemId}/drill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "evaluate", scenario: scenario?.scenario, response: drillResp }),
      });
      setDrillResult(await res.json() as { score: number; feedback: string; encouragement: string });
    } finally { setDrillLoading(false); }
  }

  // ── AI Analysis ───────────────────────────────────────────────────────────
  async function generateAnalysis() {
    setAnalysisLoading(true);
    setActiveTab("analysis");
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/analysis`, { method: "POST" });
      if (!res.ok) throw new Error(`${res.status}`);
      setAnalysis(await res.json() as AnalysisData);
    } catch (err) {
      console.error("Analysis failed:", err);
    } finally {
      setAnalysisLoading(false);
    }
  }

  // ── Insight Ledger ────────────────────────────────────────────────────────
  async function addLedgerNote() {
    if (!newLedgerContent.trim()) return;
    // Flush any pending tag text that the user typed but didn't press Enter on
    const pendingTag = ledgerTagInput.trim();
    const allTags = pendingTag && !newLedgerTags.includes(pendingTag)
      ? [...newLedgerTags, pendingTag]
      : [...newLedgerTags];
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/ledger`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newLedgerContent.trim(), tags: allTags }),
      });
      const note = await res.json() as LedgerNote;
      setLedgerNotes(ns => [note, ...ns]);
      setNewLedgerContent("");
      setNewLedgerTags([]);
      setLedgerTagInput("");
    } catch (err) {
      console.error("Ledger save failed:", err);
    }
  }

  async function deleteLedgerNote(id: number) {
    await apiFetch(`${BASE}/api/library/ledger/${id}`, { method: "DELETE" });
    setLedgerNotes(ns => ns.filter(n => n.id !== id));
  }

  function handleAddNote(text: string, timestamp: string) {
    setNewLedgerContent(`[${timestamp}] ${text}`);
    setActiveTab("ledger");
  }

  function handleSaveClip(seg: TranscriptSegment) {
    const fmtT = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    const clip: SavedClip = {
      id: `${seg.start}-${Date.now()}`,
      start: seg.start,
      end: seg.end ?? null,
      text: seg.text,
      timestamp: fmtT(seg.start),
    };
    setSavedClips(cs => [clip, ...cs]);
    setActiveTab("practice");
  }

  // ── Content added callback ─────────────────────────────────────────────────
  function handleContentAdded(content: string, url?: string, transcriptText?: string, fileUrl?: string) {
    if (transcriptText) setTranscript(transcriptText);
    setResource(r => ({
      ...r,
      description: r.description?.trim() ? r.description : (content || r.description),
      transcript: transcriptText ?? r.transcript,
      url: url ?? r.url,
      fileUrl: fileUrl ?? r.fileUrl,
    }));
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const contentHtml = applyHighlightsToHtml(resource.description || "", highlights);
  const transcriptHtml = applyHighlightsToHtml(transcript, highlights);

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch"
      style={{ background: "rgba(0,0,0,0.88)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative m-2.5 flex-1 rounded-2xl overflow-hidden flex flex-col max-w-[1500px] mx-auto animate-in slide-in-from-bottom-3 duration-200 shadow-2xl"
        style={{ background: "#0E0E0E", border: "1px solid rgba(255,77,46,0.15)" }}>

        {/* ══ HEADER ══ */}
        <div className="shrink-0 relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, rgba(255,77,46,0.12) 0%, rgba(255,77,46,0.04) 40%, transparent 100%)", borderBottom: "1px solid rgba(255,77,46,0.15)" }}>
          <div className="flex items-center gap-3.5 px-5 py-3.5">
            {/* Type badge */}
            <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center border shrink-0", TYPE_STYLE[resource.type])}>
              <TypeIcon className="w-4.5 h-4.5" />
            </div>

            {/* Title + meta */}
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-foreground text-sm leading-tight truncate">{resource.title}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] text-[#FF4D2E]/80 font-semibold">{categoryName}</span>
                {resource.source && <span className="text-[11px] text-muted-foreground/80">· {resource.source}</span>}
                {resource.tags.slice(0, 2).map(t => (
                  <span key={t} className="text-[11px] px-1.5 py-0.5 rounded-full border border-border text-muted-foreground/80">{t}</span>
                ))}
              </div>
            </div>

            {/* Stats + actions */}
            <div className="flex items-center gap-2 shrink-0">
              {minedItems.length > 0 && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
                  style={{ background: "rgba(255,77,46,0.12)", border: "1px solid rgba(255,77,46,0.25)", color: "#FF4D2E" }}>
                  <Zap className="w-3 h-3" /> {minedItems.length} mined
                </div>
              )}
              {highlights.length > 0 && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-yellow-500/25 bg-yellow-500/10 text-yellow-400 text-[11px] font-bold">
                  <Highlighter className="w-3 h-3" /> {highlights.length}
                </div>
              )}
              <button
                onClick={() => onOpenObservatory(resource)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all hover:shadow-lg"
                style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.3)", color: "#FF4D2E" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,77,46,0.2)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,77,46,0.1)"; }}
              >
                <Telescope className="w-3.5 h-3.5" /> Deep Study
              </button>
              <button
                onClick={onClose}
                className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ══ BODY ══ */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">

          {/* ── LEFT: Content Pane ── */}
          <div
            className={cn(
              "flex-1 min-w-0 min-h-0 relative",
              isPdfMode ? "flex flex-col overflow-hidden" : "overflow-y-auto",
            )}
            ref={contentRef}
            onMouseUp={onMouseUp}
            style={{ background: "var(--background)" }}
          >
            {!hasContent ? (
              /* No content → show Add Content panel */
              <AddContentPanel resource={resource} BASE={BASE} onContentAdded={handleContentAdded} />
            ) : (
              <>
                {/* Video / Audio embed */}
                {(resource.type === "video" || resource.type === "audio") && (
                  <div>
                    {embed?.type === "youtube" || embed?.type === "vimeo" ? (
                      <div className="relative bg-black" style={{ paddingBottom: "56.25%" }}>
                        <iframe
                          ref={iframeRef}
                          src={embed.url}
                          className="absolute inset-0 w-full h-full"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          title={resource.title}
                        />
                      </div>
                    ) : embed?.type === "spotify" ? (
                      <div className="px-4 pt-4 pb-2">
                        <iframe
                          src={embed.url}
                          width="100%"
                          height="232"
                          frameBorder="0"
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                          title={resource.title}
                          style={{ borderRadius: "14px" }}
                        />
                      </div>
                    ) : embed?.type === "audio" ? (
                      <div className="p-6"
                        style={{ background: "linear-gradient(to bottom, rgba(255,77,46,0.07), transparent)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <audio controls className="w-full rounded-xl" src={embed.url} style={{ colorScheme: "light" }} />
                      </div>
                    ) : resource.url ? (
                      <div className="p-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-semibold rounded-xl px-4 py-2.5 transition-colors hover:opacity-80"
                          style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)", color: "#FF4D2E" }}
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Source
                        </a>
                      </div>
                    ) : resource.fileUrl && /\.(mp4|mov|avi|mkv|webm)$/i.test(resource.fileUrl) ? (
                      <div className="relative bg-black" style={{ paddingBottom: "56.25%" }}>
                        <video
                          ref={videoRef}
                          src={`${BASE}${resource.fileUrl}`}
                          controls
                          className="absolute inset-0 w-full h-full"
                        />
                      </div>
                    ) : resource.fileUrl && /\.(mp3|m4a|ogg|wav|aac|flac)$/i.test(resource.fileUrl) ? (
                      <div className="p-6"
                        style={{ background: "linear-gradient(to bottom, rgba(255,77,46,0.07), transparent)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <audio controls className="w-full rounded-xl" src={`${BASE}${resource.fileUrl}`} style={{ colorScheme: "light" }} />
                      </div>
                    ) : null}

                    {/* Transcript → Insights panel redirect */}
                    <div className="px-5 py-3 flex items-center justify-between"
                      style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                      <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1.5">
                        <Hash className="w-3 h-3 text-[#FF4D2E]/40" />
                        {segments.length > 0
                          ? `${segments.length} timed segments in Insights`
                          : transcript ? "Transcript in Insights" : "No transcript yet"}
                      </p>
                      <button
                        onClick={() => { if (!segments.length && !transcript) generateTranscript(); else setActiveTab("transcript"); }}
                        disabled={transcriptLoading}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors disabled:opacity-50"
                        style={{ background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.2)", color: "#FF4D2E" }}
                      >
                        {transcriptLoading
                          ? <Loader2 className="w-3 h-3 animate-spin" />
                          : segments.length > 0 || transcript ? <Hash className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                        {transcriptLoading ? "Generating…" : segments.length > 0 || transcript ? "View Transcript →" : "Generate Transcript"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Text / Document */}
                {(resource.type === "text" || resource.type === "document") && (
                  isPdfMode ? (
                    /* ── PDF Viewer (fills full content pane) ── */
                    <>
                      <div className="flex-1 min-h-0">
                        <PDFViewerPanel url={resource.fileUrl!} />
                      </div>
                      {resource.notes && (
                        <div
                          className="shrink-0 px-5 py-3 flex items-start gap-2"
                          style={{ borderTop: "1px solid #E5E7EB", background: "#FAFAFA" }}
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#FFC72C] shrink-0 mt-0.5" />
                          <p className="text-xs text-gray-600 leading-relaxed">{resource.notes}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    /* ── Text / Extracted content view ── */
                    <div className="p-6 space-y-6">
                      {resource.url && (
                        <a href={resource.url} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors hover:opacity-80"
                          style={{ background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.25)", color: "#FF4D2E" }}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {resource.url.length > 50 ? resource.url.slice(0, 50) + "…" : resource.url}
                        </a>
                      )}

                      {transcript ? (
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                              <Hash className="w-3 h-3 text-[#FF4D2E]/50" /> Extracted Content
                              <span className="text-[11px] text-muted-foreground/80 font-normal normal-case tracking-normal">
                                — {transcript.length.toLocaleString()} chars · select any text to highlight or mine
                              </span>
                            </p>
                          </div>
                          <div
                            className="text-sm text-foreground/85 leading-relaxed select-text whitespace-pre-wrap"
                            dangerouslySetInnerHTML={{ __html: transcriptHtml }}
                            style={{ lineHeight: "1.9" }}
                          />
                        </div>
                      ) : resource.description ? (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80 mb-4">Content</p>
                          <div
                            className="text-sm text-foreground/85 leading-relaxed select-text"
                            dangerouslySetInnerHTML={{ __html: contentHtml }}
                            style={{ lineHeight: "1.8" }}
                          />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-4 py-12 text-center rounded-2xl border border-border/40"
                          style={{ background: "rgba(0,0,0,0.03)" }}>
                          <div className="h-14 w-14 rounded-xl flex items-center justify-center"
                            style={{ background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.2)" }}>
                            <PlusCircle className="w-6 h-6 text-[#FF4D2E]/60" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground/80">No content yet</p>
                            <p className="text-xs text-muted-foreground/80 mt-1">Upload a file or paste text to start studying</p>
                          </div>
                        </div>
                      )}

                      {resource.notes && (
                        <div className="rounded-2xl p-4 space-y-2"
                          style={{ background: "rgba(255,199,44,0.05)", border: "1px solid rgba(255,199,44,0.2)" }}>
                          <p className="text-[11px] font-bold uppercase tracking-widest text-[#FFC72C]/70 flex items-center gap-1.5">
                            <BookOpen className="w-3 h-3" /> Notes
                          </p>
                          <p className="text-sm text-foreground/80 leading-relaxed">{resource.notes}</p>
                        </div>
                      )}
                    </div>
                  )
                )}
              </>
            )}

            {/* ── Selection Popup ── */}
            {selPopup && (
              <div
                className="absolute z-30 rounded-2xl shadow-2xl p-3.5 w-62 space-y-3"
                style={{
                  left: Math.max(4, Math.min(selPopup.x - 124, (contentRef.current?.clientWidth ?? 600) - 252)),
                  top: Math.max(4, selPopup.y - 148),
                  background: "#1A1A1A",
                  border: "1px solid rgba(255,77,46,0.25)",
                  boxShadow: "0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,77,46,0.1)",
                }}
              >
                {/* Selected text preview */}
                <p className="text-[11px] text-muted-foreground/80 italic line-clamp-2">
                  "{selPopup.text.slice(0, 80)}{selPopup.text.length > 80 ? "…" : ""}"
                </p>

                {/* Highlight row */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80 mb-2">Highlight as</p>
                  <div className="flex gap-1.5">
                    {(Object.entries(HIGHLIGHT_COLORS) as [HighlightColor, typeof HIGHLIGHT_COLORS[HighlightColor]][]).map(([color, cfg]) => (
                      <button key={color} title={cfg.label}
                        onClick={() => saveHighlight(selPopup.text, color)}
                        className={cn("flex-1 h-7 rounded-lg border text-[11px] font-bold transition-all hover:scale-110 active:scale-95", cfg.bg, cfg.border, cfg.text)}
                      >
                        {cfg.label.slice(0, 2)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mine button */}
                <button
                  onClick={() => startMining(selPopup.text)}
                  disabled={miningLoading}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white transition-colors disabled:opacity-50"
                  style={{ background: "#FF4D2E" }}
                >
                  <Zap className="w-3.5 h-3.5" /> Mine to Vault
                </button>

                <button
                  onClick={() => { setSelPopup(null); window.getSelection()?.removeAllRanges(); }}
                  className="absolute top-2.5 right-2.5 text-muted-foreground/80 hover:text-muted-foreground transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* ── RIGHT: Intelligence Panel ── */}
          <div className="h-1/2 shrink-0 flex flex-col lg:h-auto lg:w-[320px]"
            style={{ background: "#0A0A0A", borderLeft: "1px solid rgba(255,77,46,0.1)" }}>

            {/* Tab bar */}
            <div className="grid grid-cols-6 shrink-0"
              style={{ borderBottom: "1px solid rgba(255,77,46,0.12)" }}>
              {([
                { id: "transcript", label: "Script",  icon: AlignLeft,   count: segments.length || null },
                { id: "analysis",   label: "AI",      icon: Brain,       count: null },
                { id: "ledger",     label: "Ledger",  icon: NotebookPen, count: ledgerNotes.length || null },
                { id: "extracted",  label: "Mined",   icon: Zap,         count: minedItems.length || null },
                { id: "practice",   label: "Drill",   icon: Play,        count: practicableItems.length || null },
                { id: "highlights", label: "Lights",  icon: Highlighter, count: highlights.length || null },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex flex-col items-center gap-0.5 py-3 text-[11px] font-bold transition-all relative border-b-2",
                    activeTab === tab.id
                      ? "border-[#FF4D2E] text-[#FF4D2E]"
                      : "border-transparent text-muted-foreground/80 hover:text-muted-foreground/70"
                  )}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label.toUpperCase()}
                  {tab.count !== null && tab.count > 0 && (
                    <span className="absolute top-1.5 right-1 text-[7px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-black"
                      style={{ background: "#FF4D2E", color: "white" }}>
                      {tab.count > 9 ? "9+" : tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 min-h-0 overflow-y-auto">

              {/* ── Transcript Tab ── */}
              {activeTab === "transcript" && (
                <TranscriptPanel
                  segments={segments}
                  transcriptType={transcriptType}
                  currentTime={currentTime}
                  onSeek={seekTo}
                  onMineSegment={startMining}
                  onAddNote={handleAddNote}
                  onSaveClip={handleSaveClip}
                  transcriptLoading={transcriptLoading}
                  onGenerateTranscript={generateTranscript}
                />
              )}

              {/* ── Analysis Tab ── */}
              {activeTab === "analysis" && (
                <AnalysisPanel
                  analysis={analysis}
                  analysisLoading={analysisLoading}
                  onGenerate={generateAnalysis}
                  hasContent={!!(transcript || resource.description)}
                />
              )}

              {/* ── Insight Ledger Tab ── */}
              {activeTab === "ledger" && (
                <LedgerPanel
                  notes={ledgerNotes}
                  newContent={newLedgerContent}
                  newTags={newLedgerTags}
                  tagInput={ledgerTagInput}
                  onContentChange={setNewLedgerContent}
                  onTagInputChange={setLedgerTagInput}
                  onAddTag={() => {
                    const t = ledgerTagInput.trim();
                    if (t && !newLedgerTags.includes(t)) setNewLedgerTags(ts => [...ts, t]);
                    setLedgerTagInput("");
                  }}
                  onRemoveTag={(t) => setNewLedgerTags(ts => ts.filter(x => x !== t))}
                  onTogglePresetTag={(t) => setNewLedgerTags(ts => ts.includes(t) ? ts.filter(x => x !== t) : [...ts, t])}
                  onSave={addLedgerNote}
                  onDelete={deleteLedgerNote}
                />
              )}

              {/* ── Extracted (Mined) Tab ── */}
              {activeTab === "extracted" && (
                <div className="p-4 space-y-4">
                  {miningLoading && (
                    <div className="flex flex-col items-center gap-4 py-10">
                      <div className="h-12 w-12 rounded-2xl flex items-center justify-center"
                        style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)" }}>
                        <Loader2 className="w-6 h-6 text-[#FF4D2E] animate-spin" />
                      </div>
                      <div className="text-center">
                        <p className="text-xs font-semibold text-foreground">Mining with AI…</p>
                        <p className="text-[11px] text-muted-foreground/80 italic mt-1 max-w-[220px] line-clamp-2">
                          "{miningText.slice(0, 80)}{miningText.length > 80 ? "…" : ""}"
                        </p>
                      </div>
                    </div>
                  )}

                  {miningResult && !miningLoading && (
                    <div className="rounded-xl overflow-hidden animate-in fade-in duration-300"
                      style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.2)" }}>
                      <div className="flex items-center gap-2 px-3 py-2.5"
                        style={{ borderBottom: "1px solid rgba(34,197,94,0.15)" }}>
                        <div className="h-5 w-5 rounded-full bg-green-500/20 flex items-center justify-center">
                          <Check className="w-3 h-3 text-green-400" />
                        </div>
                        <p className="text-[11px] font-black text-green-400 uppercase tracking-widest flex-1">Saved to Vault</p>
                        <button onClick={() => setMiningResult(null)}
                          className="text-muted-foreground/80 hover:text-muted-foreground transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="p-3 space-y-1.5">
                        <p className="text-xs font-bold text-foreground">{miningResult.name}</p>
                        <span className={cn("text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border", (ITEM_TYPE_COLORS[miningResult.type] ?? ITEM_TYPE_COLORS.phrase).text, (ITEM_TYPE_COLORS[miningResult.type] ?? ITEM_TYPE_COLORS.phrase).bg, (ITEM_TYPE_COLORS[miningResult.type] ?? ITEM_TYPE_COLORS.phrase).border)}>
                          {miningResult.type.replace("_", " ")}
                        </span>
                        <p className="text-[11px] text-foreground/60 italic leading-relaxed">"{miningResult.content}"</p>
                        {miningResult.explanation && (
                          <p className="text-[11px] text-muted-foreground/80 leading-relaxed">{miningResult.explanation}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {minedItems.length > 0 && !miningLoading && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">
                        Extracted ({minedItems.length})
                      </p>
                      {minedItems.map(item => (
                        <MinedItemCard key={item.id} item={item}
                          onPractice={() => { void startPractice(item); setActiveTab("practice"); }}
                        />
                      ))}
                    </div>
                  )}

                  {minedItems.length === 0 && !miningLoading && !miningResult && (
                    <div className="text-center py-12 space-y-3">
                      <div className="h-12 w-12 rounded-2xl flex items-center justify-center mx-auto"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <Zap className="w-6 h-6 text-muted-foreground/80" />
                      </div>
                      <p className="text-xs text-muted-foreground/80">No items mined yet.</p>
                      <p className="text-[11px] text-muted-foreground/80">Select any text, then click "Mine to Vault" — or use per-segment Mine buttons in Script tab</p>
                    </div>
                  )}
                </div>
              )}

              {/* ── Practice / Drill Tab ── */}
              {activeTab === "practice" && (
                <div className="p-4 space-y-4">
                  {!practicingItem ? (
                    <>
                      {/* Shadow Clips Library */}
                      {savedClips.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 flex items-center gap-1.5">
                            <Scissors className="w-3 h-3" /> Shadow Assets ({savedClips.length})
                          </p>
                          <div className="space-y-1.5">
                            {savedClips.map(clip => (
                              <div key={clip.id} className="rounded-xl p-3 flex items-start gap-2 group"
                                style={{ background: "rgba(255,199,44,0.05)", border: "1px solid rgba(255,199,44,0.15)" }}>
                                <button onClick={() => seekTo(clip.start)} title="Jump to clip"
                                  className="shrink-0 px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums mt-0.5"
                                  style={{ background: "rgba(255,199,44,0.15)", color: "#FFC72C", border: "1px solid rgba(255,199,44,0.3)" }}>
                                  {clip.timestamp}
                                </button>
                                <p className="flex-1 text-[11px] text-foreground/70 leading-relaxed line-clamp-2">{clip.text}</p>
                                <button onClick={() => setSavedClips(cs => cs.filter(c => c.id !== clip.id))}
                                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground/80 hover:text-red-400">
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                          <div className="h-px" style={{ background: "rgba(255,255,255,0.05)" }} />
                        </div>
                      )}

                      <div className="rounded-xl p-3.5"
                        style={{ background: "rgba(255,77,46,0.06)", border: "1px solid rgba(255,77,46,0.18)" }}>
                        <p className="text-[11px] font-black uppercase tracking-widest text-[#FF4D2E]/80 mb-1">Live Practice Drill</p>
                        <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
                          Run a scenario drill on any mined communication item.
                        </p>
                      </div>

                      {practicableItems.length === 0 ? (
                        <div className="text-center py-8 space-y-3">
                          <div className="h-12 w-12 rounded-2xl flex items-center justify-center mx-auto"
                            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                            <Play className="w-6 h-6 text-muted-foreground/80" />
                          </div>
                          <p className="text-xs text-muted-foreground/80">Mine items first to practice them.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {practicableItems.map(item => {
                            const style = ITEM_TYPE_COLORS[item.type] ?? ITEM_TYPE_COLORS.phrase;
                            return (
                              <div key={item.id} className="rounded-xl border p-3 flex items-center gap-3 transition-colors"
                                style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-foreground truncate">{item.name}</p>
                                  <span className={cn("text-[11px] font-black uppercase tracking-wider", style.text)}>
                                    {item.type.replace("_", " ")}
                                  </span>
                                </div>
                                <button
                                  onClick={() => void startPractice(item)}
                                  disabled={drillLoading}
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white transition-colors disabled:opacity-50 shrink-0"
                                  style={{ background: "#FF4D2E" }}
                                >
                                  <Play className="w-3 h-3" /> Drill
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Shadow Mode section */}
                      {(segments.length > 0 || embed) && (
                        <div className="pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-3">Shadow Mode</p>
                          <ShadowPanel
                            segments={segments}
                            embed={embed}
                            resource={resource}
                            seekTo={seekTo}
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-3">
                      <button
                        onClick={() => { setPracticingItem(null); setScenario(null); setDrillResult(null); setDrillResp(""); }}
                        className="flex items-center gap-1 text-[11px] text-muted-foreground/80 hover:text-muted-foreground transition-colors"
                      >
                        ← Back
                      </button>
                      <div className="rounded-xl p-3"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                        <p className="text-[11px] font-black uppercase tracking-wider text-muted-foreground/80">Practicing</p>
                        <p className="text-xs font-bold text-foreground mt-1">{practicingItem.name}</p>
                      </div>

                      {drillLoading && !scenario && (
                        <div className="flex flex-col items-center gap-3 py-10">
                          <Loader2 className="w-6 h-6 text-[#FF4D2E] animate-spin" />
                          <p className="text-xs text-muted-foreground">Generating scenario…</p>
                        </div>
                      )}

                      {scenario && !drillResult && (
                        <div className="space-y-3 animate-in fade-in duration-200">
                          <div className="rounded-xl p-3.5 space-y-2"
                            style={{ background: "rgba(255,77,46,0.06)", border: "1px solid rgba(255,77,46,0.2)" }}>
                            <p className="text-[11px] font-black uppercase tracking-widest text-[#FF4D2E]/60">Scenario</p>
                            <p className="text-xs text-foreground/85 leading-relaxed">{scenario.scenario}</p>
                          </div>
                          <p className="text-[11px] text-muted-foreground/70 italic px-1">{scenario.instruction}</p>
                          <textarea
                            value={drillResp}
                            onChange={e => setDrillResp(e.target.value)}
                            placeholder="Type your response…"
                            rows={5}
                            className="w-full rounded-xl px-3 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/80 focus:outline-none resize-none"
                            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                            onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
                            onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
                          />
                          <button
                            onClick={submitDrill}
                            disabled={drillLoading || !drillResp.trim()}
                            className="w-full py-2.5 rounded-xl text-xs font-black text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
                            style={{ background: "#FF4D2E" }}
                          >
                            {drillLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                            {drillLoading ? "Evaluating…" : "Submit Response"}
                          </button>
                        </div>
                      )}

                      {drillResult && (
                        <div className="space-y-3 animate-in fade-in duration-200">
                          <div className={cn(
                            "text-center py-6 rounded-2xl border",
                            drillResult.score >= 80 ? "bg-green-500/8 border-green-500/20"
                              : drillResult.score >= 55 ? "bg-yellow-500/8 border-yellow-500/20"
                              : "bg-red-500/8 border-red-500/20"
                          )}>
                            <div className={cn("text-5xl font-black",
                              drillResult.score >= 80 ? "text-green-400"
                                : drillResult.score >= 55 ? "text-[#FFC72C]"
                                : "text-red-400"
                            )}>{drillResult.score}</div>
                            <div className="text-[11px] text-muted-foreground/80 mt-0.5">/ 100</div>
                          </div>
                          <p className="text-xs text-foreground/80 leading-relaxed">{drillResult.feedback}</p>
                          <p className="text-[11px] text-[#FF4D2E]/70 italic">{drillResult.encouragement}</p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setDrillResult(null); setDrillResp(""); }}
                              className="flex-1 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                              style={{ border: "1px solid rgba(255,255,255,0.08)" }}
                            >
                              Retry
                            </button>
                            <button
                              onClick={() => { setPracticingItem(null); setScenario(null); setDrillResult(null); setDrillResp(""); }}
                              className="flex-1 py-2 rounded-xl text-xs font-bold transition-colors"
                              style={{ background: "rgba(255,77,46,0.12)", border: "1px solid rgba(255,77,46,0.25)", color: "#FF4D2E" }}
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Highlights Tab ── */}
              {activeTab === "highlights" && (
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-5 gap-1.5">
                    {(Object.entries(HIGHLIGHT_COLORS) as [HighlightColor, typeof HIGHLIGHT_COLORS[HighlightColor]][]).map(([color, cfg]) => (
                      <div key={color} className={cn("flex flex-col items-center gap-1 p-2 rounded-xl border text-center", cfg.bg, cfg.border)}>
                        <span className={cn("w-2.5 h-2.5 rounded-full", cfg.dot)} />
                        <span className={cn("text-[11px] font-bold leading-tight", cfg.text)}>{cfg.label}</span>
                      </div>
                    ))}
                  </div>

                  {dataLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-5 h-5 text-[#FF4D2E]/50 animate-spin" />
                    </div>
                  ) : highlights.length === 0 ? (
                    <div className="text-center py-10 space-y-3">
                      <div className="h-12 w-12 rounded-2xl flex items-center justify-center mx-auto"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <Highlighter className="w-6 h-6 text-muted-foreground/80" />
                      </div>
                      <p className="text-xs text-muted-foreground/80">No highlights yet.</p>
                      <p className="text-[11px] text-muted-foreground/80">Select text in the reader to highlight it</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">
                        Saved ({highlights.length})
                      </p>
                      {highlights.map(h => {
                        const cfg = HIGHLIGHT_COLORS[h.color];
                        return (
                          <div key={h.id} className={cn("rounded-xl border p-3 group relative", cfg.bg, cfg.border)}>
                            <div className="flex items-start justify-between gap-2">
                              <span className={cn("text-[11px] font-black uppercase tracking-widest", cfg.text)}>{cfg.label}</span>
                              <button
                                onClick={() => deleteHighlight(h.id)}
                                className="opacity-0 group-hover:opacity-100 text-muted-foreground/80 hover:text-red-400 transition-all shrink-0"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="text-[11px] text-foreground/80 italic leading-relaxed mt-1.5">"{h.text}"</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MinedItemCard ─────────────────────────────────────────────────────────────

function MinedItemCard({ item, onPractice }: { item: MinedItem; onPractice: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const style = ITEM_TYPE_COLORS[item.type] ?? ITEM_TYPE_COLORS.phrase;
  return (
    <div className="rounded-xl overflow-hidden transition-all"
      style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-start gap-2.5 p-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className={cn("text-[11px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full border", style.text, style.bg, style.border)}>
              {item.type.replace("_", " ")}
            </span>
            {item.timestampSeconds != null && (
              <span className="text-[11px] text-muted-foreground/80 flex items-center gap-0.5">
                <Clock className="w-2.5 h-2.5" />
                {Math.floor(item.timestampSeconds / 60)}:{String(Math.floor(item.timestampSeconds % 60)).padStart(2, "0")}
              </span>
            )}
          </div>
          <p className="text-[11px] font-bold text-foreground/90 leading-snug">{item.name}</p>
          <p className="text-[11px] text-muted-foreground/80 italic mt-0.5 line-clamp-1">"{item.content}"</p>
        </div>
        <span className="text-muted-foreground/80 text-[11px] mt-1 shrink-0">{expanded ? "▲" : "▼"}</span>
      </button>
      {expanded && (
        <div className="px-3 pb-3 space-y-2 pt-2"
          style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <p className="text-[11px] text-foreground/65 italic">"{item.content}"</p>
          {item.explanation && <p className="text-[11px] text-muted-foreground/80 leading-relaxed">{item.explanation}</p>}
          {item.formula && (
            <p className="text-[11px] font-mono px-2 py-1 rounded-lg"
              style={{ background: "rgba(255,77,46,0.08)", color: "#FF4D2E" }}>
              {item.formula}
            </p>
          )}
          {item.vaultItemId && (
            <button
              onClick={e => { e.stopPropagation(); onPractice(); }}
              className="flex items-center gap-1 text-[11px] font-bold transition-colors"
              style={{ color: "#FF4D2E" }}
            >
              <Play className="w-2.5 h-2.5" /> Practice this
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── TranscriptPanel ─────────────────────────────────────────────────────────

function TranscriptPanel({
  segments, transcriptType, currentTime, onSeek, onMineSegment, onAddNote, onSaveClip, transcriptLoading, onGenerateTranscript,
}: {
  segments: TranscriptSegment[];
  transcriptType: "timed" | "analysis" | null;
  currentTime: number;
  onSeek: (seconds: number) => void;
  onMineSegment: (text: string) => void;
  onAddNote: (text: string, timestamp: string) => void;
  onSaveClip: (seg: TranscriptSegment) => void;
  transcriptLoading: boolean;
  onGenerateTranscript: () => void;
}) {
  const [selectedSegs, setSelectedSegs] = useState<Set<number>>(new Set());
  const activeSegIdx = segments.findIndex(s => currentTime > 0 && currentTime >= s.start && currentTime <= s.end);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeSegIdx >= 0 && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeSegIdx]);

  function fmtT(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  function toggleSeg(i: number) {
    setSelectedSegs(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  }
  function sortedSelected() {
    return [...selectedSegs].sort((a, b) => a - b);
  }
  function mineSelected() {
    const text = sortedSelected().map(i => segments[i].text).join(" ");
    onMineSegment(text);
    setSelectedSegs(new Set());
  }
  function noteSelected() {
    const sorted = sortedSelected();
    const text = sorted.map(i => segments[i].text).join(" ");
    const firstSeg = segments[sorted[0]];
    onAddNote(text, fmtT(firstSeg.start));
    setSelectedSegs(new Set());
  }

  return (
    <div className="flex flex-col h-full">

      {/* ── Loading ── */}
      {transcriptLoading && (
        <div className="flex flex-col items-center gap-4 py-16 text-center px-6">
          <div className="relative">
            <div className="h-14 w-14 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)" }}>
              <AlignLeft className="w-6 h-6 text-[#FF4D2E]/70" />
            </div>
            <Loader2 className="absolute -top-1 -right-1 w-4 h-4 text-[#FF4D2E] animate-spin" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground/80">Generating script…</p>
            <p className="text-[11px] text-muted-foreground/80 leading-relaxed max-w-[200px]">
              This can take a minute for long recordings
            </p>
          </div>
        </div>
      )}

      {/* ── No timed segments yet ── */}
      {!transcriptLoading && segments.length === 0 && (
        <div className="flex flex-col items-center gap-5 py-16 text-center px-6">
          <div className="h-14 w-14 rounded-2xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <AlignLeft className="w-6 h-6 text-muted-foreground/80" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-bold text-foreground/60">No timed transcript yet</p>
            <p className="text-[11px] text-muted-foreground/80 leading-relaxed max-w-[230px]">
              Get the captions of a YouTube video, a transcript of an audio or video file you upload, or a study outline of a text.
            </p>
          </div>
          <button
            onClick={onGenerateTranscript}
            disabled={transcriptLoading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-opacity disabled:opacity-50"
            style={{ background: "#FF4D2E" }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Generate Transcript
          </button>
        </div>
      )}

      {/* ── Timed transcript — professional layout ── */}
      {!transcriptLoading && segments.length > 0 && (
        <div className="flex flex-col h-full">

          {/* Toolbar */}
          <div className="shrink-0 flex items-center justify-between px-4 py-2.5"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF4D2E]" style={{ boxShadow: "0 0 6px #FF4D2E" }} />
              <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">
                {segments.length} segments · {transcriptType === "timed" ? "Captions" : "Transcript"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {selectedSegs.size > 0 && (
                <>
                  <span className="text-[11px] font-bold text-[#FF4D2E]">{selectedSegs.size} selected</span>
                  <button onClick={mineSelected}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white transition-all hover:scale-105"
                    style={{ background: "#FF4D2E" }}
                    title="Merge selected segments and mine to Vault">
                    <Zap className="w-2.5 h-2.5" /> Mine
                  </button>
                  <button onClick={noteSelected}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all hover:scale-105"
                    style={{ background: "rgba(255,199,44,0.1)", border: "1px solid rgba(255,199,44,0.3)", color: "rgba(255,199,44,0.9)" }}
                    title="Merge selected segments and add to Ledger">
                    <NotebookPen className="w-2.5 h-2.5" /> Note
                  </button>
                  <button onClick={() => setSelectedSegs(new Set())}
                    className="px-2 py-1 rounded-lg text-[11px] text-muted-foreground/80 hover:text-muted-foreground transition-colors"
                    style={{ background: "rgba(255,255,255,0.04)" }}>
                    Clear
                  </button>
                </>
              )}
              <button onClick={onGenerateTranscript}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-muted-foreground/80 hover:text-muted-foreground/80 transition-colors">
                <RefreshCw className="w-2.5 h-2.5" /> Retranscribe
              </button>
            </div>
          </div>

          {/* Segment blocks */}
          <div className="flex-1 overflow-y-auto py-2">
            {segments.map((seg, i) => {
              const isActive = activeSegIdx === i;
              const isSelected = selectedSegs.has(i);
              return (
                <div
                  key={i}
                  ref={isActive ? activeRef : undefined}
                  className="group relative transition-all duration-200"
                  style={{
                    borderLeft: isActive ? "3px solid #FF4D2E" : "3px solid transparent",
                    background: isActive
                      ? "rgba(255,77,46,0.07)"
                      : isSelected
                      ? "rgba(255,77,46,0.04)"
                      : undefined,
                    padding: "12px 16px 12px 16px",
                    marginBottom: "1px",
                  }}
                >
                  {/* Timestamp row */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {/* Checkbox */}
                      <button
                        onClick={() => toggleSeg(i)}
                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Select segment"
                      >
                        {isSelected ? (
                          <div className="w-3.5 h-3.5 rounded flex items-center justify-center" style={{ background: "#FF4D2E" }}>
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        ) : (
                          <div className="w-3.5 h-3.5 rounded border border-muted-foreground/25 hover:border-[#FF4D2E]/50 transition-colors" />
                        )}
                      </button>
                      {isSelected && !isActive && (
                        <div className="w-3.5 h-3.5 rounded flex items-center justify-center" style={{ background: "#FF4D2E" }}>
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}

                      {/* Timestamp badge */}
                      <button
                        onClick={() => onSeek(seg.start)}
                        className="flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
                        title={`Jump to ${fmtT(seg.start)}`}
                      >
                        <span className="font-mono text-[12px] font-black tabular-nums"
                          style={{ color: isActive ? "#FF4D2E" : "rgba(255,77,46,0.45)" }}>
                          [{fmtT(seg.start)}]
                        </span>
                        {/* Live playback bars */}
                        {isActive && (
                          <span className="flex items-end gap-px h-3">
                            <span className="w-[2px] rounded-full bg-[#FF4D2E]" style={{ height: "60%", animation: "bounce 0.5s ease-in-out infinite" }} />
                            <span className="w-[2px] rounded-full bg-[#FF4D2E]" style={{ height: "100%", animation: "bounce 0.5s ease-in-out 0.1s infinite" }} />
                            <span className="w-[2px] rounded-full bg-[#FF4D2E]" style={{ height: "75%", animation: "bounce 0.5s ease-in-out 0.2s infinite" }} />
                            <span className="w-[2px] rounded-full bg-[#FF4D2E]" style={{ height: "45%", animation: "bounce 0.5s ease-in-out 0.15s infinite" }} />
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Transcript text — quoted, selectable */}
                  <p
                    className="select-text leading-relaxed"
                    style={{
                      fontSize: "13px",
                      color: isActive ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.62)",
                      fontWeight: isActive ? 500 : 400,
                      lineHeight: "1.75",
                      fontStyle: "normal",
                      letterSpacing: "0.01em",
                    }}
                  >
                    "{seg.text.trim()}"
                  </p>

                  {/* Hover action row */}
                  <div className="mt-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onMineSegment(seg.text)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all hover:scale-105"
                      style={{ background: "rgba(255,77,46,0.12)", border: "1px solid rgba(255,77,46,0.3)", color: "#FF4D2E" }}
                      title="Mine to Vault"
                    >
                      <Zap className="w-2.5 h-2.5" /> Mine
                    </button>
                    <button
                      onClick={() => onAddNote(seg.text, fmtT(seg.start))}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all hover:scale-105"
                      style={{ background: "rgba(255,199,44,0.08)", border: "1px solid rgba(255,199,44,0.25)", color: "rgba(255,199,44,0.9)" }}
                      title="Add to Ledger"
                    >
                      <NotebookPen className="w-2.5 h-2.5" /> Note
                    </button>
                    <button
                      onClick={() => onSaveClip(seg)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all hover:scale-105"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.55)" }}
                      title="Save as Shadow Clip"
                    >
                      <Scissors className="w-2.5 h-2.5" /> Save Clip
                    </button>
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

// ─── AnalysisPanel ────────────────────────────────────────────────────────────

function AnalysisPanel({
  analysis, analysisLoading, onGenerate, hasContent,
}: {
  analysis: AnalysisData | null;
  analysisLoading: boolean;
  onGenerate: () => void;
  hasContent: boolean;
}) {
  if (analysisLoading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="h-14 w-14 rounded-2xl flex items-center justify-center"
          style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)" }}>
          <Brain className="w-7 h-7 text-[#FF4D2E] animate-pulse" />
        </div>
        <div className="text-center">
          <p className="text-xs font-bold text-foreground">Analyzing communication…</p>
          <p className="text-[11px] text-muted-foreground/80 mt-1">GPT-4.1 is studying the content</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 px-6 text-center">
        <div className="h-14 w-14 rounded-2xl flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <Brain className="w-7 h-7 text-muted-foreground/80" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-foreground/60">No analysis yet</p>
          <p className="text-[11px] text-muted-foreground/80 leading-relaxed">
            AI deep-reads the transcript or description to extract patterns, persuasion techniques, tone, and power phrases.
          </p>
        </div>
        <button
          onClick={onGenerate}
          disabled={!hasContent}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-40 transition-colors"
          style={{ background: "#FF4D2E" }}
        >
          <Brain className="w-3.5 h-3.5" /> Analyze Content
        </button>
        {!hasContent && <p className="text-[11px] text-muted-foreground/80">Generate a transcript first</p>}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Score + regen */}
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-2xl flex items-center justify-center shrink-0"
          style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)" }}>
          <span className="text-xl font-black text-[#FF4D2E]">{analysis.communicationScore ?? "—"}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1">Communication Score</p>
          <p className="text-[11px] text-foreground/75 leading-relaxed line-clamp-3">{analysis.summary}</p>
        </div>
        <button onClick={onGenerate} className="shrink-0 p-2 rounded-lg transition-colors hover:bg-white/5" title="Re-analyze"
          style={{ border: "1px solid rgba(255,255,255,0.07)" }}>
          <RefreshCw className="w-3 h-3 text-muted-foreground/80" />
        </button>
      </div>

      {/* Patterns */}
      {(analysis.patterns?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">Communication Patterns</p>
          {analysis.patterns!.map((p, i) => (
            <div key={i} className="rounded-xl p-3 space-y-1"
              style={{ background: "rgba(255,77,46,0.06)", border: "1px solid rgba(255,77,46,0.15)" }}>
              <p className="text-xs font-bold text-[#FF4D2E]">{p.name}</p>
              <p className="text-[11px] text-foreground/65 leading-relaxed">{p.description}</p>
              {p.formula && (
                <p className="text-[11px] font-mono px-2 py-0.5 rounded-lg mt-1"
                  style={{ background: "rgba(255,77,46,0.1)", color: "#FF4D2E" }}>{p.formula}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Persuasion */}
      {(analysis.persuasion?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">Persuasion Techniques</p>
          {analysis.persuasion!.map((p, i) => (
            <div key={i} className="rounded-xl p-3 space-y-1"
              style={{ background: "rgba(255,199,44,0.06)", border: "1px solid rgba(255,199,44,0.15)" }}>
              <p className="text-xs font-bold text-[#FFC72C]">{p.technique}</p>
              <p className="text-[11px] text-foreground/65 italic">"{p.example}"</p>
              <p className="text-[11px] text-muted-foreground/80">{p.effect}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tone */}
      {analysis.toneAnalysis && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">Tone & Register</p>
          <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="text-[11px] text-foreground/70 leading-relaxed">{analysis.toneAnalysis}</p>
          </div>
        </div>
      )}

      {/* Power phrases */}
      {(analysis.powerPhrases?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">Power Phrases</p>
          <div className="space-y-1.5">
            {analysis.powerPhrases!.map((phrase, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg px-3 py-2"
                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <ChevronRight className="w-3 h-3 text-[#FF4D2E]/60 shrink-0 mt-0.5" />
                <p className="text-[11px] text-foreground/70 italic">"{phrase}"</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Structure */}
      {analysis.structuralBreakdown && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">Structure</p>
          <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="text-[11px] text-foreground/70 leading-relaxed">{analysis.structuralBreakdown}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── LedgerPanel ──────────────────────────────────────────────────────────────

const PRESET_TAGS = [
  "Leadership","Persuasion","Confidence","Storytelling",
  "Negotiation","Conflict","Presence","Mindset","Empathy","Clarity",
  "Opening","Framework","Evidence","Reframe","Transition","Close",
];

function tagColor(tag: string): string {
  const palette = ["#FF4D2E","#FFC72C","#4ade80","#60a5fa","#c084fc","#f472b6","#34d399","#fb923c","#a78bfa","#38bdf8"];
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

function LedgerPanel({
  notes, newContent, newTags, tagInput,
  onContentChange, onTagInputChange, onAddTag, onRemoveTag, onTogglePresetTag, onSave, onDelete,
}: {
  notes: LedgerNote[];
  newContent: string;
  newTags: string[];
  tagInput: string;
  onContentChange: (v: string) => void;
  onTagInputChange: (v: string) => void;
  onAddTag: () => void;
  onRemoveTag: (t: string) => void;
  onTogglePresetTag: (t: string) => void;
  onSave: () => void;
  onDelete: (id: number) => void;
}) {
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Auto-open form when content is pre-filled from transcript
  useEffect(() => { if (newContent) setIsAdding(true); }, [newContent]);

  const allNoteTags = useMemo(() => {
    const s = new Set<string>();
    notes.forEach(n => n.tags.forEach(t => s.add(t)));
    return [...s].sort();
  }, [notes]);

  const filteredNotes = filterTag ? notes.filter(n => n.tags.includes(filterTag)) : notes;

  function handleSave() {
    onSave();
    setIsAdding(false);
  }

  function handleCancel() {
    onContentChange("");
    setIsAdding(false);
  }

  return (
    <div className="flex flex-col h-full">

      {/* ── Top bar: title + Add button ── */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#FFC72C]" style={{ boxShadow: "0 0 5px #FFC72C" }} />
          <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80">
            Insight Ledger
          </span>
          {notes.length > 0 && (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full"
              style={{ background: "rgba(255,199,44,0.1)", color: "rgba(255,199,44,0.7)" }}>
              {notes.length}
            </span>
          )}
        </div>
        <button
          onClick={() => { if (isAdding) handleCancel(); else setIsAdding(true); }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all hover:scale-105"
          style={isAdding
            ? { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.45)" }
            : { background: "rgba(255,199,44,0.1)", border: "1px solid rgba(255,199,44,0.3)", color: "rgba(255,199,44,0.9)" }
          }>
          {isAdding ? <><X className="w-2.5 h-2.5" /> Cancel</> : <><NotebookPen className="w-2.5 h-2.5" /> Add Insight</>}
        </button>
      </div>

      {/* ── Add form (shown when isAdding) ── */}
      {isAdding && (
        <div className="shrink-0 px-4 pt-3 pb-4 space-y-2.5"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,199,44,0.02)" }}>

          {/* Preset tag chips */}
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1.5">Tag this insight</p>
            <div className="flex flex-wrap gap-1">
              {PRESET_TAGS.map(t => {
                const active = newTags.includes(t);
                const c = tagColor(t);
                return (
                  <button key={t} onClick={() => onTogglePresetTag(t)}
                    className="px-2 py-0.5 rounded-full text-[11px] font-bold transition-all"
                    style={active
                      ? { background: `${c}25`, border: `1px solid ${c}70`, color: c }
                      : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.38)" }
                    }>
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active custom tags */}
          {newTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {newTags.map(t => {
                const c = tagColor(t);
                return (
                  <span key={t} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ background: `${c}20`, border: `1px solid ${c}55`, color: c }}>
                    {t}
                    <button onClick={() => onRemoveTag(t)} className="hover:opacity-60 transition-opacity ml-0.5">
                      <X className="w-2 h-2" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Textarea */}
          <textarea
            value={newContent}
            onChange={e => onContentChange(e.target.value)}
            placeholder="Write your insight, quote, or takeaway…"
            rows={3}
            autoFocus
            className="w-full rounded-xl px-3 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/80 focus:outline-none resize-none"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,199,44,0.4)"; }}
            onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
            onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleSave(); } }}
          />

          {/* Custom tag input */}
          <div className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <Tag className="w-3 h-3 text-muted-foreground/80 shrink-0" />
            <input
              value={tagInput}
              onChange={e => onTagInputChange(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); onAddTag(); } }}
              placeholder="Add custom tag, press Enter…"
              className="flex-1 text-[11px] bg-transparent placeholder:text-muted-foreground/80 focus:outline-none min-w-0"
            />
            {tagInput.trim() && (
              <button onClick={onAddTag}
                className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)" }}>
                Add
              </button>
            )}
          </div>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={!newContent.trim()}
            className="w-full py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-35 flex items-center justify-center gap-1.5 hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #FFC72C, #FF9500)" }}
          >
            <NotebookPen className="w-3 h-3" /> Save to Ledger
            <span className="text-[11px] opacity-55 ml-1">⌘↵</span>
          </button>
        </div>
      )}

      {/* ── Tag shelf (always visible) ── */}
      <div className="shrink-0 px-4 py-2.5 overflow-x-auto"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="flex items-center gap-1.5 min-w-max">
          <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 shrink-0 mr-1">Shelf</span>
          {/* All */}
          <button
            onClick={() => setFilterTag(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all"
            style={filterTag === null
              ? { background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.9)" }
              : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.38)" }
            }>
            All
            <span className="px-1.5 py-0.5 rounded-full text-[11px]"
              style={{ background: filterTag === null ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)" }}>
              {notes.length}
            </span>
          </button>
          {/* One button per unique tag */}
          {allNoteTags.map(tag => {
            const c = tagColor(tag);
            const count = notes.filter(n => n.tags.includes(tag)).length;
            const active = filterTag === tag;
            return (
              <button key={tag}
                onClick={() => setFilterTag(active ? null : tag)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap"
                style={active
                  ? { background: `${c}20`, border: `1px solid ${c}60`, color: c }
                  : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.4)" }
                }>
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c }} />
                {tag}
                <span className="px-1.5 py-0.5 rounded-full text-[11px]"
                  style={{ background: active ? `${c}30` : "rgba(255,255,255,0.06)", color: active ? c : "rgba(255,255,255,0.35)" }}>
                  {count}
                </span>
              </button>
            );
          })}
          {notes.length === 0 && (
            <span className="text-[11px] text-muted-foreground/80 italic">Tags appear here once you save notes</span>
          )}
        </div>
      </div>

      {/* ── Notes list ── */}
      <div className="flex-1 overflow-y-auto py-3 px-4 space-y-3">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <NotebookPen className="w-8 h-8 text-muted-foreground/15" />
            <p className="text-xs text-muted-foreground/80">No insights yet</p>
            <p className="text-[11px] text-muted-foreground/80">Click "Add Insight" or use the Note button<br />on any transcript segment.</p>
          </div>
        ) : filterTag ? (
          /* ── Filtered single-tag view ── */
          <>
            {filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <p className="text-xs text-muted-foreground/80">No notes tagged <span className="font-bold" style={{ color: tagColor(filterTag) }}>"{filterTag}"</span></p>
                <button onClick={() => setFilterTag(null)}
                  className="text-[11px] text-muted-foreground/80 hover:text-muted-foreground/80 underline underline-offset-2 transition-colors">
                  Show all
                </button>
              </div>
            ) : (
              <LedgerNoteGroup
                tag={filterTag}
                notes={filteredNotes}
                activeFilter={filterTag}
                onFilterTag={setFilterTag}
                onDelete={onDelete}
                expanded
              />
            )}
          </>
        ) : (
          /* ── All view: grouped collection boxes ── */
          <LedgerGroupedView
            notes={notes}
            onFilterTag={setFilterTag}
            onDelete={onDelete}
          />
        )}
      </div>
    </div>
  );
}

// ── NoteCard ─────────────────────────────────────────────────────────────────
function NoteCard({ note, activeFilter, onFilterTag, onDelete }: {
  note: LedgerNote;
  activeFilter: string | null;
  onFilterTag: (t: string | null) => void;
  onDelete: (id: number) => void;
}) {
  const primaryTag = note.tags[0] ?? null;
  const accent = primaryTag ? tagColor(primaryTag) : "rgba(255,255,255,0.1)";
  return (
    <div className="rounded-xl p-3 space-y-2 group"
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderLeft: `3px solid ${accent}`,
      }}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] text-foreground/85 leading-relaxed flex-1 select-text">{note.content}</p>
        <button
          onClick={() => onDelete(note.id)}
          className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground/80 hover:text-red-400 transition-all mt-0.5">
          <X className="w-3 h-3" />
        </button>
      </div>
      {note.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {note.tags.map(t => {
            const c = tagColor(t);
            return (
              <button key={t}
                onClick={() => onFilterTag(activeFilter === t ? null : t)}
                className="px-2 py-0.5 rounded-full text-[11px] font-bold transition-all hover:scale-105"
                style={{ background: `${c}15`, border: `1px solid ${c}45`, color: c }}
                title={`Filter by "${t}"`}>
                {t}
              </button>
            );
          })}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground/80 font-mono">
        {new Date(note.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
      </p>
    </div>
  );
}

// ── LedgerNoteGroup: one collection box per tag ────────────────────────────
function LedgerNoteGroup({ tag, notes, activeFilter, onFilterTag, onDelete, expanded: initExpanded = true }: {
  tag: string | null;
  notes: LedgerNote[];
  activeFilter: string | null;
  onFilterTag: (t: string | null) => void;
  onDelete: (id: number) => void;
  expanded?: boolean;
}) {
  const [open, setOpen] = useState(initExpanded);
  const c = tag ? tagColor(tag) : "rgba(255,255,255,0.2)";
  const label = tag ?? "Untagged";
  return (
    <div className="rounded-xl overflow-hidden"
      style={{ border: `1px solid ${tag ? `${c}35` : "rgba(255,255,255,0.07)"}` }}>
      {/* Group header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 transition-colors hover:brightness-110"
        style={{ background: tag ? `${c}12` : "rgba(255,255,255,0.03)" }}>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: c, boxShadow: tag ? `0 0 6px ${c}` : "none" }} />
          <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: tag ? c : "rgba(255,255,255,0.35)" }}>
            {label}
          </span>
          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: tag ? `${c}20` : "rgba(255,255,255,0.06)", color: tag ? c : "rgba(255,255,255,0.35)" }}>
            {notes.length}
          </span>
        </div>
        <ChevronDown className="w-3 h-3 transition-transform shrink-0"
          style={{ color: "rgba(255,255,255,0.25)", transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>
      {/* Notes inside the box */}
      {open && (
        <div className="p-2 space-y-2" style={{ background: "rgba(0,0,0,0.15)" }}>
          {notes.map(note => (
            <NoteCard key={note.id} note={note} activeFilter={activeFilter} onFilterTag={onFilterTag} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── LedgerGroupedView: all notes sorted into collection boxes ─────────────
function LedgerGroupedView({ notes, onFilterTag, onDelete }: {
  notes: LedgerNote[];
  onFilterTag: (t: string | null) => void;
  onDelete: (id: number) => void;
}) {
  // Build groups: each note belongs to its FIRST tag group (or "untagged")
  const groups = useMemo(() => {
    const map = new Map<string | null, LedgerNote[]>();
    for (const note of notes) {
      const key = note.tags.length > 0 ? note.tags[0] : null;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(note);
    }
    // Sort: tagged groups alphabetically first, untagged last
    const entries = [...map.entries()].sort(([a], [b]) => {
      if (a === null) return 1;
      if (b === null) return -1;
      return a.localeCompare(b);
    });
    return entries;
  }, [notes]);

  return (
    <div className="space-y-2.5">
      {groups.map(([tag, groupNotes]) => (
        <LedgerNoteGroup
          key={tag ?? "__untagged__"}
          tag={tag}
          notes={groupNotes}
          activeFilter={null}
          onFilterTag={onFilterTag}
          onDelete={onDelete}
          expanded
        />
      ))}
    </div>
  );
}

// ─── ShadowPanel ─────────────────────────────────────────────────────────────

function ShadowPanel({
  segments, embed, resource, seekTo,
}: {
  segments: TranscriptSegment[];
  embed: EmbedInfo | null;
  resource: Resource;
  seekTo: (s: number) => void;
}) {
  const webcamRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number | null>(null);
  const [camError, setCamError] = useState(false);

  const selectedSeg = selectedSegIdx !== null ? segments[selectedSegIdx] : null;

  function fmtT(s: number) {
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  }

  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  async function startCamera() {
    setCamError(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(s);
      if (webcamRef.current) { webcamRef.current.srcObject = s; }
    } catch { setCamError(true); }
  }

  function stopCamera() {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    if (webcamRef.current) webcamRef.current.srcObject = null;
  }

  function startRecording() {
    if (!stream) return;
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    const mr = new MediaRecorder(stream, { mimeType: mime });
    mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(URL.createObjectURL(blob));
    };
    mediaRecorderRef.current = mr;
    mr.start();
    setRecording(true);
    if (selectedSeg) seekTo(selectedSeg.start);
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  function downloadRecording() {
    if (!recordedUrl) return;
    const a = document.createElement("a");
    a.href = recordedUrl;
    a.download = `shadow-${selectedSeg ? fmtT(selectedSeg.start).replace(":", "-") : "clip"}.webm`;
    a.click();
  }

  void embed; void resource;

  return (
    <div className="p-4 space-y-4 overflow-y-auto flex-1">
      {/* Segment selector */}
      <div>
        <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2">Pick Segment to Shadow</p>
        {segments.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <Radio className="w-6 h-6 text-muted-foreground/15" />
            <p className="text-xs text-muted-foreground/80 leading-relaxed">Generate a transcript in the<br />Script tab first.</p>
          </div>
        ) : (
          <select
            value={selectedSegIdx ?? ""}
            onChange={e => {
              const idx = e.target.value === "" ? null : parseInt(e.target.value, 10);
              setSelectedSegIdx(idx);
              if (idx !== null) seekTo(segments[idx].start);
            }}
            className="w-full text-xs rounded-xl px-3 py-2.5 outline-none"
            style={{ background: "#111", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
          >
            <option value="">— select a segment —</option>
            {segments.map((seg, i) => (
              <option key={i} value={i}>
                {fmtT(seg.start)} · {seg.text.slice(0, 55)}{seg.text.length > 55 ? "…" : ""}
              </option>
            ))}
          </select>
        )}
        {selectedSeg && (
          <div className="mt-2 rounded-xl p-3"
            style={{ background: "rgba(255,199,44,0.05)", border: "1px solid rgba(255,199,44,0.15)" }}>
            <p className="text-[11px] font-bold text-[#FFC72C] mb-1">{fmtT(selectedSeg.start)} → {fmtT(selectedSeg.end)}</p>
            <p className="text-xs text-foreground/80 leading-relaxed italic">"{selectedSeg.text}"</p>
            <button
              onClick={() => seekTo(selectedSeg.start)}
              className="mt-1.5 flex items-center gap-1 text-[11px] font-bold hover:opacity-80 transition-opacity"
              style={{ color: "#FF4D2E" }}
            >
              <Play className="w-3 h-3" /> Play in Video
            </button>
          </div>
        )}
      </div>

      {/* Webcam */}
      <div>
        <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2">Your Camera</p>
        <div className="relative rounded-xl overflow-hidden bg-black"
          style={{ aspectRatio: "16/9", border: "1px solid rgba(255,255,255,0.08)" }}>
          <video ref={webcamRef} autoPlay muted playsInline
            className="w-full h-full object-cover"
            style={{ transform: "scaleX(-1)" }}
          />
          {!stream && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              {camError ? (
                <p className="text-xs text-red-400 text-center px-4">Camera access denied.<br />Check browser permissions.</p>
              ) : (
                <>
                  <Camera className="w-8 h-8 text-muted-foreground/80" />
                  <button onClick={startCamera}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white"
                    style={{ background: "#FF4D2E" }}
                  >
                    <Camera className="w-3.5 h-3.5" /> Enable Camera
                  </button>
                </>
              )}
            </div>
          )}
          {recording && (
            <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full"
              style={{ background: "rgba(220,38,38,0.85)" }}>
              <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span className="text-[11px] font-bold text-white">REC</span>
            </div>
          )}
          {stream && !recording && (
            <button onClick={stopCamera}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-colors"
              style={{ background: "rgba(0,0,0,0.6)" }}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {stream && (
          <div className="mt-2">
            {!recording ? (
              <button onClick={startRecording}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-white"
                style={{ background: "#FF4D2E" }}
              >
                <Mic2 className="w-3.5 h-3.5" />
                {selectedSeg ? `Shadow ${fmtT(selectedSeg.start)}` : "Start Shadow Recording"}
              </button>
            ) : (
              <button onClick={stopRecording}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-white animate-pulse"
                style={{ background: "#dc2626" }}
              >
                <StopCircle className="w-3.5 h-3.5" /> Stop Recording
              </button>
            )}
          </div>
        )}
      </div>

      {/* Recorded playback */}
      {recordedUrl && (
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2">Your Shadow Take</p>
          <video src={recordedUrl} controls
            className="w-full rounded-xl"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
          />
          <div className="flex gap-2 mt-2">
            <button onClick={() => { if (recordedUrl) URL.revokeObjectURL(recordedUrl); setRecordedUrl(null); startRecording(); }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-muted-foreground/70 hover:text-foreground transition-colors"
              style={{ border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
            <button onClick={downloadRecording}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold"
              style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.25)", color: "#FF4D2E" }}
            >
              <Download className="w-3 h-3" /> Save Clip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
