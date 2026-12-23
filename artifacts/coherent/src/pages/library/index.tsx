import { PageHeader } from "@/components/layout/page-header";
import { apiFetch, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import {
  BookOpen, Video, Mic, FileText, Search, Plus, X, Check,
  ChevronRight, Play, Clock, Telescope, Pencil,
  Trash2, BookMarked, LayoutGrid, List, Zap,
  Upload, Link2, Loader2, MoreHorizontal, Archive,
  RotateCcw, Copy, FolderInput, AlertTriangle, Hash, Info,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ResourceViewerModal, type Resource as ViewerResource } from "./ResourceViewerModal";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProgressStatus = "not_started" | "in_progress" | "completed";
type ResourceType = "video" | "audio" | "text" | "document";

type Category = {
  id: number; name: string; slug: string; groupName: string; icon: string; isDefault: boolean;
};

type Resource = {
  id: number; title: string; type: ResourceType; categoryId: number | null;
  tags: string[]; source: string; url: string | null; description: string;
  progressStatus: ProgressStatus; progressPosition: number;
  lastStudiedAt: string | null; observatorySessionId: number | null;
  notes: string; createdAt: string; updatedAt: string;
  transcript?: string | null;
  isArchived: boolean; archivedAt: string | null;
  minedCount: number;
};

type Stats = {
  total: number; inProgress: number; completed: number; archived: number;
  recentlyStudied: Resource[];
};

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<ResourceType, { label: string; icon: React.ComponentType<{ className?: string }>; color: string; dot: string }> = {
  video:    { label: "Video",    icon: Video,    color: "text-red-400 bg-red-500/10 border-red-500/20",       dot: "bg-red-400" },
  audio:    { label: "Audio",    icon: Mic,      color: "text-purple-400 bg-purple-500/10 border-purple-500/20", dot: "bg-purple-400" },
  text:     { label: "Text",     icon: FileText, color: "text-blue-400 bg-blue-500/10 border-blue-500/20",    dot: "bg-blue-400" },
  document: { label: "Document", icon: BookOpen, color: "text-teal-400 bg-teal-500/10 border-teal-500/20",    dot: "bg-teal-400" },
};

const PROGRESS_CONFIG: Record<ProgressStatus, { label: string; color: string; bar: string }> = {
  not_started: { label: "Not Started", color: "text-muted-foreground",  bar: "bg-muted" },
  in_progress:  { label: "In Progress", color: "text-yellow-400",        bar: "bg-yellow-400" },
  completed:    { label: "Completed",   color: "text-green-400",         bar: "bg-green-400" },
};

const RESOURCE_TYPES: Array<{ id: ResourceType | "all"; label: string }> = [
  { id: "all",      label: "All Types" },
  { id: "video",    label: "Video" },
  { id: "audio",    label: "Audio" },
  { id: "text",     label: "Text" },
  { id: "document", label: "Document" },
];

const SHELF_ICONS = ["📁","📚","🎯","🌟","💡","🎤","🧠","❤️","✝️","🌱","🤝","🏡","🎓","💼","🚀","📖","⚖️","🕊️","💬","📈","🌍","⭐","🎨","🧩","🔥","💎"];

function timeAgo(d: string) {
  const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── Resource Card ────────────────────────────────────────────────────────────

function ResourceCard({
  resource, categoryName,
  onStudy, onOpen, onEdit, onDelete, onArchive, onRestore, onDuplicate, onMove, onStatusChange,
}: {
  resource: Resource;
  categoryName: string;
  onStudy: (r: Resource) => void;
  onOpen: (r: Resource) => void;
  onEdit: (r: Resource) => void;
  onDelete: (r: Resource) => void;
  onArchive: (r: Resource) => void;
  onRestore: (r: Resource) => void;
  onDuplicate: (r: Resource) => void;
  onMove: (r: Resource) => void;
  onStatusChange: (id: number, status: ProgressStatus) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const cfg = TYPE_CONFIG[resource.type];
  const prog = PROGRESS_CONFIG[resource.progressStatus];
  const Icon = cfg.icon;
  const hasTranscript = !!(resource.transcript);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function handle(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [menuOpen]);

  return (
    <div className={cn(
      "group relative border rounded-xl p-4 transition-all duration-200 flex flex-col gap-3",
      "bg-card hover:shadow-lg hover:shadow-black/20",
      resource.isArchived
        ? "border-border/40 opacity-80"
        : "border-border hover:border-[#FF4D2E]/30"
    )}>
      {/* Header */}
      <div className="flex items-start gap-3">
        {/* Type icon */}
        <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border", cfg.color)}>
          <Icon className="w-4 h-4" />
        </div>

        {/* Title + source */}
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-foreground text-sm leading-tight line-clamp-2 group-hover:text-[#FF4D2E] transition-colors">
            {resource.title}
          </h4>
          {resource.source && (
            <p className="text-[11px] text-muted-foreground/70 mt-0.5 truncate">{resource.source}</p>
          )}
        </div>

        {/* 3-dot menu */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            onClick={() => setMenuOpen(m => !m)}
            className={cn(
              "h-7 w-7 rounded-lg flex items-center justify-center transition-all",
              menuOpen
                ? "bg-[#FF4D2E]/10 text-[#FF4D2E]"
                : "opacity-0 group-hover:opacity-100 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-8 z-30 rounded-xl shadow-2xl w-44 py-1.5 animate-in slide-in-from-top-1 duration-100"
              style={{ background: "#1A1A1A", border: "1px solid rgba(255,77,46,0.2)", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>

              <button onClick={() => { onEdit(resource); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors text-foreground">
                <Pencil className="w-3.5 h-3.5 text-muted-foreground" /> Edit Resource
              </button>

              <button onClick={() => { onDuplicate(resource); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors text-foreground">
                <Copy className="w-3.5 h-3.5 text-muted-foreground" /> Duplicate
              </button>

              <button onClick={() => { onMove(resource); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors text-foreground">
                <FolderInput className="w-3.5 h-3.5 text-muted-foreground" /> Move to Shelf
              </button>

              {/* Status sub-items */}
              <div className="border-t my-1" style={{ borderColor: "rgba(255,255,255,0.07)" }} />
              {(["not_started","in_progress","completed"] as ProgressStatus[]).map(s => (
                <button key={s} onClick={() => { onStatusChange(resource.id, s); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-1.5 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors">
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", PROGRESS_CONFIG[s].bar)} />
                  <span className={resource.progressStatus === s ? "text-[#FF4D2E] font-semibold" : "text-muted-foreground/80"}>
                    {PROGRESS_CONFIG[s].label}
                  </span>
                  {resource.progressStatus === s && <Check className="w-3 h-3 text-[#FF4D2E] ml-auto" />}
                </button>
              ))}

              <div className="border-t my-1" style={{ borderColor: "rgba(255,255,255,0.07)" }} />
              {resource.isArchived ? (
                <button onClick={() => { onRestore(resource); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors text-green-400">
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
              ) : (
                <button onClick={() => { onArchive(resource); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-white/5 transition-colors text-yellow-400">
                  <Archive className="w-3.5 h-3.5" /> Archive
                </button>
              )}

              <button onClick={() => { onDelete(resource); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs flex items-center gap-2.5 hover:bg-red-500/10 transition-colors text-red-400">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5">
        {/* Type pill */}
        <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide", cfg.color)}>
          <Icon className="w-2.5 h-2.5" /> {cfg.label}
        </span>

        {/* Mined count */}
        {resource.minedCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide text-[#FF4D2E] bg-[#FF4D2E]/10 border-[#FF4D2E]/25">
            <Zap className="w-2.5 h-2.5" /> {resource.minedCount} mined
          </span>
        )}

        {/* Transcript badge */}
        {hasTranscript && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide text-blue-400 bg-blue-500/10 border-blue-500/20">
            <Hash className="w-2.5 h-2.5" /> Transcript
          </span>
        )}

        {/* Archived badge */}
        {resource.isArchived && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wide text-yellow-400 bg-yellow-500/10 border-yellow-500/20">
            <Archive className="w-2.5 h-2.5" /> Archived
          </span>
        )}
      </div>

      {/* Description */}
      {resource.description && (
        <p className="text-[11px] text-muted-foreground/70 leading-relaxed line-clamp-2">{resource.description}</p>
      )}

      {/* Tags */}
      {resource.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {resource.tags.slice(0, 3).map(t => (
            <span key={t} className="text-[11px] bg-muted/50 text-muted-foreground/70 px-2 py-0.5 rounded-full border border-border/60">{t}</span>
          ))}
          {resource.tags.length > 3 && (
            <span className="text-[11px] text-muted-foreground/80">+{resource.tags.length - 3}</span>
          )}
        </div>
      )}

      {/* Progress */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 bg-muted/40 rounded-full overflow-hidden">
          <div className={cn("h-full rounded-full transition-all", prog.bar)} style={{
            width: resource.progressStatus === "completed" ? "100%" : resource.progressStatus === "in_progress" ? `${Math.max(5, resource.progressPosition)}%` : "0%",
          }} />
        </div>
        <span className={cn("text-[11px] font-bold shrink-0 uppercase tracking-wide", prog.color)}>{prog.label}</span>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-border/50 gap-2">
        <div className="text-[11px] text-muted-foreground/80 flex items-center gap-1 truncate">
          {resource.lastStudiedAt ? (
            <><Clock className="w-3 h-3 shrink-0" /> {timeAgo(resource.lastStudiedAt)}</>
          ) : (
            <span className="italic">Not studied yet</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {resource.isArchived ? (
            <button
              onClick={() => onRestore(resource)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-green-400 bg-green-500/10 border border-green-500/20 hover:bg-green-500/20"
            >
              <RotateCcw className="w-3 h-3" /> Restore
            </button>
          ) : (
            <>
              <button
                onClick={() => onOpen(resource)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                style={{ color: "#FF4D2E", background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.25)" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,77,46,0.15)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,77,46,0.08)"; }}
              >
                <Zap className="w-3 h-3" /> Open
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Add Resource Modal ───────────────────────────────────────────────────────

function AddResourceModal({
  categories: initialCategories, onClose, onSave,
}: {
  categories: Category[];
  onClose: () => void;
  onSave: (r: Resource, newCategory?: Category) => void;
}) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [form, setForm] = useState({
    title: "", type: "video" as ResourceType, categoryId: "" as string,
    source: "", url: "", description: "", tags: "",
  });
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState(initialCategories);

  const [contentMode, setContentMode] = useState<"link" | "upload" | "paste">("link");
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [showNewShelf, setShowNewShelf] = useState(false);
  const [newShelfName, setNewShelfName] = useState("");
  const [newShelfIcon, setNewShelfIcon] = useState("📁");
  const [newShelfGroup, setNewShelfGroup] = useState("Custom");
  const [creatingShelf, setCreatingShelf] = useState(false);

  function detectTypeFromUrl(url: string): ResourceType {
    if (/youtube|vimeo|youtu\.be|\.mp4|\.mov/i.test(url)) return "video";
    if (/spotify|podcast|\.mp3|\.m4a|soundcloud/i.test(url)) return "audio";
    if (/\.pdf|\.docx|\.doc/i.test(url)) return "document";
    return form.type;
  }

  function detectTypeFromFile(file: File): ResourceType {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (["mp4","mov","avi","webm","mkv"].includes(ext)) return "video";
    if (["mp3","m4a","ogg","wav","aac","flac"].includes(ext)) return "audio";
    if (["pdf","doc","docx","epub"].includes(ext)) return "document";
    return "text";
  }

  function handleFileSelect(file: File) {
    setUploadedFile(file);
    const t = detectTypeFromFile(file);
    if (!form.title) setForm(f => ({ ...f, type: t, title: file.name.replace(/\.[^.]+$/, "") }));
    else setForm(f => ({ ...f, type: t }));
  }

  async function createShelf() {
    if (!newShelfName.trim()) return;
    setCreatingShelf(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/categories`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newShelfName.trim(), icon: newShelfIcon, groupName: newShelfGroup.trim() || "Custom" }),
      });
      const cat = await res.json() as Category;
      setCategories(cs => [...cs, cat]);
      setForm(f => ({ ...f, categoryId: String(cat.id) }));
      setNewShelfName("");
      setShowNewShelf(false);
    } finally { setCreatingShelf(false); }
  }

  async function submit() {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/resources`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(), type: form.type,
          categoryId: form.categoryId ? parseInt(form.categoryId, 10) : null,
          source: form.source.trim(),
          url: contentMode === "link" ? (form.url.trim() || null) : null,
          description: contentMode === "paste" ? form.description.trim() : "",
          tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
        }),
      });
      const data = await res.json() as Resource;
      if (contentMode === "upload" && uploadedFile) {
        const { id } = await uploadFile(uploadedFile);
        await postJson(`${BASE}/api/library/resources/${data.id}/upload`, { fileId: id });
      }
      const newCat = form.categoryId ? categories.find(c => c.id === parseInt(form.categoryId, 10)) : undefined;
      onSave(data, newCat);
      onClose();
    } finally { setSaving(false); }
  }

  const groupedCats = categories.reduce<Record<string, Category[]>>((acc, c) => { (acc[c.groupName] ??= []).push(c); return acc; }, {});
  const urlPlaceholder = form.type === "video" ? "YouTube, Vimeo URL…" : form.type === "audio" ? "Spotify, podcast, MP3 URL…" : "Any link…";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-lg shadow-2xl animate-in slide-in-from-bottom-4 duration-200 max-h-[94vh] flex flex-col rounded-2xl overflow-hidden"
        style={{ background: "#111", border: "1px solid rgba(255,77,46,0.2)" }}>

        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ background: "linear-gradient(135deg, rgba(255,77,46,0.1) 0%, transparent 70%)", borderBottom: "1px solid rgba(255,77,46,0.15)" }}>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,77,46,0.12)", border: "1px solid rgba(255,77,46,0.3)" }}>
              <BookMarked className="w-4.5 h-4.5 text-[#FF4D2E]" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-foreground">Add to Library</h2>
              <p className="text-[11px] text-muted-foreground/80">Save a resource to study and mine</p>
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Type */}
          <div className="grid grid-cols-4 gap-2">
            {(["video","audio","text","document"] as ResourceType[]).map(t => {
              const c = TYPE_CONFIG[t]; const Icon = c.icon;
              return (
                <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                  className={cn("flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-semibold transition-all",
                    form.type === t ? "border-[#FF4D2E]/50 text-[#FF4D2E]" : "border-border text-muted-foreground/80 hover:border-[#FF4D2E]/30")}
                  style={form.type === t ? { background: "rgba(255,77,46,0.08)" } : {}}>
                  <Icon className="w-4 h-4" />{c.label}
                </button>
              );
            })}
          </div>

          {/* Title */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1.5 block">Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder={`e.g. "How Great Leaders Inspire Action"`} autoFocus
              className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
              onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
            />
          </div>

          {/* Content section */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2 block">Content</label>
            <div className="flex items-center gap-1 p-1 rounded-xl mb-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              {([
                { id: "link",   icon: Link2,    label: "Paste Link" },
                { id: "upload", icon: Upload,   label: "Upload File" },
                { id: "paste",  icon: FileText, label: "Paste Text" },
              ] as const).map(m => (
                <button key={m.id} onClick={() => setContentMode(m.id)}
                  className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all",
                    contentMode === m.id ? "text-white shadow" : "text-muted-foreground/80 hover:text-muted-foreground")}
                  style={contentMode === m.id ? { background: "#FF4D2E" } : {}}>
                  <m.icon className="w-3.5 h-3.5" />{m.label}
                </button>
              ))}
            </div>

            {contentMode === "link" && (
              <div className="space-y-2">
                <input value={form.url}
                  onChange={e => { const v = e.target.value; setForm(f => ({ ...f, url: v, type: detectTypeFromUrl(v) })); }}
                  placeholder={urlPlaceholder}
                  className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                  onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
                  onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
                />
                <div className="flex flex-wrap gap-1.5">
                  {["youtube.com", "open.spotify.com", "vimeo.com", "ted.com"].map(s => (
                    <button key={s} type="button" onClick={() => setForm(f => ({ ...f, url: `https://${s}/` }))}
                      className="text-[11px] px-2 py-1 rounded-full text-muted-foreground/80 hover:text-[#FF4D2E] transition-colors"
                      style={{ border: "1px solid rgba(255,255,255,0.07)" }}>{s.split(".")[0]}</button>
                  ))}
                </div>
              </div>
            )}

            {contentMode === "upload" && (
              <>
                <div onClick={() => fileRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileSelect(f); }}
                  className="rounded-2xl p-8 text-center cursor-pointer transition-all"
                  style={{ background: dragOver ? "rgba(255,77,46,0.08)" : "rgba(255,255,255,0.02)", border: dragOver ? "2px dashed #FF4D2E" : "2px dashed rgba(255,255,255,0.1)" }}>
                  {uploadedFile ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.3)" }}>
                        <Check className="w-5 h-5 text-[#FF4D2E]" />
                      </div>
                      <p className="text-sm font-bold text-foreground">{uploadedFile.name}</p>
                      <p className="text-[11px] text-muted-foreground/80">{(uploadedFile.size / 1024).toFixed(0)} KB · Click to change</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.2)" }}>
                        <Upload className="w-6 h-6 text-[#FF4D2E]/60" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground/80">Drop your file here</p>
                        <p className="text-xs text-muted-foreground/80 mt-1">or click to browse</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-center">
                        {["PDF","DOCX","TXT","EPUB","MP3","MP4"].map(ext => (
                          <span key={ext} className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                            style={{ border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.35)" }}>{ext}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt,.epub,.md,.mp3,.mp4,.m4a,.ogg,.wav" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }} />
              </>
            )}

            {contentMode === "paste" && (
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Paste transcript, article, speech…" rows={5}
                className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none resize-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
                onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
              />
            )}
          </div>

          {/* Shelf */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2 block">Shelf</label>
            <div className="flex items-center gap-2">
              <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                className="flex-1 rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <option value="">No shelf selected…</option>
                {Object.entries(groupedCats).map(([group, cats]) => (
                  <optgroup key={group} label={group}>
                    {cats.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </optgroup>
                ))}
              </select>
              <button type="button" onClick={() => setShowNewShelf(s => !s)}
                className={cn("flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0",
                  showNewShelf ? "text-[#FF4D2E]" : "text-muted-foreground/80")}
                style={showNewShelf ? { background: "rgba(255,77,46,0.1)", border: "1px solid rgba(255,77,46,0.3)" } : { border: "1px solid rgba(255,255,255,0.08)" }}>
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {showNewShelf && (
              <div className="mt-2 rounded-xl p-4 space-y-3 animate-in slide-in-from-top-2"
                style={{ background: "rgba(255,77,46,0.04)", border: "1px solid rgba(255,77,46,0.2)" }}>
                <p className="text-[11px] font-black uppercase tracking-widest text-[#FF4D2E]/70">New Shelf</p>
                <div className="flex flex-wrap gap-1.5">
                  {SHELF_ICONS.map(em => (
                    <button key={em} type="button" onClick={() => setNewShelfIcon(em)}
                      className={cn("w-8 h-8 rounded-lg text-base flex items-center justify-center border transition-all",
                        newShelfIcon === em ? "border-[#FF4D2E]/50 bg-[#FF4D2E]/10" : "border-border hover:border-[#FF4D2E]/30")}>{em}</button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input value={newShelfName} onChange={e => setNewShelfName(e.target.value)} onKeyDown={e => e.key === "Enter" && createShelf()}
                    placeholder="Shelf name *" autoFocus
                    className="rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }} />
                  <input value={newShelfGroup} onChange={e => setNewShelfGroup(e.target.value)} placeholder="Group"
                    className="rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }} />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={createShelf} disabled={creatingShelf || !newShelfName.trim()}
                    className="flex-1 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50" style={{ background: "#FF4D2E" }}>
                    {creatingShelf ? "Creating…" : "Create & Select"}
                  </button>
                  <button type="button" onClick={() => setShowNewShelf(false)}
                    className="px-3 py-2 rounded-lg text-xs text-muted-foreground/80" style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Source + Tags */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1.5 block">Source</label>
              <input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} placeholder="YouTube, TED, Book…"
                className="w-full rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1.5 block">Tags</label>
              <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="leadership, mindset…"
                className="w-full rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
            </div>
          </div>
        </div>

        <div className="px-5 py-4 flex gap-2.5 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <button onClick={submit} disabled={saving || !form.title.trim()}
            className="flex-1 py-3 rounded-xl text-sm font-black text-white disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: saving ? "rgba(255,77,46,0.6)" : "#FF4D2E" }}>
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><BookMarked className="w-4 h-4" /> Add to Library</>}
          </button>
          <button onClick={onClose} className="px-5 py-3 rounded-xl text-sm font-semibold text-muted-foreground/80"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Resource Modal ──────────────────────────────────────────────────────

function EditResourceModal({
  resource, categories: initialCategories, onClose, onSave,
}: {
  resource: Resource;
  categories: Category[];
  onClose: () => void;
  onSave: (r: Resource) => void;
}) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [form, setForm] = useState({
    title: resource.title,
    type: resource.type,
    categoryId: resource.categoryId ? String(resource.categoryId) : "",
    source: resource.source,
    url: resource.url ?? "",
    description: resource.description,
    notes: resource.notes,
    tags: resource.tags.join(", "),
  });
  const [saving, setSaving] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const categories = initialCategories;

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const { id } = await uploadFile(file);
      await postJson(`${BASE}/api/library/resources/${resource.id}/upload`, { fileId: id });
      setUploadedFile(file);
    } finally { setUploading(false); }
  }

  async function submit() {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(), type: form.type,
          categoryId: form.categoryId ? parseInt(form.categoryId, 10) : null,
          source: form.source.trim(),
          url: form.url.trim() || null,
          description: form.description.trim(),
          notes: form.notes.trim(),
          tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
        }),
      });
      onSave(await res.json() as Resource);
      onClose();
    } finally { setSaving(false); }
  }

  const groupedCats = categories.reduce<Record<string, Category[]>>((acc, c) => { (acc[c.groupName] ??= []).push(c); return acc; }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-lg shadow-2xl animate-in slide-in-from-bottom-4 duration-200 max-h-[94vh] flex flex-col rounded-2xl overflow-hidden"
        style={{ background: "#111", border: "1px solid rgba(255,77,46,0.2)" }}>

        <div className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ background: "linear-gradient(135deg, rgba(255,77,46,0.1) 0%, transparent 70%)", borderBottom: "1px solid rgba(255,77,46,0.15)" }}>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,77,46,0.12)", border: "1px solid rgba(255,77,46,0.3)" }}>
              <Pencil className="w-4 h-4 text-[#FF4D2E]" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-foreground">Edit Resource</h2>
              <p className="text-[11px] text-muted-foreground/80 truncate max-w-[240px]">{resource.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Type */}
          <div className="grid grid-cols-4 gap-2">
            {(["video","audio","text","document"] as ResourceType[]).map(t => {
              const c = TYPE_CONFIG[t]; const Icon = c.icon;
              return (
                <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                  className={cn("flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-semibold transition-all",
                    form.type === t ? "border-[#FF4D2E]/50 text-[#FF4D2E]" : "border-border text-muted-foreground/80 hover:border-[#FF4D2E]/30")}
                  style={form.type === t ? { background: "rgba(255,77,46,0.08)" } : {}}>
                  <Icon className="w-4 h-4" />{c.label}
                </button>
              );
            })}
          </div>

          {/* Title */}
          <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Title *" autoFocus
            className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
            onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
          />

          {/* URL */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-1.5 block">Link / URL</label>
            <input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="YouTube, article, podcast URL…"
              className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              onFocus={e => { e.currentTarget.style.border = "1px solid rgba(255,77,46,0.4)"; }}
              onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; }}
            />
          </div>

          {/* File upload */}
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 mb-2 block">Replace Content File</label>
            <div onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              className="rounded-xl p-4 text-center cursor-pointer transition-all"
              style={{ background: dragOver ? "rgba(255,77,46,0.08)" : "rgba(255,255,255,0.02)", border: dragOver ? "2px dashed #FF4D2E" : "2px dashed rgba(255,255,255,0.1)" }}>
              {uploading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 text-[#FF4D2E] animate-spin" />
                  <span className="text-xs text-foreground/70">Extracting content…</span>
                </div>
              ) : uploadedFile ? (
                <div className="flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-[#FF4D2E]" />
                  <span className="text-xs text-foreground/80">{uploadedFile.name} uploaded</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-muted-foreground/80">
                  <Upload className="w-4 h-4" />
                  <span className="text-xs">Drop or click to replace file (PDF, DOCX, TXT, MP3…)</span>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt,.epub,.md,.mp3,.mp4,.m4a,.ogg,.wav" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          </div>

          {/* Shelf */}
          <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
            className="w-full rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <option value="">No shelf…</option>
            {Object.entries(groupedCats).map(([group, cats]) => (
              <optgroup key={group} label={group}>
                {cats.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </optgroup>
            ))}
          </select>

          {/* Source + Tags */}
          <div className="grid grid-cols-2 gap-3">
            <input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} placeholder="Source"
              className="w-full rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
            <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="Tags (comma sep.)"
              className="w-full rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
          </div>

          {/* Description */}
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Description or text content…" rows={3}
            className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none resize-none"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
          />

          {/* Notes */}
          <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            placeholder="Personal notes…" rows={2}
            className="w-full rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none resize-none"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
          />
        </div>

        <div className="px-5 py-4 flex gap-2.5 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <button onClick={submit} disabled={saving || !form.title.trim()}
            className="flex-1 py-3 rounded-xl text-sm font-black text-white disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: saving ? "rgba(255,77,46,0.6)" : "#FF4D2E" }}>
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save Changes</>}
          </button>
          <button onClick={onClose} className="px-5 py-3 rounded-xl text-sm font-semibold text-muted-foreground/80"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteConfirmModal({
  resource, onClose, onConfirm,
}: {
  resource: Resource;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function confirm() {
    setLoading(true);
    try { await Promise.resolve(); onConfirm(); onClose(); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-150 rounded-2xl overflow-hidden"
        style={{ background: "#111", border: "1px solid rgba(239,68,68,0.3)" }}>

        <div className="p-6 space-y-5">
          {/* Warning icon */}
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">Delete Permanently?</h2>
              <p className="text-xs text-muted-foreground/70 mt-0.5">This cannot be undone.</p>
            </div>
          </div>

          {/* Resource preview */}
          <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border", TYPE_CONFIG[resource.type].color)}>
              {(() => { const Icon = TYPE_CONFIG[resource.type].icon; return <Icon className="w-4 h-4" />; })()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{resource.title}</p>
              {resource.source && <p className="text-[11px] text-muted-foreground/80 truncate">{resource.source}</p>}
            </div>
          </div>

          {/* Warning list */}
          <div className="rounded-xl p-4 space-y-2" style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.15)" }}>
            <p className="text-[11px] font-black uppercase tracking-widest text-red-400/70 flex items-center gap-1.5">
              <Info className="w-3 h-3" /> This will permanently remove:
            </p>
            {[
              "Uploaded files and content",
              resource.minedCount > 0 ? `${resource.minedCount} mined vault items` : null,
              resource.transcript ? "Generated transcript" : null,
              "All highlights and notes",
              "Practice history",
            ].filter(Boolean).map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground/70">
                <span className="w-1 h-1 rounded-full bg-red-400/60 shrink-0" />
                {item}
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground/80 text-center italic">
            Tip: Consider archiving instead to preserve your work.
          </p>
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-semibold text-foreground transition-colors"
            style={{ border: "1px solid rgba(255,255,255,0.12)" }}>
            Cancel
          </button>
          <button onClick={confirm} disabled={loading}
            className="flex-1 py-3 rounded-xl text-sm font-black text-white bg-red-500 hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Move Shelf Modal ─────────────────────────────────────────────────────────

function MoveShelfModal({
  resource, categories, onClose, onSave,
}: {
  resource: Resource;
  categories: Category[];
  onClose: () => void;
  onSave: (updated: Resource) => void;
}) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [selectedId, setSelectedId] = useState<string>(resource.categoryId ? String(resource.categoryId) : "");
  const [saving, setSaving] = useState(false);

  const groupedCats = categories.reduce<Record<string, Category[]>>((acc, c) => { (acc[c.groupName] ??= []).push(c); return acc; }, {});

  async function submit() {
    setSaving(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/move`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: selectedId ? parseInt(selectedId, 10) : null }),
      });
      onSave(await res.json() as Resource);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-150 rounded-2xl overflow-hidden"
        style={{ background: "#111", border: "1px solid rgba(255,77,46,0.2)" }}>

        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex items-center gap-3">
            <FolderInput className="w-5 h-5 text-[#FF4D2E]" />
            <div>
              <h2 className="font-bold text-sm text-foreground">Move to Shelf</h2>
              <p className="text-[11px] text-muted-foreground/80 truncate max-w-[200px]">{resource.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
          {/* None */}
          <button
            onClick={() => setSelectedId("")}
            className={cn("w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2.5 transition-all",
              selectedId === "" ? "text-[#FF4D2E]" : "text-muted-foreground/70 hover:text-foreground")}
            style={selectedId === "" ? { background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.25)" } : { border: "1px solid transparent" }}>
            <span className="text-base">📄</span> No shelf
            {selectedId === "" && <Check className="w-3.5 h-3.5 ml-auto" />}
          </button>

          {Object.entries(groupedCats).map(([group, cats]) => (
            <div key={group}>
              <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/80 px-3 py-1">{group}</p>
              {cats.map(cat => (
                <button key={cat.id}
                  onClick={() => setSelectedId(String(cat.id))}
                  className={cn("w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center gap-2.5 transition-all",
                    selectedId === String(cat.id) ? "text-[#FF4D2E]" : "text-muted-foreground/70 hover:text-foreground")}
                  style={selectedId === String(cat.id) ? { background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.25)" } : { border: "1px solid transparent" }}>
                  <span className="text-base">{cat.icon}</span>
                  <span className="flex-1 truncate">{cat.name}</span>
                  {selectedId === String(cat.id) && <Check className="w-3.5 h-3.5 shrink-0" />}
                  {resource.categoryId === cat.id && selectedId !== String(cat.id) && (
                    <span className="text-[11px] text-muted-foreground/80">current</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="px-4 pb-4 flex gap-2">
          <button onClick={submit} disabled={saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-black text-white disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: "#FF4D2E" }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderInput className="w-4 h-4" />}
            {saving ? "Moving…" : "Move Resource"}
          </button>
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm text-muted-foreground/80"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Add Category Modal ───────────────────────────────────────────────────────

function AddCategoryModal({ onClose, onSave }: { onClose: () => void; onSave: (c: Category) => void }) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("📁");
  const [groupName, setGroupName] = useState("Custom");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/categories`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), icon, groupName }),
      });
      onSave(await res.json() as Category);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl animate-in slide-in-from-bottom-4 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-bold text-base">New Shelf</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SHELF_ICONS.map(em => (
              <button key={em} onClick={() => setIcon(em)}
                className={cn("text-xl w-9 h-9 rounded-lg flex items-center justify-center border transition-all", icon === em ? "border-primary bg-primary/10" : "border-border hover:border-primary/30")}
              >{em}</button>
            ))}
          </div>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Shelf name *"
            className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50" />
          <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Group name (e.g. Personal)"
            className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50" />
          <div className="flex gap-2 pt-1">
            <button onClick={submit} disabled={saving || !name.trim()}
              className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {saving ? "Creating..." : "Create Shelf"}
            </button>
            <button onClick={onClose} className="px-4 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Rename Category Modal ────────────────────────────────────────────────────

function RenameCategoryModal({ cat, onClose, onSave }: { cat: Category; onClose: () => void; onSave: (c: Category) => void }) {
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [name, setName] = useState(cat.name);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim() || name === cat.name) { onClose(); return; }
    setSaving(true);
    try {
      const res = await apiFetch(`${BASE}/api/library/categories/${cat.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      onSave(await res.json() as Category);
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-xs shadow-2xl animate-in slide-in-from-bottom-4 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-bold text-sm">Rename Shelf</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3">
          <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} autoFocus
            className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50" />
          <div className="flex gap-2">
            <button onClick={submit} disabled={saving || !name.trim()}
              className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {saving ? "Saving..." : "Rename"}
            </button>
            <button onClick={onClose} className="px-4 py-2 border border-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Shelf Section ────────────────────────────────────────────────────────────

function ShelfSection({
  category, resources,
  onStudy, onOpen, onEdit, onDelete, onArchive, onRestore, onDuplicate, onMove, onStatusChange, studyingId,
}: {
  category: Category;
  resources: Resource[];
  onStudy: (r: Resource) => void;
  onOpen: (r: Resource) => void;
  onEdit: (r: Resource) => void;
  onDelete: (r: Resource) => void;
  onArchive: (r: Resource) => void;
  onRestore: (r: Resource) => void;
  onDuplicate: (r: Resource) => void;
  onMove: (r: Resource) => void;
  onStatusChange: (id: number, status: ProgressStatus) => void;
  studyingId: number | null;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const _ = studyingId; // suppress unused warning

  return (
    <div>
      <button onClick={() => setCollapsed(c => !c)} className="flex items-center gap-2.5 mb-3 group hover:opacity-80 transition-opacity">
        <span className="text-xl">{category.icon}</span>
        <h3 className="font-bold text-foreground text-sm">{category.name}</h3>
        <span className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full border border-border">{resources.length}</span>
        <ChevronRight className={cn("w-3.5 h-3.5 text-muted-foreground transition-transform ml-1", !collapsed && "rotate-90")} />
      </button>
      {!collapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {resources.map(r => (
            <ResourceCard
              key={r.id} resource={r} categoryName={category.name}
              onStudy={onStudy} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete}
              onArchive={onArchive} onRestore={onRestore} onDuplicate={onDuplicate} onMove={onMove}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LibraryPage() {
  const [, navigate] = useLocation();
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

  const [categories, setCategories] = useState<Category[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [archivedResources, setArchivedResources] = useState<Resource[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, inProgress: 0, completed: 0, archived: 0, recentlyStudied: [] });
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [activeType, setActiveType] = useState<ResourceType | "all">("all");
  const [viewMode, setViewMode] = useState<"shelf" | "list">("shelf");
  const [showArchive, setShowArchive] = useState(false);

  const [showAddResource, setShowAddResource] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [renamingCategory, setRenamingCategory] = useState<Category | null>(null);
  const [studyingId, setStudyingId] = useState<number | null>(null);
  const [viewingResource, setViewingResource] = useState<Resource | null>(null);

  // New modal states
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [deletingResource, setDeletingResource] = useState<Resource | null>(null);
  const [movingResource, setMovingResource] = useState<Resource | null>(null);

  // ─── Data Loading ───────────────────────────────────────────────────────────

  async function loadAll() {
    setLoading(true);
    try {
      const [catsRes, resRes, statsRes] = await Promise.all([
        apiFetch(`${BASE}/api/library/categories`),
        apiFetch(`${BASE}/api/library/resources`),
        apiFetch(`${BASE}/api/library/stats`),
      ]);
      const [cats, res, statsData] = await Promise.all([
        catsRes.json() as Promise<Category[]>,
        resRes.json() as Promise<Resource[]>,
        statsRes.json() as Promise<Stats>,
      ]);
      setCategories(cats);
      setResources(res);
      setStats(statsData);
    } finally { setLoading(false); }
  }

  async function loadResources() {
    const params = new URLSearchParams();
    if (activeCategory) params.set("categoryId", String(activeCategory));
    if (activeType !== "all") params.set("type", activeType);
    if (searchQuery) params.set("q", searchQuery);
    const res = await apiFetch(`${BASE}/api/library/resources?${params}`);
    setResources(await res.json() as Resource[]);
  }

  async function loadArchived() {
    const res = await apiFetch(`${BASE}/api/library/resources?archived=true`);
    setArchivedResources(await res.json() as Resource[]);
  }

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { if (!loading) loadResources(); }, [activeCategory, activeType, searchQuery]);
  useEffect(() => { if (showArchive) loadArchived(); }, [showArchive]);

  // ─── Actions ────────────────────────────────────────────────────────────────

  async function handleStudy(resource: Resource) {
    setStudyingId(resource.id);
    try {
      const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/study`, { method: "POST" });
      const { sessionId } = await res.json() as { sessionId: number };
      navigate(`/observatory/${sessionId}`);
    } finally { setStudyingId(null); }
  }

  // Open resource inside Library (not Observatory) + auto-mark in_progress
  async function handleOpen(resource: Resource) {
    setViewingResource(resource);
    // Only update progress if it hasn't been started yet
    if (resource.progressStatus === "not_started") {
      try {
        const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progressStatus: "in_progress" }),
        });
        const updated = await res.json() as Resource;
        setResources(rs => rs.map(r => r.id === updated.id ? updated : r));
        setViewingResource(updated);
      } catch { /* non-critical, don't block modal open */ }
    } else {
      // Still update lastStudiedAt silently
      try {
        const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progressStatus: resource.progressStatus }),
        });
        const updated = await res.json() as Resource;
        setResources(rs => rs.map(r => r.id === updated.id ? updated : r));
      } catch { /* non-critical */ }
    }
  }

  async function handleDelete(resource: Resource) {
    await apiFetch(`${BASE}/api/library/resources/${resource.id}`, { method: "DELETE" });
    setResources(rs => rs.filter(r => r.id !== resource.id));
    setArchivedResources(rs => rs.filter(r => r.id !== resource.id));
    setStats(s => ({ ...s, total: s.total - 1 }));
  }

  async function handleArchive(resource: Resource) {
    const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/archive`, { method: "POST" });
    const updated = await res.json() as Resource;
    setResources(rs => rs.filter(r => r.id !== resource.id));
    setArchivedResources(rs => [updated, ...rs]);
    setStats(s => ({ ...s, total: s.total - 1, archived: s.archived + 1 }));
  }

  async function handleRestore(resource: Resource) {
    const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/restore`, { method: "POST" });
    const updated = await res.json() as Resource;
    setArchivedResources(rs => rs.filter(r => r.id !== resource.id));
    setResources(rs => [updated, ...rs]);
    setStats(s => ({ ...s, total: s.total + 1, archived: Math.max(0, s.archived - 1) }));
  }

  async function handleDuplicate(resource: Resource) {
    const res = await apiFetch(`${BASE}/api/library/resources/${resource.id}/duplicate`, { method: "POST" });
    const copy = await res.json() as Resource;
    setResources(rs => [copy, ...rs]);
    setStats(s => ({ ...s, total: s.total + 1 }));
  }

  async function handleStatusChange(id: number, status: ProgressStatus) {
    const res = await apiFetch(`${BASE}/api/library/resources/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progressStatus: status }),
    });
    const updated = await res.json() as Resource;
    setResources(rs => rs.map(r => r.id === id ? updated : r));
  }

  const handleEditSave = useCallback((updated: Resource) => {
    setResources(rs => rs.map(r => r.id === updated.id ? updated : r));
    setArchivedResources(rs => rs.map(r => r.id === updated.id ? updated : r));
  }, []);

  const handleMoveSave = useCallback((updated: Resource) => {
    setResources(rs => rs.map(r => r.id === updated.id ? updated : r));
  }, []);

  function getCategoryName(id: number | null) {
    if (!id) return "Uncategorized";
    return categories.find(c => c.id === id)?.name ?? "Unknown";
  }

  // ─── Derived ────────────────────────────────────────────────────────────────

  const groups = categories.reduce<Record<string, Category[]>>((acc, c) => { (acc[c.groupName] ??= []).push(c); return acc; }, {});
  const resourcesByCat = resources.reduce<Record<string, Resource[]>>((acc, r) => {
    const key = String(r.categoryId ?? "none"); (acc[key] ??= []).push(r); return acc;
  }, {});
  const shelvesToShow = activeCategory ? categories.filter(c => c.id === activeCategory) : categories;

  const commonShelfProps = {
    onStudy: (r: Resource) => handleStudy(r),
    onOpen: (r: Resource) => { void handleOpen(r); },
    onEdit: (r: Resource) => setEditingResource(r),
    onDelete: (r: Resource) => setDeletingResource(r),
    onArchive: handleArchive,
    onRestore: handleRestore,
    onDuplicate: handleDuplicate,
    onMove: (r: Resource) => setMovingResource(r),
    onStatusChange: handleStatusChange,
    studyingId,
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <PageHeader title="Library" description="Books, talks and articles to learn from. Read, highlight, and mine them for language you can use.">
        <button onClick={() => setShowAddResource(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm text-white"
          style={{ background: "#FF4D2E" }}>
          <Plus className="w-4 h-4" /> Add Resource
        </button>
      </PageHeader>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Resources", value: stats.total,      icon: BookOpen, color: "text-[#FF4D2E]",   bg: "bg-[#FF4D2E]/10" },
          { label: "In Progress",     value: stats.inProgress, icon: Play,     color: "text-yellow-400",  bg: "bg-yellow-500/10" },
          { label: "Completed",       value: stats.completed,  icon: Check,    color: "text-green-400",   bg: "bg-green-500/10" },
          { label: "Archived",        value: stats.archived,   icon: Archive,  color: "text-muted-foreground", bg: "bg-muted" },
        ].map(s => (
          <button key={s.label} onClick={() => { if (s.label === "Archived") setShowArchive(v => !v); }}
            className={cn(
              "bg-card border border-border rounded-xl p-4 flex items-center gap-3 text-left transition-all",
              s.label === "Archived" && "hover:border-[#FF4D2E]/30 cursor-pointer",
              showArchive && s.label === "Archived" && "border-[#FF4D2E]/40"
            )}>
            <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center", s.bg, s.color)}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <div className={cn("text-xl font-bold", s.color)}>{s.value}</div>
              <div className="text-[11px] text-muted-foreground uppercase tracking-widest">{s.label}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Continue Learning */}
      {!showArchive && stats.recentlyStudied.length > 0 && (
        <div className="border rounded-xl p-5" style={{ background: "linear-gradient(to right, rgba(255,77,46,0.05), rgba(255,199,44,0.03))", borderColor: "rgba(255,77,46,0.2)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-[#FF4D2E]" />
            <span className="text-sm font-semibold text-foreground">Continue Learning</span>
            <span className="text-xs text-muted-foreground">— pick up where you left off</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {stats.recentlyStudied.map(r => {
              const cfg = TYPE_CONFIG[r.type]; const Icon = cfg.icon;
              return (
                <button key={r.id} onClick={() => { void handleOpen(r); }}
                  className="flex items-start gap-3 bg-background/60 border border-border rounded-lg p-3 hover:border-[#FF4D2E]/40 transition-all text-left group">
                  <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border", cfg.color)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground line-clamp-1 group-hover:text-[#FF4D2E] transition-colors">{r.title}</p>
                    {r.lastStudiedAt && <p className="text-[11px] text-muted-foreground mt-0.5">{timeAgo(r.lastStudiedAt)}</p>}
                  </div>
                  <BookOpen className="w-3.5 h-3.5 text-[#FF4D2E] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Archive Banner */}
      {showArchive && (
        <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: "rgba(255,199,44,0.06)", border: "1px solid rgba(255,199,44,0.2)" }}>
          <Archive className="w-5 h-5 text-yellow-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Archive</p>
            <p className="text-xs text-muted-foreground/70">{stats.archived} archived resources — all intelligence preserved</p>
          </div>
          <button onClick={() => setShowArchive(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-foreground transition-colors"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <X className="w-3 h-3" /> Exit Archive
          </button>
        </div>
      )}

      {/* Search + Filters (only in non-archive mode) */}
      {!showArchive && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search resources…"
              className="w-full pl-9 pr-4 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50" />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {RESOURCE_TYPES.map(t => (
              <button key={t.id} onClick={() => setActiveType(t.id as ResourceType | "all")}
                className={cn("px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all",
                  activeType === t.id ? "text-white border-[#FF4D2E]" : "bg-card text-muted-foreground border-border hover:border-[#FF4D2E]/30")}
                style={activeType === t.id ? { background: "#FF4D2E" } : {}}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 bg-card border border-border rounded-xl p-1">
            <button onClick={() => setViewMode("shelf")} className={cn("px-2.5 py-1.5 rounded-lg transition-all", viewMode === "shelf" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode("list")} className={cn("px-2.5 py-1.5 rounded-lg transition-all", viewMode === "list" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content — Two Column Layout */}
      <div className="flex gap-6">
        {/* Left: Category Sidebar */}
        {!showArchive && (
          <div className="w-56 shrink-0 hidden lg:block">
            <div className="bg-card border border-border rounded-xl p-3 sticky top-4 space-y-1">
              <button onClick={() => setActiveCategory(null)}
                className={cn("w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                  activeCategory === null ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted")}>
                <BookOpen className="w-4 h-4 shrink-0" /> All Shelves
              </button>

              {Object.entries(groups).map(([group, cats]) => (
                <div key={group} className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80 px-3 mb-1">{group}</p>
                  {cats.map(cat => {
                    const count = resourcesByCat[String(cat.id)]?.length ?? 0;
                    return (
                      <div key={cat.id} role="button" tabIndex={0}
                        onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                        onKeyDown={e => e.key === "Enter" && setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                        className={cn("w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-2 group cursor-pointer",
                          activeCategory === cat.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted")}>
                        <span className="text-sm shrink-0">{cat.icon}</span>
                        <span className="flex-1 truncate">{cat.name}</span>
                        <span role="button" tabIndex={0}
                          onClick={e => { e.stopPropagation(); setRenamingCategory(cat); }}
                          onKeyDown={e => { if (e.key === "Enter") { e.stopPropagation(); setRenamingCategory(cat); }}}
                          className="p-0.5 hover:text-primary transition-colors opacity-0 group-hover:opacity-100">
                          <Pencil className="w-2.5 h-2.5" />
                        </span>
                        {count > 0 && <span className="text-[11px] bg-muted rounded-full px-1.5 shrink-0">{count}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}

              <div className="pt-2 border-t border-border space-y-1">
                <button onClick={() => setShowAddCategory(true)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5" /> New Shelf
                </button>
                <button onClick={() => setShowArchive(true)}
                  className={cn("w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex items-center gap-2",
                    showArchive ? "text-yellow-400 bg-yellow-500/10" : "text-muted-foreground hover:text-yellow-400 hover:bg-yellow-500/5")}>
                  <Archive className="w-3.5 h-3.5" />
                  Archive
                  {stats.archived > 0 && <span className="ml-auto text-[11px] bg-yellow-500/10 text-yellow-400 px-1.5 py-0.5 rounded-full border border-yellow-500/20">{stats.archived}</span>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right: Content */}
        <div className="flex-1 min-w-0">
          {/* Archive View */}
          {showArchive ? (
            archivedResources.length === 0 ? (
              <div className="text-center py-20 space-y-4">
                <div className="h-16 w-16 rounded-2xl bg-muted/30 flex items-center justify-center mx-auto">
                  <Archive className="w-8 h-8 text-muted-foreground/80" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Archive is empty</h3>
                  <p className="text-sm text-muted-foreground/80">Archived resources will appear here</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80">
                  {archivedResources.length} archived {archivedResources.length === 1 ? "resource" : "resources"}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {archivedResources.map(r => (
                    <ResourceCard key={r.id} resource={r} categoryName={getCategoryName(r.categoryId)} {...commonShelfProps} />
                  ))}
                </div>
              </div>
            )
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="bg-card border border-border rounded-xl h-48 animate-pulse" />)}
            </div>
          ) : resources.length === 0 && !searchQuery && !activeCategory ? (
            <div className="text-center py-24 space-y-4">
              <div className="h-20 w-20 rounded-2xl bg-[#FF4D2E]/10 flex items-center justify-center mx-auto">
                <BookOpen className="w-10 h-10 text-[#FF4D2E]/40" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Your library is empty</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  Add videos, podcasts, articles, or documents to study and extract communication intelligence.
                </p>
              </div>
              <button onClick={() => setShowAddResource(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-primary-foreground rounded-xl text-sm font-semibold transition-colors text-white"
                style={{ background: "#FF4D2E" }}>
                <Plus className="w-4 h-4" /> Add Your First Resource
              </button>
            </div>
          ) : resources.length === 0 ? (
            <div className="text-center py-16">
              <Filter className="w-8 h-8 text-muted-foreground/80 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No resources match your filters</p>
              <button onClick={() => { setSearchQuery(""); setActiveCategory(null); setActiveType("all"); }}
                className="text-[#FF4D2E] text-xs mt-2 hover:underline">Clear filters</button>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-2">
              {resources.map(r => {
                const cfg = TYPE_CONFIG[r.type]; const prog = PROGRESS_CONFIG[r.progressStatus]; const Icon = cfg.icon;
                return (
                  <div key={r.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 hover:border-[#FF4D2E]/30 transition-all group">
                    <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border", cfg.color)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-sm text-foreground truncate group-hover:text-[#FF4D2E] transition-colors">{r.title}</h4>
                        <span className={cn("text-[11px] font-bold shrink-0 uppercase tracking-wide", prog.color)}>{prog.label}</span>
                        {r.minedCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#FF4D2E] bg-[#FF4D2E]/10 border border-[#FF4D2E]/20 px-1.5 py-0.5 rounded-full">
                            <Zap className="w-2.5 h-2.5" /> {r.minedCount}
                          </span>
                        )}
                        {r.transcript && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded-full">
                            <Hash className="w-2.5 h-2.5" /> Transcript
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{getCategoryName(r.categoryId)}{r.source && ` · ${r.source}`}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button onClick={() => setEditingResource(r)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors opacity-0 group-hover:opacity-100">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setViewingResource(r)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ color: "#FF4D2E", background: "rgba(255,77,46,0.08)", border: "1px solid rgba(255,77,46,0.25)" }}>
                        <Zap className="w-3 h-3" /> Open
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeCategory ? (
            <div className="space-y-5">
              {shelvesToShow.map(cat => {
                const catResources = resourcesByCat[String(cat.id)] ?? [];
                if (catResources.length === 0) return null;
                return <ShelfSection key={cat.id} category={cat} resources={catResources} {...commonShelfProps} />;
              })}
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(groups).map(([group, cats]) => {
                const groupResources = cats.flatMap(c => resourcesByCat[String(c.id)] ?? []);
                if (groupResources.length === 0 && !searchQuery) return null;
                return (
                  <div key={group}>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80 mb-4">{group}</h2>
                    <div className="space-y-5">
                      {cats.map(cat => {
                        const catResources = resourcesByCat[String(cat.id)] ?? [];
                        if (catResources.length === 0) return null;
                        return <ShelfSection key={cat.id} category={cat} resources={catResources} {...commonShelfProps} />;
                      })}
                    </div>
                  </div>
                );
              })}
              {(resourcesByCat["none"] ?? []).length > 0 && (
                <ShelfSection
                  category={{ id: 0, name: "Uncategorized", slug: "uncategorized", groupName: "", icon: "📄", isDefault: false }}
                  resources={resourcesByCat["none"] ?? []}
                  {...commonShelfProps}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      {showAddResource && (
        <AddResourceModal categories={categories} onClose={() => setShowAddResource(false)}
          onSave={(r, newCat) => {
            setResources(rs => [r, ...rs]);
            setStats(s => ({ ...s, total: s.total + 1 }));
            if (newCat && !categories.find(c => c.id === newCat.id)) setCategories(cs => [...cs, newCat]);
          }}
        />
      )}
      {showAddCategory && (
        <AddCategoryModal onClose={() => setShowAddCategory(false)} onSave={c => setCategories(cats => [...cats, c])} />
      )}
      {renamingCategory && (
        <RenameCategoryModal cat={renamingCategory} onClose={() => setRenamingCategory(null)}
          onSave={updated => setCategories(cats => cats.map(c => c.id === updated.id ? updated : c))} />
      )}
      {editingResource && (
        <EditResourceModal resource={editingResource} categories={categories}
          onClose={() => setEditingResource(null)} onSave={handleEditSave} />
      )}
      {deletingResource && (
        <DeleteConfirmModal resource={deletingResource} onClose={() => setDeletingResource(null)}
          onConfirm={() => handleDelete(deletingResource)} />
      )}
      {movingResource && (
        <MoveShelfModal resource={movingResource} categories={categories}
          onClose={() => setMovingResource(null)} onSave={handleMoveSave} />
      )}
      {viewingResource && (
        <ResourceViewerModal
          resource={viewingResource as ViewerResource}
          categoryName={getCategoryName(viewingResource.categoryId)}
          onClose={() => setViewingResource(null)}
          onOpenObservatory={r => { setViewingResource(null); void handleStudy(r as Resource); }}
        />
      )}
    </div>
  );
}
