import { apiFetch } from "@/lib/api";
import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import {
  ArrowLeft, Sparkles, BookOpen, Video, FileText,
  Copy, Check, ChevronRight, Play, Upload, ExternalLink, Zap, Target,
  Plus, Trash2, Film, Music, File, X, Save, Headphones, Info, Link2,
  FolderOpen, Scissors, Square, RotateCcw, Download, Clock, History,
  Mic, MicOff, Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadFile, type UploadedFile } from "@/lib/upload";

type ToneProfile = { primary: string; secondary: string; arc: string[]; formality: string; energy: string };
type Pattern = {
  id: number; type: string; name: string; content: string; formula: string;
  explanation: string; examples: string[]; practicePrompt: string; tags: string[];
};
type ContentItem = {
  id: number; title: string; sourceType: string; url: string | null;
  description: string; isSystem: boolean; isExtracted: boolean; addedBy: string | null;
};
type Profile = {
  id: number; name: string; slug: string; category: string; styleSummary: string;
  strengths: string[]; signatureTraits: string[]; overviewText: string;
  toneProfile: ToneProfile; patternCount: number; contentCount: number;
  isCustom: boolean;
  patterns: Pattern[]; content: ContentItem[];
};

const TABS = ["Overview", "Assets", "Resources", "Shadow", "Practice"] as const;
type Tab = typeof TABS[number];

type SavedClip = { id: string; videoTitle: string; start: string; end: string; savedAt: string; };
type ShadowRecord = { id: string; videoTitle: string; clipStart: string; clipEnd: string; duration: number; recordedAt: string; };
type ConvMsg = { role: "user" | "model"; text: string; id: string };
type SavedSession = {
  id: string;
  scenarioId: string;
  scenarioLabel: string;
  scenarioEmoji: string;
  messages: ConvMsg[];
  savedAt: string;
};
type AssetCategory = {
  id: string; label: string; emoji: string; vaultType: string;
  patternType: string | null; desc: string; placeholder: string;
};
type UserAssetItem = {
  id: string; content: string; context: string; savedToVault: boolean; savedAt: string;
};
type ExtractState = {
  categoryId: string;
  phase: "pick" | "loading" | "results";
  suggestions: Array<{ content: string; context: string; accepted: boolean }>;
};

const PRACTICE_SCENARIOS = [
  { id: "interview",   label: "Job Interview",        emoji: "💼", desc: "You are interviewing me for a senior role. Challenge my answers and press for specifics." },
  { id: "negotiation", label: "Negotiation",          emoji: "🤝", desc: "We are negotiating a business deal. Push back on my terms and defend your position firmly." },
  { id: "pitch",       label: "Investor Pitch",       emoji: "🚀", desc: "I am pitching my startup idea to you. Be a tough skeptical investor and probe hard." },
  { id: "feedback",    label: "Difficult Feedback",   emoji: "🎯", desc: "You are my manager and need to give me honest, tough but fair constructive feedback on my recent work." },
  { id: "networking",  label: "Networking",           emoji: "🌐", desc: "We just met at a conference. Start a meaningful, engaging conversation with me." },
  { id: "conflict",    label: "Conflict Resolution",  emoji: "⚡", desc: "We strongly disagree on a key decision. Work through it with me using your communication style." },
  { id: "mentorship",  label: "Mentorship Session",   emoji: "🧭", desc: "I am a young professional seeking your guidance on my career path and next bold move." },
  { id: "persuasion",  label: "Persuasion Challenge", emoji: "🎤", desc: "Try to convince me of something bold and unconventional. I will push back with hard questions." },
] as const;

const ASSET_CATEGORIES: AssetCategory[] = [
  { id: "vocabulary",  label: "Vocabulary",               emoji: "📖", vaultType: "vocabulary", patternType: "vocabulary", desc: "High-impact power words",                         placeholder: "e.g., Galvanize — To inspire people into action (Tone: Inspirational)" },
  { id: "phrases",     label: "Signature Phrases",        emoji: "💬", vaultType: "phrase",     patternType: "phrase",     desc: "Phrases this communicator repeatedly uses",        placeholder: '"Let me be clear…" or "The reality is…"' },
  { id: "quotes",      label: "Quotes",                   emoji: "🗣️", vaultType: "phrase",     patternType: null,         desc: "Notable quotes with context and purpose",           placeholder: '"The time is always right to do what is right." — Nobel Peace Prize, 1964' },
  { id: "openings",    label: "Openings",                 emoji: "🚪", vaultType: "template",   patternType: null,         desc: "How they begin speeches and conversations",        placeholder: "e.g., Story Opening — Begins with a personal failure that taught a key lesson" },
  { id: "closings",    label: "Closings",                 emoji: "🎯", vaultType: "template",   patternType: null,         desc: "How they end and land their message",              placeholder: "e.g., Vision Casting — Paints a picture of the world after the action is taken" },
  { id: "connectors",  label: "Connectors",               emoji: "🔗", vaultType: "connector",  patternType: "connector",  desc: "Transition and linking words they favour",         placeholder: 'e.g., "However · At the same time · What is interesting is…"' },
  { id: "structures",  label: "Sentence Structures",      emoji: "🏗️", vaultType: "structure",  patternType: "structure",  desc: "Sentence frameworks with placeholder slots",       placeholder: 'e.g., "I understand [CONCERN], but if we step back, [OPPORTUNITY]"' },
  { id: "patterns",    label: "Communication Patterns",   emoji: "🧩", vaultType: "pattern",    patternType: "pattern",    desc: "Named multi-step communication techniques",        placeholder: "e.g., Objection + Validation + Reframe + Solution" },
  { id: "tone_shifts", label: "Tone Shifts",              emoji: "🎭", vaultType: "tone_shift", patternType: "tone_shift", desc: "How emotional register shifts in their delivery",  placeholder: "e.g., Calm → Assertive when addressing a direct challenge" },
  { id: "frameworks",  label: "Storytelling Frameworks",  emoji: "📚", vaultType: "template",   patternType: "template",   desc: "Narrative structure blueprints they use",          placeholder: "e.g., Problem → Struggle → Turning Point → Victory → Lesson" },
  { id: "analogies",   label: "Analogies",                emoji: "🌊", vaultType: "phrase",     patternType: null,         desc: "Memorable comparisons that make ideas stick",      placeholder: '"Leadership is like steering a ship in a storm"' },
  { id: "reframing",   label: "Reframing Techniques",     emoji: "🔄", vaultType: "pattern",    patternType: null,         desc: "How they flip perspective and shift narratives",   placeholder: "e.g., Failure → Feedback · Delay → Preparation · Problem → Opportunity" },
  { id: "questions",   label: "Powerful Questions",       emoji: "❓", vaultType: "phrase",     patternType: null,         desc: "Questions they use to shift thinking",             placeholder: '"What if we looked at this differently?" or "What\'s the real problem here?"' },
  { id: "objections",  label: "Objection Handling",       emoji: "🛡️", vaultType: "phrase",     patternType: null,         desc: "How they respond to pushback and resistance",     placeholder: '"That\'s a fair concern. Here\'s how I think about it…"' },
  { id: "emotional",   label: "Emotional Triggers",       emoji: "💡", vaultType: "tone_shift", patternType: null,         desc: "How they create emotional movement in listeners",  placeholder: "e.g., Hope — Introduced when casting the long-term vision" },
  { id: "moves",       label: "Signature Moves",          emoji: "⚡", vaultType: "pattern",    patternType: null,         desc: "Their unique, repeatable communication signatures",placeholder: "e.g., Pause + Reflection + Vision — Used after landing a key point" },
  { id: "blueprints",  label: "Communication Blueprints", emoji: "🗺️", vaultType: "template",   patternType: null,         desc: "Full communication sequences from open to close",  placeholder: "e.g., Opening Story → Empathy → Problem → Vision → Call to Action → Closing" },
];

const TYPE_COLORS: Record<string, string> = {
  pattern: "bg-primary/10 text-primary border-primary/20",
  phrase: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  structure: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  connector: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  tone_shift: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  vocabulary: "bg-green-500/10 text-green-400 border-green-500/20",
  template: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
};

const PATTERN_TYPES = ["pattern", "phrase", "structure", "connector", "tone_shift", "vocabulary", "template"];

function getYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/);
  return match?.[1] ?? null;
}

function isVideoContent(item: ContentItem): boolean {
  return ["video", "speech", "interview", "clip"].includes(item.sourceType) && !!item.url && !!getYouTubeId(item.url);
}

function isAudioContent(item: ContentItem): boolean {
  return item.sourceType === "audio";
}

function getInAppMediaType(item: ContentItem): "youtube" | "video" | "audio" | "pdf" | "none" {
  if (item.url && getYouTubeId(item.url)) return "youtube";
  if (item.url) {
    const lower = item.url.toLowerCase().split("?")[0];
    if (/\.(mp4|mov|webm|m4v|avi)$/.test(lower)) return "video";
    if (/\.(mp3|wav|ogg|m4a|aac|opus|flac)$/.test(lower)) return "audio";
    if (/\.pdf$/.test(lower)) return "pdf";
  }
  if (["video", "clip", "interview"].includes(item.sourceType)) return "video";
  if (["audio", "speech"].includes(item.sourceType)) return "audio";
  if (item.sourceType === "document") return "pdf";
  return "none";
}

function ResourceIcon({ type, className }: { type: string; className?: string }) {
  if (["video", "clip", "interview"].includes(type)) return <Film className={className} />;
  if (type === "audio") return <Music className={className} />;
  if (type === "document") return <File className={className} />;
  if (type === "speech") return <Play className={className} />;
  return <FileText className={className} />;
}

function PatternCard({
  pattern, onDelete, canDelete,
}: {
  pattern: Pattern;
  onDelete?: () => void;
  canDelete?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const color = TYPE_COLORS[pattern.type] ?? TYPE_COLORS.pattern;

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/20 transition-colors">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("text-[11px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide", color)}>
              {pattern.type.replace("_", " ")}
            </span>
            <h3 className="font-semibold text-foreground text-sm">{pattern.name}</h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {canDelete && onDelete && (
              <button
                onClick={onDelete}
                className="text-muted-foreground hover:text-rose-400 transition-colors p-1 rounded"
                title="Delete pattern"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={() => setExpanded(e => !e)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
              <ChevronRight className={cn("w-4 h-4 transition-transform", expanded && "rotate-90")} />
            </button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">{pattern.content}</p>
        {pattern.formula && (
          <div className="mt-3 bg-muted/50 rounded-lg px-3 py-2 font-mono text-xs text-foreground/80 border border-border leading-relaxed">
            {pattern.formula}
          </div>
        )}
      </div>

      {expanded && (
        <div className="border-t border-border divide-y divide-border">
          {pattern.explanation && (
            <div className="p-5 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Why it works</p>
              <p className="text-sm text-foreground/80 leading-relaxed">{pattern.explanation}</p>
            </div>
          )}
          {pattern.examples.length > 0 && (
            <div className="p-5 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Examples</p>
              {pattern.examples.map((ex, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <span className="text-primary text-xs mt-0.5 shrink-0">→</span>
                  <p className="text-sm text-foreground/80 italic leading-relaxed">"{ex}"</p>
                </div>
              ))}
            </div>
          )}
          {pattern.practicePrompt && (
            <div className="p-5">
              <div className="flex items-start gap-3 bg-primary/5 border border-primary/20 rounded-lg p-4">
                <Target className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-primary mb-1">Practice Challenge</p>
                  <p className="text-sm text-foreground/80 leading-relaxed">{pattern.practicePrompt}</p>
                </div>
                <button onClick={() => copy(pattern.practicePrompt)} className="shrink-0 text-muted-foreground hover:text-primary transition-colors ml-auto">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const BLANK_PATTERN = { type: "pattern", name: "", content: "", formula: "", explanation: "", practicePrompt: "", saveToVault: true };

export default function ProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [patternTypeFilter, setPatternTypeFilter] = useState("all");

  // Compare state
  const [compareText, setCompareText] = useState("");
  const [comparing, setComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<null | {
    similarityScore: number; strengths: string[]; gaps: string[];
    topMatchingTrait: string; topImprovementArea: string; advice: string;
  }>(null);

  // Import resource state
  const [showImport, setShowImport] = useState(false);
  const [importForm, setImportForm] = useState({ title: "", sourceType: "video", url: "", description: "" });
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState<"url" | "file">("url");
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  async function chooseFile(file: File) {
    setIsUploading(true);
    setProgress(0);
    try {
      const uploaded = await uploadFile(file, { onProgress: setProgress });
      setUploadedFile(uploaded);
      setImportForm(f => ({ ...f, title: f.title || uploaded.name.replace(/\.[^/.]+$/, "") }));
    } catch {
      // uploadFile has already said what went wrong.
    } finally {
      setIsUploading(false);
    }
  }

  // Add pattern state
  const [showAddPattern, setShowAddPattern] = useState(false);
  const [addPatternForm, setAddPatternForm] = useState(BLANK_PATTERN);
  const [addingPattern, setAddingPattern] = useState(false);

  // Shadow state
  const [selectedShadowId, setSelectedShadowId] = useState<number | null>(null);
  const [clipMode, setClipMode] = useState<"full" | "clip">("full");
  const [clipStart, setClipStart] = useState("");
  const [clipEnd, setClipEnd] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const cameraPreviewRef = useRef<HTMLVideoElement>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [savedClips, setSavedClips] = useState<SavedClip[]>([]);
  const [shadowHistory, setShadowHistory] = useState<ShadowRecord[]>([]);

  // Voice Partner state
  const [practicePhase, setPracticePhase] = useState<"pick" | "active">("pick");
  const [practiceScenario, setPracticeScenario] = useState<typeof PRACTICE_SCENARIOS[number] | null>(null);
  const [practiceHistory, setPracticeHistory] = useState<ConvMsg[]>([]);
  const [practiceListening, setPracticeListening] = useState(false);
  const [practiceSpeaking, setPracticeSpeaking] = useState(false);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceTranscript, setPracticeTranscript] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const speechRecRef = useRef<any>(null);
  const finalTranscriptRef = useRef("");
  const convEndRef = useRef<HTMLDivElement>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const currentSessionIdRef = useRef("");
  const [practiceSessions, setPracticeSessions] = useState<SavedSession[]>([]);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState("");

  // Assets tab state
  const [assetCategoryId, setAssetCategoryId] = useState("vocabulary");
  const [userAssets, setUserAssets] = useState<Record<string, UserAssetItem[]>>({});
  const [newAssetContent, setNewAssetContent] = useState("");
  const [newAssetContext, setNewAssetContext] = useState("");
  const [savingToVault, setSavingToVault] = useState<string | null>(null);
  const [expandedResourceId, setExpandedResourceId] = useState<number | null>(null);
  const [extractState, setExtractState] = useState<ExtractState | null>(null);

  async function loadProfile() {
    setLoading(true);
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}`);
      if (!res.ok) return;
      setProfile(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadProfile(); }, [slug]);

  // Load saved clips + history + practice sessions from localStorage when slug changes
  useEffect(() => {
    try { setSavedClips(JSON.parse(localStorage.getItem(`shadow-clips-${slug}`) ?? "[]")); } catch { setSavedClips([]); }
    try { setShadowHistory(JSON.parse(localStorage.getItem(`shadow-history-${slug}`) ?? "[]")); } catch { setShadowHistory([]); }
    try { setPracticeSessions(JSON.parse(localStorage.getItem(`practice-sessions-${slug}`) ?? "[]")); } catch { setPracticeSessions([]); }
    try { setSelectedVoiceName(localStorage.getItem(`practice-voice-${slug}`) ?? ""); } catch { setSelectedVoiceName(""); }
    try { setUserAssets(JSON.parse(localStorage.getItem(`model-assets-${slug}`) ?? "{}")); } catch { setUserAssets({}); }
  }, [slug]);

  // Fix camera preview: assign stream AFTER the video element is in the DOM
  useEffect(() => {
    if (isRecording && cameraPreviewRef.current && cameraStreamRef.current) {
      cameraPreviewRef.current.srcObject = cameraStreamRef.current;
    }
  }, [isRecording]);

  // Auto-scroll conversation to bottom
  useEffect(() => {
    convEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [practiceHistory]);

  // Stop speech when leaving Practice tab
  useEffect(() => {
    if (activeTab !== "Practice") {
      window.speechSynthesis?.cancel();
      speechRecRef.current?.stop();
      setPracticeListening(false);
      setPracticeSpeaking(false);
    }
  }, [activeTab]);

  // Load available TTS voices (async in most browsers)
  useEffect(() => {
    function loadVoices() {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) {
        voicesRef.current = v;
        setVoices(v.filter(voice => voice.lang.startsWith("en")));
      }
    }
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  // Auto-save current session to localStorage whenever history changes
  useEffect(() => {
    if (practicePhase !== "active" || !practiceScenario || practiceHistory.length === 0) return;
    const session: SavedSession = {
      id: currentSessionIdRef.current,
      scenarioId: practiceScenario.id,
      scenarioLabel: practiceScenario.label,
      scenarioEmoji: practiceScenario.emoji,
      messages: practiceHistory,
      savedAt: new Date().toISOString(),
    };
    setPracticeSessions(prev => {
      const filtered = prev.filter(s => s.id !== currentSessionIdRef.current);
      const updated = [session, ...filtered].slice(0, 10);
      try { localStorage.setItem(`practice-sessions-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }, [practiceHistory]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach(t => t.stop());
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  function parseTimestamp(str: string): number {
    const parts = str.trim().split(":").map(Number);
    if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
    if (parts.length === 1 && !isNaN(parts[0] ?? NaN)) return parts[0] ?? 0;
    return 0;
  }

  function formatDuration(s: number): string {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
        cameraStreamRef.current = null;
      };
      cameraStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSeconds(0);
      setRecordedUrl(null);
      setIsRecording(true); // triggers useEffect which assigns stream to <video>
      recordingTimerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
    } catch {
      alert("Camera access denied. Please allow camera and microphone access to record yourself.");
    }
  }

  function stopRecording() {
    const dur = recordingSeconds;
    const vidTitle = selectedShadow?.title ?? "Unknown";
    const cs = clipMode === "clip" ? clipStart : "";
    const ce = clipMode === "clip" ? clipEnd : "";
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    // Save to shadow history
    setShadowHistory(prev => {
      const record: ShadowRecord = {
        id: Date.now().toString(),
        videoTitle: vidTitle,
        clipStart: cs,
        clipEnd: ce,
        duration: dur,
        recordedAt: new Date().toISOString(),
      };
      const updated = [record, ...prev].slice(0, 30);
      try { localStorage.setItem(`shadow-history-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  function discardRecording() {
    setRecordedUrl(null);
    setRecordingSeconds(0);
  }

  function saveClip() {
    if (!selectedShadow || !clipStart.trim() || !clipEnd.trim()) return;
    const clip: SavedClip = {
      id: Date.now().toString(),
      videoTitle: selectedShadow.title,
      start: clipStart,
      end: clipEnd,
      savedAt: new Date().toISOString(),
    };
    setSavedClips(prev => {
      const updated = [clip, ...prev];
      try { localStorage.setItem(`shadow-clips-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  function deleteClip(id: string) {
    setSavedClips(prev => {
      const updated = prev.filter(c => c.id !== id);
      try { localStorage.setItem(`shadow-clips-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  function loadClip(clip: SavedClip) {
    const video = videoItems.find(v => v.title === clip.videoTitle);
    if (video) setSelectedShadowId(video.id);
    setClipMode("clip");
    setClipStart(clip.start);
    setClipEnd(clip.end);
  }

  function deleteHistoryRecord(id: string) {
    setShadowHistory(prev => {
      const updated = prev.filter(r => r.id !== id);
      try { localStorage.setItem(`shadow-history-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  // ── Voice Partner ────────────────────────────────────────────────────────────

  function detectGender(): "female" | "male" | "neutral" {
    if (!profile) return "neutral";
    const text = `${profile.overviewText ?? ""} ${profile.styleSummary ?? ""} ${profile.signatureTraits.join(" ")}`.toLowerCase();
    const f = (text.match(/\b(she|her|hers)\b/g) ?? []).length;
    const m = (text.match(/\b(he|him|his)\b/g) ?? []).length;
    if (f > m) return "female";
    if (m > f) return "male";
    return "neutral";
  }

  function pickVoice(gender: "female" | "male" | "neutral"): SpeechSynthesisVoice | null {
    const all = voicesRef.current;
    const eng = all.filter(v => v.lang.startsWith("en"));
    if (!eng.length) return null;
    // Manual selection takes priority
    if (selectedVoiceName) {
      const picked = eng.find(v => v.name === selectedVoiceName);
      if (picked) return picked;
    }
    // Fall back to gender-based auto-selection
    const FEMALE = ["samantha", "victoria", "zira", "moira", "tessa", "karen", "fiona", "serena", "female", "google uk english female", "microsoft zira"];
    const MALE   = ["alex", "fred", "david", "daniel", "ralph", "male", "google uk english male", "microsoft david", "google us english"];
    if (gender === "female") {
      return eng.find(v => FEMALE.some(n => v.name.toLowerCase().includes(n))) ?? eng[0] ?? null;
    }
    if (gender === "male") {
      return eng.find(v => MALE.some(n => v.name.toLowerCase().includes(n))) ?? eng[0] ?? null;
    }
    return eng[0] ?? null;
  }

  function selectVoice(name: string) {
    setSelectedVoiceName(name);
    try { localStorage.setItem(`practice-voice-${slug}`, name); } catch { /* ignore */ }
  }

  function previewVoice(name: string) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance("Hello, I'm ready to practice with you.");
    const voice = voicesRef.current.find(v => v.name === name);
    if (voice) utt.voice = voice;
    utt.rate = 0.95;
    window.speechSynthesis.speak(utt);
  }

  // ── Asset helpers ────────────────────────────────────────────────────────────

  function addUserAsset(categoryId: string, content: string, context: string): string {
    const item: UserAssetItem = { id: Date.now().toString(), content, context, savedToVault: false, savedAt: new Date().toISOString() };
    setUserAssets(prev => {
      const updated = { ...prev, [categoryId]: [item, ...(prev[categoryId] ?? [])] };
      try { localStorage.setItem(`model-assets-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
    return item.id;
  }

  function deleteUserAsset(categoryId: string, id: string) {
    setUserAssets(prev => {
      const updated = { ...prev, [categoryId]: (prev[categoryId] ?? []).filter(a => a.id !== id) };
      try { localStorage.setItem(`model-assets-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  async function saveAssetToVault(categoryId: string, itemId: string | null, content: string, name?: string) {
    const cat = ASSET_CATEGORIES.find(c => c.id === categoryId);
    if (!cat || !profile) return;
    const key = itemId ?? `saving-${categoryId}`;
    setSavingToVault(key);
    try {
      await apiFetch(`${BASE}/api/vault/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name ?? content.slice(0, 80),
          content,
          type: cat.vaultType,
          tags: [profile.name, categoryId, cat.label],
          sourcePerson: profile.name,
        }),
      });
      if (itemId && !itemId.startsWith("db-")) {
        setUserAssets(prev => {
          const updated = { ...prev, [categoryId]: (prev[categoryId] ?? []).map(a => a.id === itemId ? { ...a, savedToVault: true } : a) };
          try { localStorage.setItem(`model-assets-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
          return updated;
        });
      }
    } finally {
      setSavingToVault(null);
    }
  }

  async function extractAssetsFromResource(categoryId: string, resourceId: number) {
    setExtractState({ categoryId, phase: "loading", suggestions: [] });
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}/content/${resourceId}/extract-assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId }),
      });
      if (!res.ok) throw new Error("failed");
      const data = await res.json() as { suggestions?: Array<{ content: string; context: string }> };
      setExtractState({
        categoryId,
        phase: "results",
        suggestions: (data.suggestions ?? []).map(s => ({ content: s.content ?? "", context: s.context ?? "", accepted: false })),
      });
    } catch {
      setExtractState(s => s ? { ...s, phase: "results" } : null);
    }
  }

  function speakReply(text: string) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.95;
    const gender = detectGender();
    const voice = pickVoice(gender);
    if (voice) utt.voice = voice;
    utt.onstart = () => setPracticeSpeaking(true);
    utt.onend = () => setPracticeSpeaking(false);
    utt.onerror = () => setPracticeSpeaking(false);
    window.speechSynthesis.speak(utt);
  }

  async function sendPracticeMessage(text: string, historySnapshot: ConvMsg[]) {
    const userMsg: ConvMsg = { role: "user", text, id: Date.now().toString() };
    const withUser = [...historySnapshot, userMsg];
    setPracticeHistory(withUser);
    setPracticeLoading(true);
    const apiHistory = historySnapshot.slice(-12).map(m => ({
      role: m.role === "model" ? "assistant" : ("user" as const),
      content: m.text,
    }));
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}/voice-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario: practiceScenario?.desc,
          scenarioLabel: practiceScenario?.label,
          history: apiHistory,
          userMessage: text,
        }),
      });
      const data = await res.json() as { reply: string };
      const modelMsg: ConvMsg = { role: "model", text: data.reply, id: (Date.now() + 1).toString() };
      setPracticeHistory(h => [...h, modelMsg]);
      speakReply(data.reply);
    } catch { /* network error — silently skip */ }
    finally { setPracticeLoading(false); }
  }

  async function startPracticeSession(scenario: typeof PRACTICE_SCENARIOS[number]) {
    currentSessionIdRef.current = `${slug}-${scenario.id}-${Date.now()}`;
    setPracticeScenario(scenario);
    setPracticeHistory([]);
    setPracticePhase("active");
    setPracticeLoading(true);
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}/voice-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: scenario.desc, scenarioLabel: scenario.label, history: [], userMessage: "" }),
      });
      const data = await res.json() as { reply: string };
      const msg: ConvMsg = { role: "model", text: data.reply, id: Date.now().toString() };
      setPracticeHistory([msg]);
      speakReply(data.reply);
    } catch { /* ignore */ }
    finally { setPracticeLoading(false); }
  }

  function resumeSession(session: SavedSession) {
    const scenario = PRACTICE_SCENARIOS.find(s => s.id === session.scenarioId);
    if (!scenario) return;
    currentSessionIdRef.current = session.id;
    setPracticeScenario(scenario);
    setPracticeHistory(session.messages);
    setPracticePhase("active");
  }

  function deleteSession(id: string) {
    setPracticeSessions(prev => {
      const updated = prev.filter(s => s.id !== id);
      try { localStorage.setItem(`practice-sessions-${slug}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
  }

  function startListening() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SR) { alert("Speech recognition requires Chrome or Edge browser."); return; }
    window.speechSynthesis.cancel();
    setPracticeSpeaking(false);
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";
    finalTranscriptRef.current = "";
    setPracticeTranscript("");
    setPracticeListening(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const text: string = Array.from(e.results as ArrayLike<SpeechRecognitionResult>)
        .map(r => r[0]?.transcript ?? "").join("");
      finalTranscriptRef.current = text;
      setPracticeTranscript(text);
    };
    rec.onend = () => {
      setPracticeListening(false);
      const final = finalTranscriptRef.current;
      finalTranscriptRef.current = "";
      setPracticeTranscript("");
      // capture history at the moment speaking ended
      if (final.trim()) {
        setPracticeHistory(currentHistory => {
          sendPracticeMessage(final.trim(), currentHistory);
          return currentHistory; // no change, sendPracticeMessage will update it
        });
      }
    };
    rec.onerror = () => { setPracticeListening(false); setPracticeTranscript(""); finalTranscriptRef.current = ""; };
    speechRecRef.current = rec;
    rec.start();
  }

  function stopListening() {
    speechRecRef.current?.stop();
    speechRecRef.current = null;
  }

  function endPracticeSession() {
    window.speechSynthesis.cancel();
    speechRecRef.current?.stop();
    speechRecRef.current = null;
    // session is already auto-saved by the useEffect — just return to picker
    setPracticePhase("pick");
    setPracticeScenario(null);
    setPracticeHistory([]);
    setPracticeListening(false);
    setPracticeSpeaking(false);
    setPracticeLoading(false);
    setPracticeTranscript("");
    finalTranscriptRef.current = "";
    currentSessionIdRef.current = "";
  }

  async function runCompare() {
    if (!compareText.trim() || !profile) return;
    setComparing(true);
    setCompareResult(null);
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userText: compareText }),
      });
      setCompareResult(await res.json());
    } finally {
      setComparing(false);
    }
  }

  async function runImport() {
    if (!importForm.title.trim() || !profile) return;
    const resolvedUrl = importMode === "file"
      ? (uploadedFile?.url ?? "")
      : importForm.url;
    if (importMode === "file" && !uploadedFile) return;
    setImporting(true);
    try {
      await apiFetch(`${BASE}/api/models/${slug}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...importForm, url: resolvedUrl }),
      });
      setShowImport(false);
      setImportForm({ title: "", sourceType: "video", url: "", description: "" });
      setUploadedFile(null);
      setImportMode("url");
      await loadProfile();
    } finally {
      setImporting(false);
    }
  }

  async function deleteContent(contentId: number) {
    if (!confirm("Remove this resource?")) return;
    await apiFetch(`${BASE}/api/models/${slug}/content/${contentId}`, { method: "DELETE" });
    setProfile(p => p ? { ...p, content: p.content.filter(c => c.id !== contentId), contentCount: Math.max(0, p.contentCount - 1) } : p);
  }

  async function runAddPattern() {
    if (!addPatternForm.name.trim() || !addPatternForm.content.trim()) return;
    setAddingPattern(true);
    try {
      const res = await apiFetch(`${BASE}/api/models/${slug}/patterns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addPatternForm),
      });
      if (res.ok) {
        const newPattern: Pattern = await res.json();
        setProfile(p => p ? {
          ...p,
          patterns: [...p.patterns, newPattern],
          patternCount: p.patternCount + 1,
        } : p);
        setAddPatternForm(BLANK_PATTERN);
        setShowAddPattern(false);
      }
    } finally {
      setAddingPattern(false);
    }
  }

  async function deletePattern(patternId: number) {
    if (!confirm("Remove this pattern?")) return;
    await apiFetch(`${BASE}/api/models/${slug}/patterns/${patternId}`, { method: "DELETE" });
    setProfile(p => p ? {
      ...p,
      patterns: p.patterns.filter(pat => pat.id !== patternId),
      patternCount: Math.max(0, p.patternCount - 1),
    } : p);
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded-lg w-48" />
        <div className="h-24 bg-card border border-border rounded-xl" />
        <div className="h-96 bg-card border border-border rounded-xl" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Model not found</p>
        <Link href="/models" className="text-primary text-sm mt-2 block hover:underline">Back to models</Link>
      </div>
    );
  }

  const patternTypes = ["all", ...Array.from(new Set(profile.patterns.map(p => p.type)))];
  const filteredPatterns = patternTypeFilter === "all"
    ? profile.patterns
    : profile.patterns.filter(p => p.type === patternTypeFilter);

  const toneColors: Record<string, string> = {
    formal: "text-blue-400", "semi-formal": "text-yellow-400", informal: "text-green-400",
    high: "text-primary", medium: "text-yellow-400", low: "text-blue-400",
  };

  // Shadow-eligible content
  const videoItems = profile.content.filter(c => isVideoContent(c));
  const selectedShadow = videoItems.find(v => v.id === selectedShadowId) ?? videoItems[0] ?? null;
  const shadowYtId = selectedShadow?.url ? getYouTubeId(selectedShadow.url) : null;

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link href="/models" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Communicator Models
      </Link>

      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0">
            <span className="text-primary font-bold text-xl">
              {profile.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
            </span>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-2xl font-bold text-foreground">{profile.name}</h1>
              <span className="text-xs font-semibold bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full capitalize">
                {profile.category.replace("_", " ")}
              </span>
              {profile.isCustom && (
                <span className="text-xs font-semibold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-3 py-1 rounded-full">
                  Custom Model
                </span>
              )}
            </div>
            <p className="text-muted-foreground leading-relaxed">{profile.styleSummary}</p>
          </div>
          <div className="flex gap-3">
            <div className="bg-muted/50 rounded-lg px-4 py-2 text-center border border-border">
              <div className="text-lg font-bold text-primary">{profile.patternCount}</div>
              <div className="text-[11px] text-muted-foreground uppercase tracking-widest">Patterns</div>
            </div>
            <div className="bg-muted/50 rounded-lg px-4 py-2 text-center border border-border">
              <div className="text-lg font-bold text-yellow-400">{profile.contentCount}</div>
              <div className="text-[11px] text-muted-foreground uppercase tracking-widest">Resources</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-card border border-border rounded-xl p-1 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex-1 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap px-3",
              activeTab === tab
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ─────────────────────────────────────────────────── */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2 bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">Communication Profile</h3>
            <p className="text-foreground/80 leading-relaxed">{profile.overviewText || profile.styleSummary}</p>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-4">Core Strengths</h3>
            <div className="space-y-2">
              {profile.strengths.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No strengths listed yet</p>
              ) : profile.strengths.map((s, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  <span className="text-sm text-foreground">{s}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-4">Signature Traits</h3>
            <div className="flex flex-wrap gap-2">
              {profile.signatureTraits.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No traits listed yet</p>
              ) : profile.signatureTraits.map((t, i) => (
                <span key={i} className="text-xs bg-muted border border-border rounded-full px-3 py-1.5 text-foreground/80">{t}</span>
              ))}
            </div>
          </div>

          {profile.toneProfile && (
            <div className="md:col-span-2 bg-card border border-border rounded-xl p-6">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-4">Tone Profile</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                {[
                  { label: "Primary Tone", value: profile.toneProfile.primary || "—" },
                  { label: "Secondary Tone", value: profile.toneProfile.secondary || "—" },
                  { label: "Formality", value: profile.toneProfile.formality, color: toneColors[profile.toneProfile.formality] },
                  { label: "Energy", value: profile.toneProfile.energy, color: toneColors[profile.toneProfile.energy] },
                ].map(item => (
                  <div key={item.label} className="bg-muted/50 rounded-lg p-3 border border-border">
                    <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-1">{item.label}</p>
                    <p className={cn("font-semibold text-sm", item.color ?? "text-foreground")}>{item.value}</p>
                  </div>
                ))}
              </div>
              {profile.toneProfile.arc && profile.toneProfile.arc.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-3">Communication Arc</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {profile.toneProfile.arc.map((step, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="bg-primary/10 border border-primary/20 rounded-lg px-3 py-1.5 text-xs text-primary font-medium">{step}</div>
                        {i < profile.toneProfile.arc.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Assets Tab ────────────────────────────────────────────────────── */}
      {activeTab === "Assets" && (
        <div className="space-y-5">

          {/* Signature DNA */}
          <div className="relative overflow-hidden bg-card border border-border rounded-xl p-5">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-yellow-500/5 pointer-events-none" />
            <div className="relative">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">{profile.name} — Communication DNA</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">The core patterns that define this communicator's signature style</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {([
                  { label: "Dominant Tone", val: profile.toneProfile?.primary   || "—" },
                  { label: "Energy",        val: profile.toneProfile?.energy     || "—" },
                  { label: "Formality",     val: profile.toneProfile?.formality  || "—" },
                  { label: "Top Technique", val: profile.patterns[0]?.name       || "—" },
                ] as { label: string; val: string }[]).map(({ label, val }) => (
                  <div key={label} className="bg-muted/30 border border-border rounded-lg p-3">
                    <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-1">{label}</p>
                    <p className="text-sm font-semibold text-foreground capitalize">{val}</p>
                  </div>
                ))}
              </div>
              {profile.signatureTraits.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {profile.signatureTraits.map((t, i) => (
                    <span key={i} className="text-[11px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
              {(profile.toneProfile?.arc ?? []).length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground/70">Communication Arc: </span>
                  {profile.toneProfile.arc.join(" → ")}
                </p>
              )}
            </div>
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            {ASSET_CATEGORIES.map(cat => {
              const dbCount = cat.patternType ? profile.patterns.filter(p => p.type === cat.patternType).length : 0;
              const userCount = (userAssets[cat.id] ?? []).length;
              const total = dbCount + userCount;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setAssetCategoryId(cat.id); setNewAssetContent(""); setNewAssetContext(""); }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-all shrink-0",
                    assetCategoryId === cat.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:border-primary/30"
                  )}
                >
                  <span>{cat.emoji}</span> {cat.label}
                  {total > 0 && <span className="opacity-70">({total})</span>}
                </button>
              );
            })}
          </div>

          {/* Active category panel */}
          {(() => {
            const cat = ASSET_CATEGORIES.find(c => c.id === assetCategoryId)!;
            const dbItems = cat.patternType ? profile.patterns.filter(p => p.type === cat.patternType) : [];
            const myItems = userAssets[cat.id] ?? [];
            const isPatterns = cat.id === "patterns";

            return (
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-foreground flex items-center gap-2 text-sm">
                      <span>{cat.emoji}</span> {cat.label}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{cat.desc}</p>
                  </div>
                  {(dbItems.length + myItems.length) > 0 && (
                    <span className="text-xs text-muted-foreground bg-muted/50 border border-border px-2 py-1 rounded-full shrink-0">
                      {dbItems.length + myItems.length} item{dbItems.length + myItems.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                {/* DB / system items from profile */}
                {dbItems.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
                      From {profile.name}'s Profile
                    </p>
                    {isPatterns ? (
                      <div className="space-y-3">
                        {dbItems.map(p => (
                          <div key={p.id} className="group relative">
                            <PatternCard pattern={p} canDelete={true} onDelete={() => deletePattern(p.id)} />
                            <button
                              onClick={() => saveAssetToVault("patterns", `db-${p.id}`, `${p.name}: ${p.content}`, p.name)}
                              disabled={savingToVault === `db-${p.id}`}
                              className="absolute top-3 right-10 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1 px-2.5 py-1 bg-primary text-primary-foreground rounded-md text-[11px] font-semibold z-10"
                            >
                              <Save className="w-3 h-3" />
                              {savingToVault === `db-${p.id}` ? "Saving…" : "Save to Vault"}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid gap-2">
                        {dbItems.map(p => (
                          <div key={p.id} className="group flex items-start gap-3 bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/20 transition-colors">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-foreground mb-0.5">{p.name}</p>
                              <p className="text-xs text-muted-foreground leading-relaxed">{p.content}</p>
                              {p.formula && (
                                <p className="text-[11px] font-mono text-foreground/60 mt-1.5 bg-muted/30 rounded px-2 py-1 leading-snug">{p.formula}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-all">
                              <button
                                onClick={() => navigator.clipboard.writeText(p.content)}
                                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
                                title="Copy"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => saveAssetToVault(cat.id, `db-${p.id}`, `${p.name}: ${p.content}`, p.name)}
                                disabled={savingToVault === `db-${p.id}`}
                                className="flex items-center gap-1 px-2.5 py-1 bg-primary text-primary-foreground rounded-md text-[11px] font-semibold disabled:opacity-60"
                              >
                                <Save className="w-3 h-3" />
                                {savingToVault === `db-${p.id}` ? "…" : "Vault"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* User-added items */}
                {myItems.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Your Collection</p>
                    <div className="grid gap-2">
                      {myItems.map(item => (
                        <div key={item.id} className="group flex items-start gap-3 bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/20 transition-colors">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground leading-relaxed">{item.content}</p>
                            {item.context && (
                              <p className="text-[11px] text-muted-foreground/70 italic mt-1">{item.context}</p>
                            )}
                            <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-2">
                              {new Date(item.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                              {item.savedToVault && <span className="text-green-400 font-medium">✓ Saved to Vault</span>}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!item.savedToVault && (
                              <button
                                onClick={() => saveAssetToVault(cat.id, item.id, item.content)}
                                disabled={savingToVault === item.id}
                                className="opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1 px-2.5 py-1 bg-primary text-primary-foreground rounded-md text-[11px] font-semibold disabled:opacity-60"
                              >
                                <Save className="w-3 h-3" />
                                {savingToVault === item.id ? "…" : "Vault"}
                              </button>
                            )}
                            <button
                              onClick={() => deleteUserAsset(cat.id, item.id)}
                              className="opacity-0 group-hover:opacity-100 transition-all p-1.5 text-muted-foreground hover:text-red-400 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {dbItems.length === 0 && myItems.length === 0 && (
                  <div className="text-center py-10 border border-dashed border-border rounded-xl">
                    <span className="text-4xl block mb-2">{cat.emoji}</span>
                    <p className="text-sm font-medium text-muted-foreground">No {cat.label.toLowerCase()} saved yet</p>
                    <p className="text-xs text-muted-foreground/80 mt-1">Add your first one below</p>
                  </div>
                )}

                {/* Add item form */}
                {isPatterns ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowAddPattern(s => !s)}
                      className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                      {showAddPattern ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {showAddPattern ? "Cancel" : "Add Pattern"}
                    </button>
                    {showAddPattern && (
                      <div className="bg-card border border-primary/20 rounded-xl p-5 space-y-4">
                        <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                          <Plus className="w-4 h-4 text-primary" /> New Communication Pattern
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <select
                            value={addPatternForm.type}
                            onChange={e => setAddPatternForm(f => ({ ...f, type: e.target.value }))}
                            className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50"
                          >
                            {PATTERN_TYPES.map(t => (
                              <option key={t} value={t} className="bg-background capitalize">{t.replace("_", " ")}</option>
                            ))}
                          </select>
                          <input
                            value={addPatternForm.name}
                            onChange={e => setAddPatternForm(f => ({ ...f, name: e.target.value }))}
                            placeholder="Pattern name *"
                            className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                          />
                        </div>
                        <textarea
                          value={addPatternForm.content}
                          onChange={e => setAddPatternForm(f => ({ ...f, content: e.target.value }))}
                          placeholder="What this pattern does (required) *"
                          rows={2}
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
                        />
                        <input
                          value={addPatternForm.formula}
                          onChange={e => setAddPatternForm(f => ({ ...f, formula: e.target.value }))}
                          placeholder="Formula or structural notation (optional)"
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        />
                        <textarea
                          value={addPatternForm.explanation}
                          onChange={e => setAddPatternForm(f => ({ ...f, explanation: e.target.value }))}
                          placeholder="Why it works — psychological explanation (optional)"
                          rows={2}
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
                        />
                        <input
                          value={addPatternForm.practicePrompt}
                          onChange={e => setAddPatternForm(f => ({ ...f, practicePrompt: e.target.value }))}
                          placeholder="Practice challenge (optional)"
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        />
                        <div className="flex items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={addPatternForm.saveToVault}
                              onChange={e => setAddPatternForm(f => ({ ...f, saveToVault: e.target.checked }))}
                              className="rounded border-border"
                            />
                            Also save to my Vault
                          </label>
                          <button
                            onClick={runAddPattern}
                            disabled={addingPattern || !addPatternForm.name.trim() || !addPatternForm.content.trim()}
                            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <Save className="w-4 h-4" />
                            {addingPattern ? "Saving..." : "Save Pattern"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">

                    {/* AI Extraction from Resources */}
                    {profile.content.length > 0 && (
                      <div className="border border-border rounded-xl overflow-hidden">
                        <button
                          onClick={() => {
                            if (extractState?.categoryId === cat.id) {
                              setExtractState(null);
                            } else {
                              setExtractState({ categoryId: cat.id, phase: "pick", suggestions: [] });
                            }
                          }}
                          className={cn(
                            "w-full flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors",
                            extractState?.categoryId === cat.id
                              ? "bg-primary/10 text-primary"
                              : "bg-card hover:bg-muted/30 text-foreground"
                          )}
                        >
                          <Sparkles className="w-4 h-4 text-primary shrink-0" />
                          <span className="flex-1 text-left">Extract {cat.label} with AI</span>
                          {extractState?.categoryId === cat.id && extractState.phase === "loading" && (
                            <div className="w-3.5 h-3.5 border border-primary/40 border-t-primary rounded-full animate-spin shrink-0" />
                          )}
                          {extractState?.categoryId === cat.id && extractState.phase !== "loading" && (
                            <X className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          )}
                        </button>

                        {/* Resource picker */}
                        {extractState?.categoryId === cat.id && extractState.phase === "pick" && (
                          <div className="border-t border-border bg-muted/30 p-3 space-y-2">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                              Choose a resource to extract from
                            </p>
                            {profile.content.map(resource => (
                              <button
                                key={resource.id}
                                onClick={() => extractAssetsFromResource(cat.id, resource.id)}
                                className="w-full flex items-center gap-3 px-3 py-2.5 bg-card border border-border rounded-lg hover:border-primary/30 hover:bg-card/80 transition-all text-left group"
                              >
                                <div className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                                  <ResourceIcon type={resource.sourceType} className="w-4 h-4 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">{resource.title}</p>
                                  <p className="text-[11px] text-muted-foreground capitalize">{resource.sourceType}</p>
                                </div>
                                <Sparkles className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Loading state */}
                        {extractState?.categoryId === cat.id && extractState.phase === "loading" && (
                          <div className="border-t border-border flex items-center gap-3 px-4 py-5 bg-muted/20">
                            <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-foreground">Analysing {profile.name}'s style…</p>
                              <p className="text-xs text-muted-foreground">Extracting {cat.label.toLowerCase()} with AI</p>
                            </div>
                          </div>
                        )}

                        {/* No results */}
                        {extractState?.categoryId === cat.id && extractState.phase === "results" && extractState.suggestions.length === 0 && (
                          <div className="border-t border-border px-4 py-4 text-center">
                            <p className="text-sm text-muted-foreground">No suggestions found — try a different resource or add manually below</p>
                            <button
                              onClick={() => setExtractState(s => s ? { ...s, phase: "pick" } : null)}
                              className="text-xs text-primary hover:underline mt-1"
                            >
                              ← Pick a different resource
                            </button>
                          </div>
                        )}

                        {/* Suggestions */}
                        {extractState?.categoryId === cat.id && extractState.phase === "results" && extractState.suggestions.length > 0 && (
                          <div className="border-t border-border p-3 space-y-2">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
                                AI Suggestions — select to add
                              </p>
                              <button
                                onClick={() => setExtractState(s => s ? { ...s, phase: "pick", suggestions: [] } : null)}
                                className="text-[11px] text-muted-foreground hover:text-primary transition-colors"
                              >
                                ← try another resource
                              </button>
                            </div>
                            {extractState.suggestions.map((s, i) => (
                              <div
                                key={i}
                                className={cn(
                                  "flex items-start gap-3 border rounded-xl px-3 py-3 transition-all",
                                  s.accepted
                                    ? "bg-green-500/10 border-green-500/30"
                                    : "bg-card border-border hover:border-primary/20"
                                )}
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-foreground leading-relaxed">{s.content}</p>
                                  {s.context && (
                                    <p className="text-[11px] text-muted-foreground/70 italic mt-0.5">{s.context}</p>
                                  )}
                                </div>
                                {s.accepted ? (
                                  <div className="flex items-center gap-1 shrink-0 text-green-400 pt-0.5">
                                    <Check className="w-4 h-4" />
                                    <span className="text-[11px] font-semibold">Added</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={() => {
                                        addUserAsset(cat.id, s.content, s.context);
                                        setExtractState(prev => prev ? {
                                          ...prev,
                                          suggestions: prev.suggestions.map((x, j) => j === i ? { ...x, accepted: true } : x),
                                        } : prev);
                                      }}
                                      className="flex items-center gap-1 px-2 py-1 bg-card border border-border text-[11px] font-semibold text-foreground rounded-md hover:border-primary/40 transition-colors"
                                    >
                                      <Plus className="w-3 h-3" /> Add
                                    </button>
                                    <button
                                      onClick={async () => {
                                        const newId = addUserAsset(cat.id, s.content, s.context);
                                        setExtractState(prev => prev ? {
                                          ...prev,
                                          suggestions: prev.suggestions.map((x, j) => j === i ? { ...x, accepted: true } : x),
                                        } : prev);
                                        await saveAssetToVault(cat.id, newId, s.content);
                                      }}
                                      disabled={savingToVault !== null}
                                      className="flex items-center gap-1 px-2 py-1 bg-primary text-primary-foreground text-[11px] font-semibold rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
                                    >
                                      <Save className="w-3 h-3" /> +Vault
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Manual add */}
                    <div className="bg-muted/20 border border-dashed border-border rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Or add manually</p>
                      <textarea
                        value={newAssetContent}
                        onChange={e => setNewAssetContent(e.target.value)}
                        placeholder={cat.placeholder}
                        rows={3}
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
                      />
                      {["quotes", "objections", "analogies", "emotional"].includes(cat.id) && (
                        <input
                          value={newAssetContext}
                          onChange={e => setNewAssetContext(e.target.value)}
                          placeholder="Context or occasion (optional)"
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        />
                      )}
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => {
                            if (!newAssetContent.trim()) return;
                            addUserAsset(cat.id, newAssetContent.trim(), newAssetContext.trim());
                            setNewAssetContent(""); setNewAssetContext("");
                          }}
                          disabled={!newAssetContent.trim()}
                          className="flex items-center gap-1.5 px-3 py-2 bg-card border border-border text-sm font-medium text-foreground rounded-lg hover:border-primary/40 disabled:opacity-50 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Save to Collection
                        </button>
                        <button
                          onClick={async () => {
                            if (!newAssetContent.trim()) return;
                            const content = newAssetContent.trim();
                            const context = newAssetContext.trim();
                            const newId = addUserAsset(cat.id, content, context);
                            setNewAssetContent(""); setNewAssetContext("");
                            await saveAssetToVault(cat.id, newId, content);
                          }}
                          disabled={!newAssetContent.trim() || savingToVault !== null}
                          className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingToVault !== null ? "Saving…" : "Save + Add to Vault"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* ── Resources Tab ─────────────────────────────────────────────────── */}
      {activeTab === "Resources" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{profile.content.length} resources</p>
            <button
              onClick={() => setShowImport(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Resource
            </button>
          </div>

          {showImport && (
            <div className="bg-card border border-primary/20 rounded-xl p-5 space-y-4">
              <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary" /> Add Resource
              </h3>

              {/* URL / File toggle */}
              <div className="flex gap-1 p-1 bg-muted/50 rounded-lg w-fit border border-border">
                {(["url", "file"] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => { setImportMode(mode); setUploadedFile(null); }}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                      importMode === mode
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {mode === "url" ? <Link2 className="w-3.5 h-3.5" /> : <FolderOpen className="w-3.5 h-3.5" />}
                    {mode === "url" ? "Paste URL" : "Upload File"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  value={importForm.title}
                  onChange={e => setImportForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Title *"
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                />
                <select
                  value={importForm.sourceType}
                  onChange={e => setImportForm(f => ({ ...f, sourceType: e.target.value }))}
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50"
                >
                  {["video", "audio", "document", "speech", "interview", "article", "clip"].map(t => (
                    <option key={t} value={t} className="bg-background capitalize">{t}</option>
                  ))}
                </select>
              </div>

              {/* URL mode */}
              {importMode === "url" && (
                <>
                  <input
                    value={importForm.url}
                    onChange={e => setImportForm(f => ({ ...f, url: e.target.value }))}
                    placeholder="Paste URL (YouTube, podcast, article, Google Drive, etc.)"
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                  />
                  {importForm.sourceType === "video" && importForm.url && getYouTubeId(importForm.url) && (
                    <div className="bg-muted/40 rounded-lg p-3 flex items-center gap-2 text-xs text-green-400 border border-green-500/20">
                      <Film className="w-3.5 h-3.5 shrink-0" /> YouTube video detected — embeddable in Shadow mode
                    </div>
                  )}
                </>
              )}

              {/* File upload mode */}
              {importMode === "file" && (
                <div className="space-y-3">
                  {!uploadedFile ? (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
                        isUploading
                          ? "border-primary/40 bg-primary/5 cursor-not-allowed"
                          : "border-border hover:border-primary/40 hover:bg-muted/30"
                      )}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        disabled={isUploading}
                        accept="video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.mp3,.mp4,.mov,.wav"
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          if (file) await chooseFile(file);
                          e.target.value = "";
                        }}
                      />
                      {isUploading ? (
                        <div className="space-y-3">
                          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
                          <p className="text-sm text-muted-foreground">Uploading… {progress}%</p>
                          <div className="h-1.5 bg-muted rounded-full overflow-hidden max-w-xs mx-auto">
                            <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <FolderOpen className="w-8 h-8 text-muted-foreground/80 mx-auto" />
                          <p className="text-sm text-foreground font-medium">Click to choose a file</p>
                          <p className="text-xs text-muted-foreground">Video, audio, PDF, Word or text, up to 25 MB</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                      <div className="h-9 w-9 rounded-lg bg-green-500/20 flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{uploadedFile.name}</p>
                        <p className="text-xs text-green-400">Uploaded successfully</p>
                      </div>
                      <button
                        onClick={() => { setUploadedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                        className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              <textarea
                value={importForm.description}
                onChange={e => setImportForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Brief description (optional)…"
                rows={2}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={runImport}
                  disabled={importing || !importForm.title.trim() || (importMode === "file" && !uploadedFile) || isUploading}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {importing ? "Saving…" : "Add Resource"}
                </button>
                <button
                  onClick={() => { setShowImport(false); setUploadedFile(null); setImportMode("url"); }}
                  className="px-4 py-2 border border-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {profile.content.length === 0 ? (
              <div className="text-center py-16">
                <Film className="w-10 h-10 text-muted-foreground/80 mx-auto mb-3" />
                <p className="text-muted-foreground mb-1">No resources yet</p>
                <p className="text-xs text-muted-foreground">Add videos, audio, or documents to study this model</p>
              </div>
            ) : profile.content.map(item => {
              const ytId = item.url ? getYouTubeId(item.url) : null;
              const isYt = !!ytId;
              const mediaType = getInAppMediaType(item);
              const isExpanded = expandedResourceId === item.id;
              const iconColor = item.isSystem ? "text-primary" : "text-yellow-400";
              const bgColor = item.isSystem ? "bg-primary/10" : "bg-yellow-500/10";

              return (
                <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden transition-colors hover:border-primary/20">

                  {/* YouTube — embedded player (expanded) */}
                  {isYt && isExpanded && (
                    <div className="aspect-video bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                        className="w-full h-full"
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                        allowFullScreen
                        title={item.title}
                      />
                    </div>
                  )}

                  {/* YouTube — thumbnail (collapsed) */}
                  {isYt && !isExpanded && (
                    <div className="relative aspect-video bg-black/40 overflow-hidden max-h-52 cursor-pointer group" onClick={() => setExpandedResourceId(item.id)}>
                      <img
                        src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                        alt={item.title}
                        className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-14 w-14 rounded-full bg-primary/90 hover:bg-primary flex items-center justify-center transition-colors shadow-xl">
                          <Play className="w-6 h-6 text-white ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute top-2 left-2 bg-black/70 rounded px-2 py-0.5 text-[11px] text-white flex items-center gap-1">
                        <Film className="w-3 h-3" /> YouTube · Click to play
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); setSelectedShadowId(item.id); setActiveTab("Shadow"); }}
                        className="absolute top-2 right-2 bg-primary/90 hover:bg-primary rounded px-2 py-1 text-[11px] text-white font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Headphones className="w-3 h-3" /> Shadow
                      </button>
                    </div>
                  )}

                  {/* Non-YouTube video player (expanded) */}
                  {!isYt && isExpanded && mediaType === "video" && item.url && (
                    <div className="aspect-video bg-black">
                      <video controls autoPlay className="w-full h-full" src={item.url}>
                        Video playback not supported
                      </video>
                    </div>
                  )}

                  {/* Audio player (expanded) */}
                  {isExpanded && mediaType === "audio" && item.url && (
                    <div className="px-5 pt-5 pb-3 bg-muted/20 border-b border-border">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                          <Headphones className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{item.title}</p>
                          <p className="text-xs text-muted-foreground capitalize">{item.sourceType}</p>
                        </div>
                      </div>
                      <audio controls className="w-full" src={item.url}>
                        Audio playback not supported
                      </audio>
                    </div>
                  )}

                  {/* PDF viewer (expanded) */}
                  {isExpanded && mediaType === "pdf" && item.url && (
                    <div className="h-[520px] border-b border-border">
                      <embed src={item.url} type="application/pdf" className="w-full h-full" />
                    </div>
                  )}

                  {/* Card body */}
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      {!isYt && (
                        <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center shrink-0", bgColor)}>
                          <ResourceIcon type={item.sourceType} className={cn("w-4.5 h-4.5", iconColor)} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <h4 className="font-medium text-foreground text-sm">{item.title}</h4>
                          <span className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded border border-border capitalize">{item.sourceType}</span>
                          {!item.isSystem && <span className="text-[11px] bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded border border-yellow-500/20">Custom</span>}
                          {isYt && <span className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded border border-primary/20">YouTube</span>}
                        </div>
                        {item.description && <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {/* In-app play/view button for non-YouTube embeddable content */}
                        {!isYt && mediaType !== "none" && (
                          <button
                            onClick={() => setExpandedResourceId(isExpanded ? null : item.id)}
                            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                          >
                            {isExpanded
                              ? <><X className="w-3.5 h-3.5" /> Close</>
                              : mediaType === "pdf"
                                ? <><FileText className="w-3.5 h-3.5" /> View</>
                                : <><Play className="w-3.5 h-3.5" /> Play</>
                            }
                          </button>
                        )}
                        {/* Close button for expanded YouTube */}
                        {isYt && isExpanded && (
                          <button
                            onClick={() => setExpandedResourceId(null)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <X className="w-3.5 h-3.5" /> Close
                          </button>
                        )}
                        {/* External link for non-embeddable */}
                        {item.url && mediaType === "none" && (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors">
                            <ExternalLink className="w-3.5 h-3.5" /> Open
                          </a>
                        )}
                        <button
                          onClick={() => deleteContent(item.id)}
                          className="text-muted-foreground hover:text-rose-400 transition-colors p-1 rounded"
                          title="Remove resource"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Shadow Tab ────────────────────────────────────────────────────── */}
      {activeTab === "Shadow" && (
        <div className="space-y-5">
          {/* Intro */}
          <div className="bg-gradient-to-br from-primary/5 to-yellow-500/5 border border-primary/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Headphones className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground">Shadow Mode</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Watch {profile.name} and shadow their delivery — mirror pace, tone, and pauses in real time to build muscle memory.
            </p>
          </div>

          {videoItems.length === 0 ? (
            <div className="text-center py-16 bg-card border border-border rounded-xl">
              <Film className="w-10 h-10 text-muted-foreground/80 mx-auto mb-3" />
              <p className="text-muted-foreground mb-2">No video resources yet</p>
              <p className="text-xs text-muted-foreground mb-4">Add a YouTube video in the Resources tab to use Shadow mode</p>
              <button
                onClick={() => setActiveTab("Resources")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Video Resource
              </button>
            </div>
          ) : (
            <>
              {/* Video picker */}
              {videoItems.length > 1 && (
                <div className="flex gap-2 flex-wrap">
                  {videoItems.map(v => (
                    <button
                      key={v.id}
                      onClick={() => { setSelectedShadowId(v.id); setClipMode("full"); setClipStart(""); setClipEnd(""); }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                        (selectedShadowId === v.id || (!selectedShadowId && videoItems[0].id === v.id))
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-muted-foreground border-border hover:border-primary/30"
                      )}
                    >
                      {v.title}
                    </button>
                  ))}
                </div>
              )}

              {/* ── Clip Range Selector ── */}
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-semibold text-foreground">Shadow Range</span>
                    <span className="text-xs text-muted-foreground">— choose to shadow the full video or a specific clip</span>
                  </div>
                  <div className="flex gap-1 p-1 bg-muted/50 rounded-lg border border-border">
                    {(["full", "clip"] as const).map(mode => (
                      <button
                        key={mode}
                        onClick={() => setClipMode(mode)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                          clipMode === mode
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {mode === "full" ? <Play className="w-3 h-3" /> : <Scissors className="w-3 h-3" />}
                        {mode === "full" ? "Full Video" : "Custom Clip"}
                      </button>
                    ))}
                  </div>
                </div>

                {clipMode === "clip" && (
                  <div className="space-y-3 pt-1 border-t border-border">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-medium">From</span>
                        <input
                          value={clipStart}
                          onChange={e => setClipStart(e.target.value)}
                          placeholder="0:30"
                          className="w-20 bg-background border border-border rounded-lg px-2.5 py-1.5 text-sm text-foreground font-mono text-center focus:outline-none focus:border-primary/50"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-medium">To</span>
                        <input
                          value={clipEnd}
                          onChange={e => setClipEnd(e.target.value)}
                          placeholder="1:30"
                          className="w-20 bg-background border border-border rounded-lg px-2.5 py-1.5 text-sm text-foreground font-mono text-center focus:outline-none focus:border-primary/50"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground flex-1">MM:SS format (e.g. 0:30 → 2:00)</p>
                      {clipStart.trim() && clipEnd.trim() && (
                        <button
                          onClick={saveClip}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 rounded-lg text-xs font-semibold hover:bg-yellow-500/20 transition-colors"
                        >
                          <Save className="w-3 h-3" /> Save Clip
                        </button>
                      )}
                    </div>
                    {/* Saved clips list */}
                    {savedClips.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80">Saved Clips</p>
                        {savedClips.map(c => (
                          <div key={c.id} className="flex items-center gap-2 bg-muted/30 border border-border rounded-lg px-3 py-2">
                            <Scissors className="w-3 h-3 text-muted-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground truncate flex-1">{c.videoTitle}</span>
                            <span className="text-xs font-mono text-foreground">{c.start} → {c.end}</span>
                            <button
                              onClick={() => loadClip(c)}
                              className="text-[11px] text-primary font-semibold hover:underline px-1"
                            >Load</button>
                            <button
                              onClick={() => deleteClip(c.id)}
                              className="text-muted-foreground hover:text-red-400 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Main shadow layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Left column: video + recorder */}
                <div className="lg:col-span-2 space-y-4">

                  {/* ── Video Player ── */}
                  {shadowYtId ? (
                    <div className="rounded-xl overflow-hidden border border-border bg-black aspect-video">
                      <iframe
                        key={`${shadowYtId}-${clipMode}-${clipStart}-${clipEnd}`}
                        src={(() => {
                          const p = new URLSearchParams({ rel: "0", modestbranding: "1" });
                          if (clipMode === "clip") {
                            const s = parseTimestamp(clipStart);
                            const e = parseTimestamp(clipEnd);
                            if (s > 0) p.set("start", String(s));
                            if (e > s) p.set("end", String(e));
                          }
                          return `https://www.youtube.com/embed/${shadowYtId}?${p.toString()}`;
                        })()}
                        title={selectedShadow?.title ?? "Shadow video"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-border bg-card aspect-video flex items-center justify-center">
                      <p className="text-muted-foreground text-sm">
                        Video not embeddable —{" "}
                        <a href={selectedShadow?.url ?? "#"} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          open directly
                        </a>
                      </p>
                    </div>
                  )}

                  {selectedShadow && (
                    <div className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-2">
                      <Film className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <p className="text-sm font-medium text-foreground truncate">{selectedShadow.title}</p>
                      {clipMode === "clip" && (clipStart || clipEnd) && (
                        <span className="ml-auto shrink-0 text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 font-mono">
                          {clipStart || "0:00"} → {clipEnd || "end"}
                        </span>
                      )}
                    </div>
                  )}

                  {/* ── Record Yourself ── */}
                  <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-primary" />
                      <h4 className="text-sm font-semibold text-foreground">Record Yourself</h4>
                      <span className="ml-auto text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80 bg-muted/50 px-2 py-0.5 rounded-full">Live Camera</span>
                    </div>

                    {/* Idle state */}
                    {!isRecording && !recordedUrl && (
                      <div className="flex flex-col items-center justify-center py-10 bg-muted/20 rounded-xl border border-dashed border-border gap-4">
                        <div className="h-16 w-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <Video className="w-7 h-7 text-primary" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-foreground">Shadow yourself on camera</p>
                          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                            Record your delivery alongside the model video to compare pacing, tone, and body language.
                          </p>
                        </div>
                        <button
                          onClick={startRecording}
                          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
                        >
                          <Video className="w-4 h-4" /> Start Recording
                        </button>
                      </div>
                    )}

                    {/* Live recording */}
                    {isRecording && (
                      <div className="space-y-3">
                        <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
                          <video
                            ref={cameraPreviewRef}
                            autoPlay
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                          {/* Recording badge */}
                          <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5">
                            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                            <span className="text-xs font-bold text-white tabular-nums">{formatDuration(recordingSeconds)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between px-1">
                          <p className="text-xs text-muted-foreground">Recording in progress — shadow the video above while you record.</p>
                          <button
                            onClick={stopRecording}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors"
                          >
                            <Square className="w-3.5 h-3.5 fill-white" /> Stop
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Playback state */}
                    {recordedUrl && !isRecording && (
                      <div className="space-y-3">
                        <div className="rounded-xl overflow-hidden bg-black aspect-video">
                          <video
                            src={recordedUrl}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs text-muted-foreground flex-1">Play back your recording and compare to the original above.</p>
                          <button
                            onClick={discardRecording}
                            className="flex items-center gap-2 px-3 py-2 bg-muted/50 border border-border text-muted-foreground rounded-xl text-xs font-semibold hover:text-foreground transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Re-record
                          </button>
                          <a
                            href={recordedUrl}
                            download="shadow-recording.webm"
                            className="flex items-center gap-2 px-3 py-2 bg-primary/10 border border-primary/20 text-primary rounded-xl text-xs font-semibold hover:bg-primary/20 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Speed tip */}
                  <div className="flex items-start gap-3 bg-muted/40 border border-border rounded-xl p-4">
                    <Info className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">Speed Control Tip</p>
                      <p className="text-xs text-muted-foreground">
                        Use the <span className="font-mono bg-muted px-1 rounded">⚙</span> settings icon on the video player to reduce speed to <strong>0.75×</strong> or <strong>0.5×</strong> when learning a new pattern. Gradually increase as it becomes natural.
                      </p>
                    </div>
                  </div>

                  {/* ── Shadow History ── */}
                  {shadowHistory.length > 0 && (
                    <div className="bg-card border border-border rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <History className="w-4 h-4 text-muted-foreground" />
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Shadow History</h4>
                        </div>
                        <span className="text-[11px] text-muted-foreground/80">{shadowHistory.length} session{shadowHistory.length !== 1 ? "s" : ""}</span>
                      </div>
                      <div className="space-y-2">
                        {shadowHistory.map(r => (
                          <div key={r.id} className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-3 py-2.5 group">
                            <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                              <Video className="w-3 h-3 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{r.videoTitle}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Clock className="w-2.5 h-2.5 text-muted-foreground/80" />
                                <span className="text-[11px] text-muted-foreground">{formatDuration(r.duration)}</span>
                                {r.clipStart && r.clipEnd && (
                                  <>
                                    <span className="text-muted-foreground/80">·</span>
                                    <span className="text-[11px] font-mono text-muted-foreground">{r.clipStart}→{r.clipEnd}</span>
                                  </>
                                )}
                                <span className="text-muted-foreground/80">·</span>
                                <span className="text-[11px] text-muted-foreground/80">
                                  {new Date(r.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => deleteHistoryRecord(r.id)}
                              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition-all"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right column: patterns sidebar */}
                <div className="space-y-3">
                  <div className="bg-card border border-border rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                      Patterns to Watch For
                    </h4>
                    {profile.patterns.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No patterns yet — add some in the Patterns tab</p>
                    ) : (
                      <div className="space-y-3">
                        {profile.patterns.slice(0, 6).map(p => {
                          const color = TYPE_COLORS[p.type] ?? TYPE_COLORS.pattern;
                          return (
                            <div key={p.id} className="p-3 bg-muted/40 rounded-lg border border-border">
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className={cn("text-[11px] font-bold px-1.5 py-0.5 rounded-full border uppercase tracking-wide", color)}>
                                  {p.type.replace("_", " ")}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-foreground mb-1">{p.name}</p>
                              <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">{p.content}</p>
                            </div>
                          );
                        })}
                        {profile.patterns.length > 6 && (
                          <button
                            onClick={() => setActiveTab("Assets")}
                            className="text-xs text-primary hover:underline"
                          >
                            +{profile.patterns.length - 6} more patterns →
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Shadow guide */}
                  <div className="bg-card border border-border rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">How to Shadow</h4>
                    <div className="space-y-3">
                      {[
                        { step: "1", label: "Set a clip range", desc: "Use Custom Clip above to pick a 30–60 second segment to focus on." },
                        { step: "2", label: "Watch without shadowing", desc: "Let it play once. Observe pace, pauses, and emphasis." },
                        { step: "3", label: "Shadow along", desc: "Replay and speak simultaneously. Match rhythm, not just words." },
                        { step: "4", label: "Record yourself", desc: "Hit Record below. Compare your delivery to the original." },
                        { step: "5", label: "Steal a pattern", desc: "Pick one technique from the sidebar. Use it in your own sentence." },
                      ].map(item => (
                        <div key={item.step} className="flex gap-3">
                          <div className="h-5 w-5 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-[11px] font-bold text-primary mt-0.5">{item.step}</div>
                          <div>
                            <p className="text-xs font-semibold text-foreground">{item.label}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Shadow challenge card */}
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-3.5 h-3.5 text-primary" />
                      <p className="text-xs font-semibold text-primary">Shadow Challenge</p>
                    </div>
                    <p className="text-xs text-foreground/80 leading-relaxed">
                      After 3 rounds of shadowing, close the video and deliver the same passage from memory — focusing only on the <em>feeling</em>, not the exact words.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Practice Tab — Voice Partner ──────────────────────────────────── */}
      {activeTab === "Practice" && (
        <div className="space-y-5">
          {practicePhase === "pick" ? (
            <>
              {/* Header */}
              <div className="bg-gradient-to-br from-primary/5 to-yellow-500/5 border border-primary/20 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Mic className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-foreground">Voice Partner</h3>
                  <span className="ml-auto text-[11px] font-bold uppercase tracking-widest text-primary/70 bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">Voice</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {profile.name} becomes your AI conversation partner. Pick a real-world scenario below — they'll speak first, you respond with your voice.
                </p>
              </div>

              {/* Scenario grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRACTICE_SCENARIOS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => startPracticeSession(s)}
                    className="flex items-start gap-3 p-4 bg-card border border-border rounded-xl hover:border-primary/40 hover:bg-primary/5 transition-all text-left group"
                  >
                    <span className="text-2xl leading-none mt-0.5">{s.emoji}</span>
                    <div>
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{s.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Past sessions */}
              {practiceSessions.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Continue a Session</h4>
                  <div className="space-y-2">
                    {practiceSessions.map(s => (
                      <div key={s.id} className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-3 py-2.5 group">
                        <span className="text-lg shrink-0">{s.scenarioEmoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-foreground">{s.scenarioLabel}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {s.messages.length} message{s.messages.length !== 1 ? "s" : ""} · {new Date(s.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        <button
                          onClick={() => resumeSession(s)}
                          className="text-[11px] font-semibold text-primary hover:underline px-2"
                        >
                          Resume →
                        </button>
                        <button
                          onClick={() => deleteSession(s.id)}
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition-all"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Voice picker */}
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Volume2 className="w-4 h-4 text-muted-foreground" />
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Voice</h4>
                  {selectedVoiceName && (
                    <span className="ml-auto text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">Custom</span>
                  )}
                </div>
                {voices.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">Loading voices…</p>
                ) : (
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedVoiceName}
                      onChange={e => selectVoice(e.target.value)}
                      className="flex-1 min-w-0 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50 truncate"
                    >
                      <option value="">Auto-detect (based on communicator gender)</option>
                      {voices.map(v => (
                        <option key={v.name} value={v.name}>{v.name} — {v.lang}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        const name = selectedVoiceName || (pickVoice(detectGender())?.name ?? "");
                        if (name) previewVoice(name);
                      }}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-muted/50 border border-border rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Play className="w-3 h-3" /> Preview
                    </button>
                  </div>
                )}
              </div>

              {/* Tip */}
              <div className="flex items-start gap-3 bg-muted/40 border border-border rounded-xl p-4">
                <Info className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">How it works:</strong> Choose a scenario. {profile.name} will speak first to open the scene. Tap the mic to respond — your speech is transcribed and sent as your turn. Works best in Chrome or Edge.
                </p>
              </div>
            </>
          ) : (
            /* ── Active session ── */
            <div className="space-y-4">
              {/* Session header */}
              <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                    {profile.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{profile.name}</p>
                    <p className="text-xs text-muted-foreground">{practiceScenario?.emoji} {practiceScenario?.label}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{Math.ceil(practiceHistory.length / 2)} turn{Math.ceil(practiceHistory.length / 2) !== 1 ? "s" : ""}</span>
                  <button
                    onClick={endPracticeSession}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/50 border border-border text-muted-foreground rounded-lg text-xs font-semibold hover:text-foreground hover:border-primary/30 transition-colors"
                  >
                    <X className="w-3 h-3" /> End
                  </button>
                </div>
              </div>

              {/* Conversation */}
              <div className="h-80 overflow-y-auto bg-muted/20 border border-border rounded-xl p-4 space-y-3">
                {/* Opening loader */}
                {practiceLoading && practiceHistory.length === 0 && (
                  <div className="flex justify-start">
                    <div className="flex items-end gap-2 max-w-[80%]">
                      <div className="h-6 w-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                        {profile.name.charAt(0)}
                      </div>
                      <div className="bg-card border border-border rounded-xl rounded-bl-sm px-4 py-3">
                        <div className="flex gap-1.5 items-center">
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:300ms]" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages */}
                {practiceHistory.map(msg => (
                  <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                    {msg.role === "model" ? (
                      <div className="flex items-end gap-2 max-w-[82%]">
                        <div className="h-6 w-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                          {profile.name.charAt(0)}
                        </div>
                        <div className="bg-card border border-border rounded-xl rounded-bl-sm px-4 py-2.5">
                          <p className="text-sm text-foreground leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-end gap-2 max-w-[82%]">
                        <div className="bg-primary/10 border border-primary/20 rounded-xl rounded-br-sm px-4 py-2.5">
                          <p className="text-sm text-foreground leading-relaxed">{msg.text}</p>
                        </div>
                        <div className="h-6 w-6 rounded-full bg-muted border border-border flex items-center justify-center text-[11px] font-bold text-muted-foreground shrink-0">
                          U
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Reply loader */}
                {practiceLoading && practiceHistory.length > 0 && (
                  <div className="flex justify-start">
                    <div className="flex items-end gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                        {profile.name.charAt(0)}
                      </div>
                      <div className="bg-card border border-border rounded-xl rounded-bl-sm px-4 py-3">
                        <div className="flex gap-1.5 items-center">
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:300ms]" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={convEndRef} />
              </div>

              {/* Controls */}
              <div className="bg-card border border-border rounded-xl p-5">
                {/* Status line */}
                <div className="flex items-center justify-center gap-2 mb-4 h-5">
                  {practiceListening && (
                    <>
                      <span className="h-2 w-2 rounded-full bg-red-400 animate-pulse" />
                      <span className="text-sm text-red-400 font-medium">Listening…</span>
                    </>
                  )}
                  {practiceSpeaking && !practiceListening && (
                    <>
                      <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                      <span className="text-sm text-primary font-medium">{profile.name} is speaking…</span>
                    </>
                  )}
                  {practiceLoading && !practiceListening && !practiceSpeaking && (
                    <span className="text-sm text-muted-foreground">Thinking…</span>
                  )}
                  {!practiceListening && !practiceSpeaking && !practiceLoading && (
                    <span className="text-sm text-muted-foreground">Tap the mic to speak your turn</span>
                  )}
                </div>

                {/* Live transcript preview */}
                {practiceTranscript && (
                  <div className="mb-4 px-4 py-2.5 bg-muted/30 border border-border rounded-lg text-sm text-foreground/70 italic text-center min-h-[2.5rem]">
                    "{practiceTranscript}"
                  </div>
                )}

                {/* Mic button row */}
                <div className="flex items-center justify-center gap-5">
                  {practiceSpeaking && (
                    <button
                      onClick={() => { window.speechSynthesis.cancel(); setPracticeSpeaking(false); }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-muted/50 border border-border text-muted-foreground rounded-xl text-xs font-semibold hover:text-foreground transition-colors"
                    >
                      <Square className="w-3 h-3 fill-current" /> Stop
                    </button>
                  )}
                  <button
                    onClick={practiceListening ? stopListening : startListening}
                    disabled={practiceLoading || practiceSpeaking}
                    className={cn(
                      "relative h-16 w-16 rounded-full flex items-center justify-center transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed",
                      practiceListening
                        ? "bg-red-500 hover:bg-red-600 scale-110"
                        : "bg-primary hover:bg-primary/90"
                    )}
                  >
                    {practiceListening
                      ? <MicOff className="w-6 h-6 text-white" />
                      : <Mic className="w-6 h-6 text-white" />
                    }
                    {practiceListening && (
                      <span className="absolute inset-0 rounded-full bg-red-500/30 animate-ping" />
                    )}
                  </button>
                </div>
                <p className="text-center text-[11px] text-muted-foreground/80 mt-3">
                  {practiceListening ? "Tap mic again to send" : "Tap to start speaking"}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
