import { useState, type CSSProperties, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Pin, Plus, Trash2 } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { BackButton } from "@/components/practice/ui";
import { apiFetch } from "@/lib/api";
import { Ghosts, Grid, type ItemActions } from "./card";
import { post, useCollectionItems, useCollections, useRefresh, type Collection } from "./data";
import { COLORS, EMOJIS, colorHue, items } from "./look";

function NewCollection({ onClose }: { onClose: () => void }) {
  const refresh = useRefresh();
  const [form, setForm] = useState({ name: "", description: "", emoji: EMOJIS[0], color: COLORS[0].id });
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const create = useMutation({ mutationFn: () => post("collections", form), onSuccess: () => { refresh("collections", "stats"); onClose(); } });
  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate(); };
  return (
    <Modal open onClose={onClose} title={<><span aria-hidden="true">{form.emoji}</span> {form.name || "New collection"}</>} hue={colorHue(form.color)} paper>
      <form onSubmit={submit} className="space-y-5 p-6 md:p-8">
        <Labelled label="Name"><input required className="ar-field" placeholder="For the board meeting" value={form.name} onChange={(e) => set({ name: e.target.value })} /></Labelled>
        <Labelled label="What it's for" hint="Optional"><input className="ar-field" value={form.description} onChange={(e) => set({ description: e.target.value })} /></Labelled>
        <fieldset>
          <legend className="font-bold">Color</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {COLORS.map((c) => <label key={c.id} className="vt-swatch" style={{ "--hue": c.hue } as CSSProperties}><input type="radio" name="color" className="sr-only" checked={form.color === c.id} onChange={() => set({ color: c.id })} /><span className="sr-only">{c.label}</span></label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-bold">Label</legend>
          <div className="mt-2 grid grid-cols-6 gap-1 sm:grid-cols-9">
            {EMOJIS.map((e) => <label key={e} className="vt-emoji"><input type="radio" name="emoji" className="sr-only" checked={form.emoji === e} onChange={() => set({ emoji: e })} />{e}</label>)}
          </div>
        </fieldset>
        <button type="submit" className="ar-enter" disabled={!form.name.trim() || create.isPending}>{create.isPending && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Create it</button>
      </form>
    </Modal>
  );
}

function Contents({ collection, onBack, ...actions }: { collection: Collection; onBack: () => void } & ItemActions) {
  const { data = [], isLoading } = useCollectionItems(collection.id);
  return (
    <>
      <section className="ar-flood rounded-[2rem] p-6 text-[#0D0D0D] md:p-10" style={{ "--hue": colorHue(collection.color) } as CSSProperties}>
        <BackButton onClick={onBack} className="-mt-2">All collections</BackButton>
        <div className="mt-4 flex items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="break-words text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{collection.name}</h1>
            <p className="mt-4 text-lg font-semibold leading-snug">{[collection.description, items(data.length)].filter(Boolean).join(". ")}</p>
          </div>
          <span className="text-6xl leading-none md:text-8xl" aria-hidden="true">{collection.emoji}</span>
        </div>
      </section>
      <div className="mt-8">
        {isLoading ? <Ghosts count={3} /> : data.length ? <Grid items={data} {...actions} /> : (
          <div className="py-14 text-center"><p className="text-3xl font-bold tracking-tight">This drawer is empty</p><p className="mt-3 text-lg">Open any item and add it under Collections.</p></div>
        )}
      </div>
    </>
  );
}

function Drawer({ collection: c, index, onOpen, onPin, onDelete }: { collection: Collection; index: number; onOpen: () => void; onPin: () => void; onDelete: () => void }) {
  return (
    <li className="vt-drawer ar-rise" style={{ "--hue": colorHue(c.color), "--i": index } as CSSProperties}>
      <span className="vt-papers" aria-hidden="true">{Array.from({ length: Math.min(3, c.itemCount) }, (_, i) => <i key={i} />)}</span>
      <div className="vt-front">
        <div className="flex items-start justify-between">
          <span className="text-4xl leading-none" aria-hidden="true">{c.emoji}</span>
          <div className="vt-acts -mr-2 -mt-2 flex">
            <button type="button" className="vt-act" aria-pressed={c.isPinned} onClick={onPin} aria-label={c.isPinned ? `Unpin ${c.name}` : `Pin ${c.name}`}><Pin className={c.isPinned ? "h-5 w-5 fill-current" : "h-5 w-5"} aria-hidden="true" /></button>
            <button type="button" className="vt-act" onClick={onDelete} aria-label={`Delete ${c.name}`}><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
          </div>
        </div>
        <h2 className="mt-5 text-2xl font-bold leading-[1.05] tracking-tight text-balance"><button type="button" className="vt-open" onClick={onOpen}>{c.name}</button></h2>
        {c.description && <p className="mt-1.5 line-clamp-2 font-semibold leading-snug">{c.description}</p>}
        <p className="mt-auto pt-4 font-bold">{items(c.itemCount)}</p>
        <span className="vt-handle" aria-hidden="true" />
      </div>
    </li>
  );
}

/** Collections are drawers. Each one shows how full it is, and slides out when you reach for it. */
export function Collections(actions: ItemActions) {
  const { data: collections = [], isLoading } = useCollections();
  const refresh = useRefresh();
  const [open, setOpen] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Collection | null>(null);
  const pin = useMutation({
    mutationFn: (c: Collection) => apiFetch(`/api/vault/collections/${c.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPinned: !c.isPinned }) }),
    onSuccess: () => refresh("collections"),
  });
  const remove = useMutation({
    mutationFn: (c: Collection) => apiFetch(`/api/vault/collections/${c.id}`, { method: "DELETE" }),
    onSuccess: () => { refresh("collections", "stats"); setDeleting(null); },
  });
  const chosen = collections.find((c) => c.id === open);
  if (chosen) return <Contents collection={chosen} onBack={() => setOpen(null)} {...actions} />;
  return (
    <>
      <section className="ar-flood flex flex-wrap items-end justify-between gap-6 rounded-[2rem] p-6 text-[#0D0D0D] [--hue:#FF7AB8] md:p-10">
        <div>
          <h1 className="vt-head">Collections</h1>
          <p className="mt-4 max-w-md text-lg font-semibold leading-snug">A drawer for each thing you need to be ready for.</p>
        </div>
        <button type="button" className="ar-enter w-auto! bg-[#0D0D0D]! px-7 text-white! hover:bg-white! hover:text-[#0D0D0D]!" onClick={() => setCreating(true)}><Plus className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> New collection</button>
      </section>
      <div className="mt-8">
        {isLoading ? <Ghosts count={3} /> : collections.length ? (
          <ul className="vt-cabinet">{collections.map((c, i) => <Drawer key={c.id} collection={c} index={i} onOpen={() => setOpen(c.id)} onPin={() => pin.mutate(c)} onDelete={() => setDeleting(c)} />)}</ul>
        ) : <p className="py-14 text-center text-3xl font-bold tracking-tight text-balance">No drawers yet. Make one for your next big conversation.</p>}
      </div>
      {creating && <NewCollection onClose={() => setCreating(false)} />}
      {deleting && <Confirm title={`Delete ${deleting.name}?`} action="Delete" busy={remove.isPending} onConfirm={() => remove.mutate(deleting)} onClose={() => setDeleting(null)}>The items stay in your Vault. Only the collection goes.</Confirm>}
    </>
  );
}
