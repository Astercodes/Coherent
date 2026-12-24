import { useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Check, Trash2, X } from "lucide-react";
import { Link } from "wouter";
import { kindLook } from "@/components/practice/kinds";
import { Modal } from "@/components/practice/modal";
import { clock, Do, Field } from "@/components/practice/workbench";
import type { Highlight } from "./content";

export type MinedItem = {
  id: number; sessionId: number; type: string; name: string; content: string; explanation: string; formula: string;
  examples: string[]; practicePrompt: string; timestampSeconds: number | null; vaultItemId: number | null;
  isAutoDetected: boolean; category: string; secondaryTags: string[]; createdAt: string;
};
export type Note = { id: number; sessionId: number; content: string; timestampSeconds: number | null; createdAt: string };

const REMOVE = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10";

function MinedDetail({ item, onClose }: { item: MinedItem | null; onClose: () => void }) {
  // Keeps the words in place while the dialog closes.
  const last = useRef(item);
  if (item) last.current = item;
  const shown = last.current;
  if (!shown) return null;
  const kind = kindLook(shown.type);

  return (
    <Modal open={item !== null} onClose={onClose} title={shown.name} label={kind.one} hue={kind.hue}>
      <div className="space-y-6 p-6 md:p-8">
        <p className="text-lg leading-snug text-pretty">{shown.content}</p>
        {shown.formula && <p className="rounded-2xl bg-muted px-5 py-4 text-lg font-bold leading-snug">{shown.formula}</p>}
        {shown.explanation && <div><h3 className="font-bold">Why it works</h3><p className="mt-1 leading-snug text-pretty">{shown.explanation}</p></div>}
        {shown.examples?.length > 0 && (
          <div><h3 className="font-bold">Examples</h3><ul className="mt-1 space-y-2 leading-snug">{shown.examples.map((e, i) => <li key={i}>“{e}”</li>)}</ul></div>
        )}
        {shown.practicePrompt && (
          <>
            <div><h3 className="font-bold">Practice challenge</h3><p className="mt-1 leading-snug text-pretty">{shown.practicePrompt}</p></div>
            <Link href="/arena" className="ar-enter group">Practice in the Arena <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></Link>
          </>
        )}
      </div>
    </Modal>
  );
}

/** What you've picked out of the content, and the way to pick more. */
export function MinePanel({ items, highlights, selected, canSelect, canType, mining, onMine, onClear, onDelete }: {
  items: MinedItem[]; highlights: Highlight[]; selected: string; canSelect: boolean; canType: boolean; mining: boolean;
  onMine: (text: string) => void; onClear: () => void; onDelete: (id: number) => void;
}) {
  const [open, setOpen] = useState<MinedItem | null>(null);
  const [typed, setTyped] = useState("");
  const mineTyped = () => { if (typed.trim()) { onMine(typed.trim()); setTyped(""); } };

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-3xl font-bold leading-none tracking-tight">Mine it</h2>
        <p className="mt-2.5 font-semibold leading-snug text-pretty">{canSelect ? `Select any words in the text${canType ? ", or type a line," : ""} to break them into patterns and phrases for your Vault.` : "Pause it and type a line worth keeping. It's broken into patterns and phrases for your Vault."}</p>
      </header>

      {selected ? (
        <div className="ar-rise space-y-3 rounded-3xl bg-white p-4">
          <div className="flex items-start gap-2">
            <p className="line-clamp-4 min-w-0 flex-1 pt-2 font-semibold leading-snug">“{selected}”</p>
            <button type="button" className={REMOVE} onClick={onClear} aria-label="Clear the selection"><X className="h-5 w-5" /></button>
          </div>
          <Do busy={mining} busyLabel="Breaking it down…" onClick={() => onMine(selected)}>Mine this</Do>
        </div>
      ) : canType && (
        <div className="space-y-3">
          <Field label="A line to mine" rows={3} placeholder="Type a phrase" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); mineTyped(); } }} />
          <Do busy={mining} busyLabel="Breaking it down…" disabled={!typed.trim()} onClick={mineTyped}>Mine this</Do>
        </div>
      )}

      {highlights.length > 0 && (
        <div>
          <h3 className="font-bold">Spotted {highlights.length} in the text</h3>
          <ul className="mt-2 space-y-1.5">
            {highlights.slice(0, 3).map((h, i) => (
              <li key={i} className="flex items-baseline gap-2 leading-snug"><b className="shrink-0">{kindLook(h.type).one}</b><span className="line-clamp-1 font-medium">“{h.text}”</span></li>
            ))}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <div>
          <h3 className="mb-2 font-bold">Mined so far <span className="tabular-nums">{items.length}</span></h3>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="ar-rise flex items-start rounded-3xl bg-[#0D0D0D] pr-1 pt-1 text-white">
                <button type="button" onClick={() => setOpen(item)} className="min-w-0 flex-1 rounded-3xl px-4 pb-4 pt-3 text-left" style={{ "--hue": kindLook(item.type).hue } as CSSProperties}>
                  <span className="flex flex-wrap items-center gap-x-3 text-[15px] font-bold">
                    <span className="text-[var(--hue)]">{kindLook(item.type).one}</span>
                    {item.vaultItemId && <span className="flex items-center gap-1"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> In Vault</span>}
                    {item.timestampSeconds != null && <span className="tabular-nums">{clock(item.timestampSeconds)}</span>}
                  </span>
                  <span className="mt-1 block text-lg font-bold leading-tight">{item.name}</span>
                  <span className="mt-1 line-clamp-2 font-medium leading-snug text-white/80">{item.content}</span>
                  {item.formula && <span className="mt-2 block font-bold leading-snug text-[var(--hue)]">{item.formula}</span>}
                </button>
                <button type="button" onClick={() => onDelete(item.id)} className={`${REMOVE} text-white/75 hover:bg-white/15! hover:text-white`} aria-label={`Delete ${item.name}`}><Trash2 className="h-[1.125rem] w-[1.125rem]" /></button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <MinedDetail item={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export function NotesPanel({ notes, at, adding, onAdd, onDelete }: {
  notes: Note[]; at: number; adding: boolean; onAdd: (text: string, done: () => void) => void; onDelete: (id: number) => void;
}) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-5">
      <h2 className="text-3xl font-bold leading-none tracking-tight">Notes</h2>
      <div className="space-y-3">
        <Field label="New note" className="bg-black/[0.07]!" rows={4} placeholder="An insight, observation or reflection" value={text} onChange={(e) => setText(e.target.value)} />
        <Do busy={adding} busyLabel="Adding…" disabled={!text.trim()} onClick={() => onAdd(text.trim(), () => setText(""))}>{at > 0 ? `Add note at ${clock(at)}` : "Add note"}</Do>
      </div>
      <ul className="divide-y-2 divide-black/10">
        {notes.map((note) => (
          <li key={note.id} className="ar-rise flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1 py-2">
              {note.timestampSeconds != null && <p className="text-[15px] font-bold tabular-nums">{clock(note.timestampSeconds)}</p>}
              <p className="whitespace-pre-wrap break-words font-medium leading-snug">{note.content}</p>
            </div>
            <button type="button" onClick={() => onDelete(note.id)} className={REMOVE} aria-label="Delete note"><Trash2 className="h-[1.125rem] w-[1.125rem]" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
