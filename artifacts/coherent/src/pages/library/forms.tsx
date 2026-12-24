import { useState, type FormEvent, type ReactNode } from "react";
import { Check, FileText, Link2, Loader2, Plus, Upload } from "lucide-react";
import { FileDrop, IconChoice, Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { TYPE_OPTIONS, byGroup, coverHue, send, useLibraryRefresh, type Resource, type ResourceType, type Shelf } from "./data";

export const FILES = ".pdf,.docx,.doc,.txt,.epub,.md,.mp3,.mp4,.m4a,.ogg,.wav";
const SHELF_ICONS = ["📁", "📚", "🎯", "🌟", "💡", "🎤", "🧠", "❤️", "✝️", "🌱", "🤝", "🏡", "🎓", "💼", "🚀", "📖", "⚖️", "🕊️", "💬", "📈", "🌍", "⭐", "🎨", "🧩", "🔥", "💎"];
const SUGGESTED = [["YouTube", "https://youtube.com/"], ["Spotify", "https://open.spotify.com/"], ["Vimeo", "https://vimeo.com/"], ["TED", "https://ted.com/"]];

function typeFromUrl(url: string, fallback: ResourceType): ResourceType {
  if (/youtube|vimeo|youtu\.be|\.mp4|\.mov/i.test(url)) return "video";
  if (/spotify|podcast|\.mp3|\.m4a|soundcloud/i.test(url)) return "audio";
  if (/\.pdf|\.docx|\.doc/i.test(url)) return "document";
  return fallback;
}

function typeFromFile(name: string): ResourceType {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["mp4", "mov", "avi", "webm", "mkv"].includes(ext)) return "video";
  if (["mp3", "m4a", "ogg", "wav", "aac", "flac"].includes(ext)) return "audio";
  if (["pdf", "doc", "docx", "epub"].includes(ext)) return "document";
  return "text";
}

const splitTags = (tags: string) => tags.split(",").map((t) => t.trim()).filter(Boolean);
const attach = async (id: number, file: File) => {
  const { id: fileId } = await uploadFile(file);
  await postJson(`/api/library/resources/${id}/upload`, { fileId });
};

function Submit({ busy, busyLabel, disabled, children, danger }: { busy: boolean; busyLabel: string; disabled?: boolean; children: ReactNode; danger?: boolean }) {
  return (
    <button type="submit" className={cn("ar-enter", danger && "bg-[#0D0D0D]! text-white! hover:bg-[#E5311A]!")} disabled={busy || disabled}>
      {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {busyLabel}</> : children}
    </button>
  );
}

function ShelfSelect({ shelves, value, onChange }: { shelves: Shelf[]; value: string; onChange: (value: string) => void }) {
  return (
    <select aria-label="Shelf" className="ar-field" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No shelf</option>
      {byGroup(shelves).map(([group, list]) => (
        <optgroup key={group} label={group}>{list.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}</optgroup>
      ))}
    </select>
  );
}

/** Name, group and picture of a new shelf. Used on its own and while adding a resource. */
function ShelfFields({ onCreated, onCancel }: { onCreated: (shelf: Shelf) => void; onCancel?: () => void }) {
  const refresh = useLibraryRefresh();
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Custom");
  const [icon, setIcon] = useState("📁");
  const [busy, run] = useBusy();
  const create = () => run(async () => {
    if (!name.trim()) return;
    const shelf = await send<Shelf>("POST", "categories", { name: name.trim(), icon, groupName: group.trim() || "Custom" });
    await refresh();
    onCreated(shelf);
  });
  const enter = (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); void create(); } };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled label="Shelf name"><input className="ar-field" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={enter} /></Labelled>
        <Labelled label="Group"><input className="ar-field" placeholder="Personal" value={group} onChange={(e) => setGroup(e.target.value)} onKeyDown={enter} /></Labelled>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1" role="group" aria-label="Shelf picture">
        {SHELF_ICONS.map((i) => (
          <button key={i} type="button" aria-pressed={icon === i} onClick={() => setIcon(i)} className="flex h-11 items-center justify-center rounded-xl text-xl transition-colors hover:bg-black/[0.07] aria-pressed:bg-[#0D0D0D]">{i}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" className="wb-do" disabled={busy || !name.trim()} onClick={create}>{busy ? "Creating…" : "Create shelf"}</button>
        {onCancel && <button type="button" className="wb-less min-h-13!" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

type Content = "link" | "upload" | "paste";
export const CONTENT: { id: Content; label: string; icon: typeof Link2 }[] = [
  { id: "link", label: "Link", icon: Link2 },
  { id: "upload", label: "File", icon: Upload },
  { id: "paste", label: "Text", icon: FileText },
];

export function AddResource({ shelves, onClose }: { shelves: Shelf[]; onClose: () => void }) {
  const refresh = useLibraryRefresh();
  const [form, setForm] = useState({ title: "", type: "video" as ResourceType, shelf: "", source: "", url: "", text: "", tags: "" });
  const [mode, setMode] = useState<Content>("link");
  const [file, setFile] = useState<File | null>(null);
  const [newShelf, setNewShelf] = useState(false);
  const [busy, run] = useBusy();
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    void run(async () => {
      const added = await send<Resource>("POST", "resources", {
        title: form.title.trim(),
        type: form.type,
        categoryId: form.shelf ? Number(form.shelf) : null,
        source: form.source.trim(),
        url: mode === "link" ? form.url.trim() || null : null,
        description: mode === "paste" ? form.text.trim() : "",
        tags: splitTags(form.tags),
      });
      // It's in the library by now, so the form closes even if the file doesn't make it. The toast says why.
      try { if (mode === "upload" && file) await attach(added.id, file); } finally { void refresh(); onClose(); }
    });
  };

  return (
    <Modal open onClose={onClose} title="Add to your library" hue="#2DD4BF" paper>
      <form onSubmit={submit} className="space-y-6 p-6 md:p-8">
        <Labelled label="Title"><input className="ar-field" placeholder="How great leaders inspire action" value={form.title} onChange={(e) => set({ title: e.target.value })} /></Labelled>
        <div className="space-y-3">
          <IconChoice legend="Where it comes from" name="content" options={CONTENT} value={mode} onChange={(m) => setMode(m)} />
          {mode === "link" && (
            <>
              <input aria-label="Link" className="ar-field" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://" value={form.url} onChange={(e) => set({ url: e.target.value, type: typeFromUrl(e.target.value, form.type) })} />
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED.map(([name, url]) => <button key={name} type="button" className="wb-less" onClick={() => set({ url, type: typeFromUrl(url, form.type) })}>{name}</button>)}
              </div>
            </>
          )}
          {mode === "upload" && (
            <FileDrop accept={FILES} what="a PDF, DOCX, TXT, MP3 or MP4" file={file} onPick={(f) => { setFile(f); set({ type: typeFromFile(f.name), title: form.title || f.name.replace(/\.[^.]+$/, "") }); }} />
          )}
          {mode === "paste" && <textarea aria-label="Text" className="ar-field h-36 resize-none" placeholder="Paste a transcript, an article or a speech" value={form.text} onChange={(e) => set({ text: e.target.value })} />}
        </div>
        <div>
          <p className="mb-2 font-bold">What it is</p>
          <IconChoice legend="Kind of resource" name="kind" options={TYPE_OPTIONS} value={form.type} onChange={(type) => set({ type })} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="font-bold">Shelf</p>{!newShelf && <button type="button" className="wb-less" onClick={() => setNewShelf(true)}><Plus className="h-4 w-4" aria-hidden="true" /> New shelf</button>}</div>
          {newShelf
            ? <ShelfFields onCancel={() => setNewShelf(false)} onCreated={(shelf) => { set({ shelf: String(shelf.id) }); setNewShelf(false); }} />
            : <ShelfSelect shelves={shelves} value={form.shelf} onChange={(shelf) => set({ shelf })} />}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Labelled label="Author or source"><input className="ar-field" placeholder="Simon Sinek" value={form.source} onChange={(e) => set({ source: e.target.value })} /></Labelled>
          <Labelled label="Tags"><input className="ar-field" placeholder="leadership, purpose" value={form.tags} onChange={(e) => set({ tags: e.target.value })} /></Labelled>
        </div>
        <Submit busy={busy} busyLabel={mode === "upload" ? "Reading the file…" : "Adding it…"} disabled={!form.title.trim()}>Add it</Submit>
      </form>
    </Modal>
  );
}

export function EditResource({ resource, shelves, onClose }: { resource: Resource; shelves: Shelf[]; onClose: () => void }) {
  const refresh = useLibraryRefresh();
  const [form, setForm] = useState({
    title: resource.title, type: resource.type, shelf: String(resource.categoryId ?? ""), source: resource.source,
    url: resource.url ?? "", description: resource.description, notes: resource.notes, tags: resource.tags.join(", "),
  });
  const [file, setFile] = useState<File | null>(null);
  const [reading, read] = useBusy();
  const [busy, run] = useBusy();
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    void run(async () => {
      await send("PATCH", `resources/${resource.id}`, {
        title: form.title.trim(), type: form.type, categoryId: form.shelf ? Number(form.shelf) : null, source: form.source.trim(),
        url: form.url.trim(), description: form.description.trim(), notes: form.notes.trim(), tags: splitTags(form.tags),
      });
      await refresh();
      onClose();
    });
  };

  return (
    <Modal open onClose={onClose} title={resource.title} label="Edit" hue={coverHue(resource.id)} paper>
      <form onSubmit={submit} className="space-y-6 p-6 md:p-8">
        <Labelled label="Title"><input className="ar-field" value={form.title} onChange={(e) => set({ title: e.target.value })} /></Labelled>
        <IconChoice legend="Kind of resource" name="kind" options={TYPE_OPTIONS} value={form.type} onChange={(type) => set({ type })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Labelled label="Author or source"><input className="ar-field" value={form.source} onChange={(e) => set({ source: e.target.value })} /></Labelled>
          <Labelled label="Tags"><input className="ar-field" placeholder="leadership, purpose" value={form.tags} onChange={(e) => set({ tags: e.target.value })} /></Labelled>
        </div>
        <div><p className="mb-2 font-bold">Shelf</p><ShelfSelect shelves={shelves} value={form.shelf} onChange={(shelf) => set({ shelf })} /></div>
        <Labelled label="Link"><input className="ar-field" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://" value={form.url} onChange={(e) => set({ url: e.target.value })} /></Labelled>
        <div>
          <p className="mb-2 font-bold">Replace the file</p>
          <FileDrop
            accept={FILES} what="a PDF, DOCX, TXT, MP3 or MP4" file={file}
            busy={reading && <span className="flex items-center gap-2 text-lg font-bold"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Reading the file…</span>}
            onPick={(f) => read(async () => { await attach(resource.id, f); setFile(f); void refresh(); })}
          />
        </div>
        <Labelled label="Description or text"><textarea className="ar-field h-28" value={form.description} onChange={(e) => set({ description: e.target.value })} /></Labelled>
        <Labelled label="Your notes"><textarea className="ar-field h-24" value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></Labelled>
        <Submit busy={busy} busyLabel="Saving…" disabled={!form.title.trim() || reading}>Save changes</Submit>
      </form>
    </Modal>
  );
}

export function DeleteResource({ resource, onClose, onArchive }: { resource: Resource; onClose: () => void; onArchive: () => void }) {
  const refresh = useLibraryRefresh();
  const [busy, run] = useBusy();
  const goes = [
    "Any uploaded file and its text",
    resource.transcript && "The transcript",
    "Your highlights and ledger notes",
    resource.minedCount > 0 && `${resource.minedCount} mined ${resource.minedCount === 1 ? "item" : "items"} listed here`,
  ].filter(Boolean);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => { await send("DELETE", `resources/${resource.id}`); await refresh(); onClose(); });
  };
  return (
    <Modal open onClose={onClose} title={resource.title} label="Delete for good?" hue="#FF6A4A" paper>
      <form onSubmit={submit} className="space-y-6 p-6 md:p-8">
        <div>
          <p className="text-lg font-bold">This also deletes:</p>
          <ul className="mt-2 space-y-1.5 text-lg font-medium">{goes.map((g) => <li key={String(g)}>{g}</li>)}</ul>
          <p className="mt-4 font-medium">You can't undo this.{!resource.isArchived && " Archiving keeps everything and takes it off your shelves."}</p>
        </div>
        <div className="space-y-2">
          {!resource.isArchived && <button type="button" className="ar-enter" onClick={() => { onArchive(); onClose(); }}>Archive it instead</button>}
          <Submit busy={busy} busyLabel="Deleting…" danger>Delete it</Submit>
        </div>
      </form>
    </Modal>
  );
}

export function MoveResource({ resource, shelves, onClose }: { resource: Resource; shelves: Shelf[]; onClose: () => void }) {
  const refresh = useLibraryRefresh();
  const [moving, setMoving] = useState<number | null | undefined>(undefined);
  const [busy, run] = useBusy();
  const move = (id: number | null) => run(async () => {
    setMoving(id);
    await send("POST", `resources/${resource.id}/move`, { categoryId: id });
    await refresh();
    onClose();
  });
  const row = (id: number | null, icon: string, name: string) => {
    const here = resource.categoryId === id;
    return (
      <button key={id ?? "none"} type="button" disabled={busy || here} onClick={() => move(id)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-bold transition-colors hover:enabled:bg-black/[0.07]">
        <span aria-hidden="true">{icon}</span><span className="flex-1">{name}</span>
        {busy && moving === id ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Moving" /> : here && <span className="flex items-center gap-1.5 text-[15px]"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> It's here</span>}
      </button>
    );
  };
  return (
    <Modal open onClose={onClose} title={resource.title} label="Move to" hue={coverHue(resource.id)} paper>
      <div className="space-y-5 p-3 pb-6 pt-5 md:p-5">
        {byGroup(shelves).map(([group, list]) => (
          <section key={group}><h3 className="px-4 pb-1 font-semibold text-black/65">{group}</h3>{list.map((s) => row(s.id, s.icon, s.name))}</section>
        ))}
        {row(null, "📄", "No shelf")}
      </div>
    </Modal>
  );
}

export function AddShelf({ onClose }: { onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title="New shelf" hue="#FFC72C" paper>
      <div className="p-6 md:p-8"><ShelfFields onCreated={onClose} /></div>
    </Modal>
  );
}

export function RenameShelf({ shelf, onClose }: { shelf: Shelf; onClose: () => void }) {
  const refresh = useLibraryRefresh();
  const [name, setName] = useState(shelf.name);
  const [busy, run] = useBusy();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (name.trim() === shelf.name) return onClose();
    void run(async () => { await send("PATCH", `categories/${shelf.id}`, { name: name.trim() }); await refresh(); onClose(); });
  };
  return (
    <Modal open onClose={onClose} title="Rename this shelf" hue="#FFC72C" paper>
      <form onSubmit={submit} className="space-y-5 p-6 md:p-8">
        <Labelled label="Shelf name"><input className="ar-field" value={name} onChange={(e) => setName(e.target.value)} /></Labelled>
        <Submit busy={busy} busyLabel="Saving…" disabled={!name.trim()}>Rename</Submit>
      </form>
    </Modal>
  );
}
