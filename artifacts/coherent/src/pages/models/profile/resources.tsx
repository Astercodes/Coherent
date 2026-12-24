import { useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Link2, Loader2, Play, Plus, Trash2, Upload, X } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { FileDrop, IconChoice, Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { useBusy } from "@/components/practice/workbench";
import { apiFetch, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { modelsKey, useModelUpdate, type FullModel, type Material } from "../data";
import { roomHue } from "../look";
import { MATERIAL_TYPES, MaterialIcon, canShadow, mediaOf, youTubeId } from "./media";

function AddResource({ model, onClose }: { model: FullModel; onClose: () => void }) {
  const client = useQueryClient();
  const [from, setFrom] = useState<"url" | "file">("url");
  const [file, setFile] = useState<File | null>(null);
  const [percent, setPercent] = useState(0);
  const [form, setForm] = useState({ title: "", sourceType: "video", url: "", description: "" });
  const [busy, run] = useBusy();
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const pick = (next: File) => { setFile(next); setForm((f) => ({ ...f, title: f.title || next.name.replace(/\.[^/.]+$/, "") })); };
  const submit = () => run(async () => {
    const url = from === "file" ? (await uploadFile(file!, { onProgress: setPercent })).url : form.url;
    await postJson(`/api/models/${model.slug}/import`, { ...form, url });
    await client.invalidateQueries({ queryKey: modelsKey });
    onClose();
  });

  return (
    <Modal open onClose={onClose} title={`Something by ${model.name}`} hue={roomHue(model.category)} paper>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="space-y-5 p-6 md:p-8">
        <IconChoice legend="Where it comes from" name="from" value={from as "url" | "file"} onChange={(v: "url" | "file") => setFrom(v)} options={[{ id: "url", label: "A link", icon: Link2 }, { id: "file", label: "A file", icon: Upload }]} />
        {from === "url" ? (
          <div>
            <input type="url" aria-label="Link" className="ar-field" placeholder="https://" value={form.url} onChange={set("url")} />
            {youTubeId(form.url) && <p className="ar-rise mt-3 flex items-center gap-2 font-bold"><Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> A YouTube video. You can shadow this one.</p>}
          </div>
        ) : (
          <FileDrop
            accept="video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.mp3,.mp4,.mov,.wav" what="a video, recording or document" file={file} onPick={pick}
            busy={busy && <><Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" /><span className="mt-3 text-lg font-bold tabular-nums">{percent}% there</span></>}
          />
        )}
        <Labelled label="Title"><input required className="ar-field" value={form.title} onChange={set("title")} /></Labelled>
        <Labelled label="Kind"><select className="ar-field capitalize" value={form.sourceType} onChange={set("sourceType")}>{MATERIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></Labelled>
        <Labelled label="What's in it" hint="Optional"><textarea rows={2} className="ar-field" value={form.description} onChange={set("description")} /></Labelled>
        <button type="submit" className="ar-enter" disabled={busy || !form.title.trim() || (from === "file" && !file)}>{busy ? "Adding…" : "Add it"}</button>
      </form>
    </Modal>
  );
}

function Player({ material }: { material: Material }) {
  const { url, title } = material;
  switch (mediaOf(material)) {
    case "youtube": return <iframe src={`https://www.youtube.com/embed/${youTubeId(url)}?autoplay=1`} className="aspect-video w-full bg-black" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen title={title} />;
    case "video": return <video controls autoPlay playsInline className="aspect-video w-full bg-black" src={url!} />;
    case "audio": return <div className="bg-[var(--hue)] p-5"><audio controls autoPlay className="w-full" src={url!} /></div>;
    case "pdf": return <iframe src={url!} title={title} className="h-[min(40rem,80dvh)] w-full bg-white" />;
    default: return null;
  }
}

function Card({ material, onShadow, onDelete, delay }: { material: Material; onShadow: () => void; onDelete: () => void; delay: number }) {
  const [open, setOpen] = useState(false);
  const { title, url, description, sourceType, isSystem } = material;
  const media = mediaOf(material);
  const thumb = youTubeId(url);
  return (
    <li className={cn("ar-rise flex flex-col overflow-hidden rounded-[2rem] bg-card", open && "md:col-span-2")} style={{ "--i": delay } as CSSProperties}>
      {open ? <Player material={material} /> : media !== "none" ? (
        <button type="button" onClick={() => setOpen(true)} aria-label={`${media === "pdf" ? "Read" : "Play"} ${title}`} className="group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[var(--hue)] text-[#0D0D0D]">
          {thumb && <img src={`https://img.youtube.com/vi/${thumb}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.hidden = true; }} />}
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#0D0D0D] text-white transition-[transform,background-color,color] duration-300 group-hover:scale-110 group-hover:bg-secondary group-hover:text-[#0D0D0D]">
            {media === "pdf" ? <MaterialIcon type="document" className="h-8 w-8" /> : <Play className="ml-1 h-8 w-8" fill="currentColor" aria-hidden="true" />}
          </span>
        </button>
      ) : null}
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <h3 className="text-xl font-bold leading-tight tracking-tight">{title}</h3>
        {description && <p className="mt-2 font-medium leading-snug text-white/80">{description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          <span className="mr-auto flex items-center gap-2 font-semibold capitalize"><MaterialIcon type={sourceType} className="h-5 w-5" /> {sourceType}{!isSystem && ", yours"}</span>
          {open && <button type="button" onClick={() => setOpen(false)} className="md-room bg-muted"><X className="h-4 w-4" aria-hidden="true" /> Close</button>}
          {canShadow(material) && <button type="button" onClick={onShadow} className="md-room bg-[var(--hue)]! text-[#0D0D0D] hover:bg-white!">Shadow it</button>}
          {url && media === "none" && <a href={url} target="_blank" rel="noopener noreferrer" className="md-room bg-[var(--hue)]! text-[#0D0D0D] hover:bg-white!">Open <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          <button type="button" onClick={onDelete} aria-label={`Remove ${title}`} className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-muted hover:text-white"><Trash2 className="h-5 w-5" /></button>
        </div>
      </div>
    </li>
  );
}

export function Resources({ model, onShadow }: { model: FullModel; onShadow: (id: number) => void }) {
  const update = useModelUpdate(model.slug);
  const [adding, setAdding] = useState(false);
  const [dropping, setDropping] = useState<Material | null>(null);
  const [busy, run] = useBusy();
  const drop = () => run(async () => {
    if (!dropping) return;
    await apiFetch(`/api/models/${model.slug}/content/${dropping.id}`, { method: "DELETE" });
    update((m) => ({ ...m, content: m.content.filter((c) => c.id !== dropping.id), contentCount: Math.max(0, m.contentCount - 1) }));
    setDropping(null);
  });
  return (
    <div style={{ "--hue": roomHue(model.category) } as CSSProperties}>
      <ul className="grid gap-3 md:grid-cols-2 lg:gap-4">
        {model.content.map((m, i) => <Card key={m.id} material={m} delay={i} onShadow={() => onShadow(m.id)} onDelete={() => setDropping(m)} />)}
        <li className="grid">
          <button type="button" onClick={() => setAdding(true)} className="flex min-h-48 flex-col items-center justify-center gap-4 rounded-[2rem] border-[3px] border-dashed border-white/30 p-6 text-center transition-colors hover:border-secondary hover:bg-secondary hover:text-[#0D0D0D]">
            <Plus className="h-12 w-12" aria-hidden="true" />
            <span className="text-2xl font-bold leading-tight tracking-tight">Add a video, recording or document</span>
          </button>
        </li>
      </ul>
      {adding && <AddResource model={model} onClose={() => setAdding(false)} />}
      {dropping && <Confirm title="Remove this resource?" action="Remove" busy={busy} onConfirm={drop} onClose={() => setDropping(null)}>{dropping.title}</Confirm>}
    </div>
  );
}
