import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Do, Field, Less } from "@/components/practice/workbench";
import { timeAgo } from "../data";
import { Head, ROUND } from "./panels";
import type { LedgerNote } from "./study";

const PRESETS = [
  "Leadership", "Persuasion", "Confidence", "Storytelling", "Negotiation", "Conflict", "Presence", "Mindset",
  "Empathy", "Clarity", "Opening", "Framework", "Evidence", "Reframe", "Transition", "Close",
];

export type Draft = { text: string; tags: string[]; tag: string };
export const EMPTY_DRAFT: Draft = { text: "", tags: [], tag: "" };

const CHIP = "min-h-10 rounded-full px-3.5 text-[15px] font-bold transition-colors bg-black/10 hover:bg-black/20 aria-pressed:bg-[#0D0D0D] aria-pressed:text-white";

/** Insights you write down while studying, filed under tags. */
export function LedgerPanel({ notes, draft, saving, writing, onWriting, onDraft, onSave, onDelete }: {
  notes: LedgerNote[]; draft: Draft; saving: boolean; writing: boolean; onWriting: (open: boolean) => void;
  onDraft: (draft: Draft) => void; onSave: (text: string, tags: string[]) => void; onDelete: (id: number) => void;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const all = [...new Set(notes.flatMap((n) => n.tags))].sort();
  const showing = filter && all.includes(filter) ? filter : null;

  const toggle = (tag: string) => onDraft({ ...draft, tags: draft.tags.includes(tag) ? draft.tags.filter((t) => t !== tag) : [...draft.tags, tag] });
  // A tag still in the box counts too, so nothing typed is lost.
  const withTyped = () => { const t = draft.tag.trim(); return t && !draft.tags.includes(t) ? [...draft.tags, t] : draft.tags; };
  const save = () => { if (draft.text.trim() && !saving) onSave(draft.text.trim(), withTyped()); };

  // Each note is filed once, under its first tag. Untagged notes come last.
  const groups = new Map<string, LedgerNote[]>();
  for (const n of showing ? notes.filter((n) => n.tags.includes(showing)) : notes) {
    const key = showing ?? n.tags[0] ?? "";
    groups.set(key, [...(groups.get(key) ?? []), n]);
  }
  const sorted = [...groups].sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)));

  return (
    <div className="space-y-5">
      <Head title="Ledger" count={notes.length}>{notes.length || writing ? undefined : "Write down what you take from this, and file it under tags."}</Head>

      {writing ? (
        <div className="ar-rise space-y-4">
          <Field label="Your insight" autoFocus rows={4} placeholder="An insight, a quote or a takeaway" value={draft.text} onChange={(e) => onDraft({ ...draft, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tags">
            {[...PRESETS, ...draft.tags.filter((t) => !PRESETS.includes(t))].map((t) => <button key={t} type="button" className={CHIP} aria-pressed={draft.tags.includes(t)} onClick={() => toggle(t)}>{t}</button>)}
          </div>
          <div className="flex gap-2">
            <input aria-label="Your own tag" className="wb-field min-w-0 flex-1 py-2.5!" placeholder="Your own tag" value={draft.tag} onChange={(e) => onDraft({ ...draft, tag: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); onDraft({ ...draft, tags: withTyped(), tag: "" }); } }} />
            <button type="button" className={`${ROUND} bg-black/10 hover:bg-black/20!`} disabled={!draft.tag.trim()} onClick={() => onDraft({ ...draft, tags: withTyped(), tag: "" })} aria-label="Add the tag"><Plus className="h-5 w-5" /></button>
          </div>
          <Do busy={saving} busyLabel="Saving…" disabled={!draft.text.trim()} onClick={save}>Save insight</Do>
          <Less onClick={() => { onDraft(EMPTY_DRAFT); onWriting(false); }}>Cancel</Less>
        </div>
      ) : <Do onClick={() => onWriting(true)}>Add an insight</Do>}

      {all.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show one tag">
          <button type="button" className={CHIP} aria-pressed={!showing} onClick={() => setFilter(null)}>All</button>
          {all.map((t) => <button key={t} type="button" className={CHIP} aria-pressed={showing === t} onClick={() => setFilter(showing === t ? null : t)}>{t}</button>)}
        </div>
      )}

      {sorted.map(([tag, list]) => (
        <section key={tag}>
          <h3 className="text-xl font-bold tracking-tight">{tag || "No tag"}</h3>
          <ul className="mt-2 space-y-2">
            {list.map((n) => (
              <li key={n.id} className="ar-rise flex items-start gap-1 rounded-3xl bg-white py-2 pl-5 pr-2">
                <div className="min-w-0 flex-1 py-2">
                  <p className="whitespace-pre-wrap break-words font-semibold leading-snug">{n.content}</p>
                  <p className="mt-2 text-[15px] font-medium text-black/65">{[timeAgo(n.createdAt), ...n.tags.filter((t) => t !== tag)].join(", ")}</p>
                </div>
                <button type="button" className={ROUND} onClick={() => onDelete(n.id)} aria-label="Delete this insight"><Trash2 className="h-[1.125rem] w-[1.125rem]" /></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
