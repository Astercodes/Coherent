import { useState, type CSSProperties } from "react";
import { useMutation } from "@tanstack/react-query";
import { Archive, Check, ChevronDown, Copy, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { KINDS, type Kind } from "@/components/practice/kinds";
import { Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { Do, Field, useBusy } from "@/components/practice/workbench";
import { readStored, store } from "@/lib/stored";
import { apiFetch, postJson } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useModelUpdate, useVault, type FullModel, type Pattern, type VaultLink } from "../data";
import { ASSETS, type AssetKind } from "./kinds";
import { MaterialIcon } from "./media";

type Kept = { id: string; content: string; context: string; savedToVault: boolean; savedAt: string };
type Suggestion = { content: string; context: string; accepted: boolean };

const ICON = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => void navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  return <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy"} className={ICON}>{copied ? <Check className="h-5 w-5" strokeWidth={3} /> : <Copy className="h-5 w-5" />}</button>;
}

function ToVault({ saved, onSave }: { saved: boolean; onSave: () => Promise<void> }) {
  const [busy, run] = useBusy();
  if (saved) return <span role="status" className="flex min-h-11 items-center gap-2 px-2 font-bold"><Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> In your Vault</span>;
  return <button type="button" className="wb-less bg-[#0D0D0D]! text-white hover:bg-black/75!" disabled={busy} onClick={() => run(onSave)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Archive className="h-4 w-4" aria-hidden="true" />} Save to Vault</button>;
}

function PatternNote({ pattern, vault, tags, onDelete, delay }: { pattern: Pattern; vault: VaultLink; tags: string[]; onDelete: () => void; delay: number }) {
  const [open, setOpen] = useState(false);
  const { type, name, content, formula, explanation, examples, practicePrompt } = pattern;
  const more = explanation || examples.length > 0 || practicePrompt;
  return (
    <li className="md-note ar-rise p-5 md:p-6" style={{ "--i": delay } as CSSProperties}>
      <h4 className="text-2xl font-bold leading-tight tracking-tight">{name}</h4>
      <p className="mt-2 text-lg font-medium leading-snug">{content}</p>
      {formula && <p className="mt-4 rounded-2xl bg-[#0D0D0D] px-4 py-3 font-semibold leading-snug text-white">{formula}</p>}
      {open && (
        <div className="ar-rise mt-5 space-y-5">
          {explanation && <div><h5 className="font-bold">Why it works</h5><p className="mt-1 font-medium leading-snug">{explanation}</p></div>}
          {examples.length > 0 && <div><h5 className="font-bold">{pattern.tags.includes("practice-lines") ? "Try it like this" : "In their words"}</h5><ul className="mt-2 space-y-2">{examples.map((x) => <li key={x} className="text-lg font-bold leading-snug">{pattern.tags.includes("practice-lines") ? x : `“${x}”`}</li>)}</ul></div>}
          {practicePrompt && (
            <div className="flex items-start gap-2 rounded-2xl bg-[var(--hue)] py-3 pl-4 pr-2">
              <div className="min-w-0 flex-1 py-1"><h5 className="font-bold">Try it</h5><p className="mt-1 font-semibold leading-snug">{practicePrompt}</p></div>
              <CopyButton text={practicePrompt} />
            </div>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-1">
        {more && <button type="button" className="wb-less mr-auto" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Why it works"} <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} aria-hidden="true" /></button>}
        <ToVault saved={vault.has(content, pattern.vaultItemId)} onSave={() => vault.save({ type, name, content, formula, explanation, examples, practicePrompt, tags })} />
        <CopyButton text={content} />
        <button type="button" onClick={onDelete} aria-label={`Delete ${name}`} className={ICON}><Trash2 className="h-5 w-5" /></button>
      </div>
    </li>
  );
}

function AddPattern({ slug, onAdded, onClose }: { slug: string; onAdded: (pattern: Pattern) => void; onClose: () => void }) {
  const [form, setForm] = useState({ type: "pattern" as Kind, name: "", content: "", formula: "", explanation: "", practicePrompt: "", saveToVault: true });
  const [busy, run] = useBusy();
  const field = (key: "name" | "content" | "formula" | "explanation" | "practicePrompt") => ({ value: form[key], className: "ar-field", onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })) });
  const submit = () => run(async () => { onAdded(await (await postJson(`/api/models/${slug}/patterns`, form)).json() as Pattern); onClose(); });
  return (
    <Modal open onClose={onClose} title="Something you noticed them do" hue={KINDS[form.type].hue} paper>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="space-y-5 p-6 md:p-8">
        <Labelled label="Kind"><select className="ar-field" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Kind }))}>{Object.entries(KINDS).map(([id, k]) => <option key={id} value={id}>{k.one}</option>)}</select></Labelled>
        <Labelled label="Name it"><input required {...field("name")} /></Labelled>
        <Labelled label="What does it do?"><textarea required rows={2} {...field("content")} /></Labelled>
        <Labelled label="Formula" hint="Optional"><input placeholder="[Fear] + “and yet” + [promise]" {...field("formula")} /></Labelled>
        <Labelled label="Why it works" hint="Optional"><textarea rows={2} {...field("explanation")} /></Labelled>
        <Labelled label="A way to practice it" hint="Optional"><input {...field("practicePrompt")} /></Labelled>
        <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="h-6 w-6 accent-[#0D0D0D]" checked={form.saveToVault} onChange={(e) => setForm((f) => ({ ...f, saveToVault: e.target.checked }))} /> Save it to my Vault too</label>
        <button type="submit" className="ar-enter" disabled={busy || !form.name.trim() || !form.content.trim()}>{busy ? "Saving…" : "Save the pattern"}</button>
      </form>
    </Modal>
  );
}

/** Asks the AI for more of one kind, out of a resource you choose. */
function Extract({ model, kind, onKeep }: { model: FullModel; kind: AssetKind; onKeep: (s: Suggestion, toVault: boolean) => Promise<void> }) {
  const [picking, setPicking] = useState(false);
  const [found, setFound] = useState<Suggestion[] | null>(null);
  const [busy, run] = useBusy();
  const ask = useMutation({
    mutationFn: async (id: number) => (await (await postJson(`/api/models/${model.slug}/content/${id}/extract-assets`, { categoryId: kind.id })).json()) as { suggestions?: Partial<Suggestion>[] },
    onSuccess: ({ suggestions = [] }) => setFound(suggestions.map((s) => ({ content: s.content ?? "", context: s.context ?? "", accepted: false })).filter((s) => s.content)),
  });
  const keep = (i: number, toVault: boolean) => run(async () => {
    setFound((all) => all && all.map((s, j) => (j === i ? { ...s, accepted: true } : s)));
    await onKeep(found![i], toVault);
  });
  const what = kind.label.toLowerCase();

  if (ask.isPending) return <p role="status" className="flex min-h-24 items-center gap-3 rounded-3xl bg-[#0D0D0D] px-6 text-lg font-bold text-white"><Loader2 className="h-6 w-6 shrink-0 animate-spin" aria-hidden="true" /> Listening for {what}…</p>;
  if (found) return (
    <section className="rounded-3xl bg-[#0D0D0D] p-5 text-white md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xl font-bold">{found.length ? "Keep the ones you like" : "Nothing there this time"}</h4>
        <button type="button" onClick={() => { setFound(null); setPicking(true); }} className="min-h-11 rounded font-bold underline underline-offset-4">Try another resource</button>
      </div>
      <ul className="mt-3 divide-y divide-white/15">
        {found.map((s, i) => (
          <li key={i} className="ar-rise flex flex-wrap items-center gap-3 py-4" style={{ "--i": i } as CSSProperties}>
            <div className="min-w-0 flex-1 basis-64"><p className="text-lg font-bold leading-snug">{s.content}</p>{s.context && <p className="mt-1 font-medium text-white/80">{s.context}</p>}</div>
            {s.accepted ? <span className="flex min-h-11 items-center gap-2 font-bold text-[var(--hue)]"><Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> Kept</span> : (
              <div className="flex gap-1.5">
                <button type="button" disabled={busy} onClick={() => keep(i, false)} className="min-h-11 rounded-full bg-white/15 px-5 font-bold hover:bg-white/25">Keep</button>
                <button type="button" disabled={busy} onClick={() => keep(i, true)} className="min-h-11 rounded-full bg-[var(--hue)] px-5 font-bold text-[#0D0D0D] hover:bg-white">Keep and vault</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
  if (picking) return (
    <section className="rounded-3xl bg-white/45 p-3">
      <h4 className="px-3 pb-2 pt-1 text-lg font-bold">Which one should we listen to?</h4>
      <ul className="space-y-1.5">
        {model.content.map((m) => <li key={m.id}><button type="button" className="wb-pick flex items-center gap-3 bg-white!" onClick={() => ask.mutate(m.id)}><MaterialIcon type={m.sourceType} className="h-5 w-5 shrink-0" /><span className="min-w-0 flex-1 text-lg font-bold leading-tight">{m.title}</span></button></li>)}
      </ul>
    </section>
  );
  return <Do onClick={() => setPicking(true)}><Sparkles className="h-5 w-5" aria-hidden="true" /> Find {what} for me</Do>;
}

export function Assets({ model }: { model: FullModel }) {
  const key = `model-assets-${model.slug}`;
  const update = useModelUpdate(model.slug);
  const vault = useVault(model.name);
  const [kindId, setKindId] = useState("patterns");
  const [kept, setKept] = useState<Record<string, Kept[]>>(() => readStored(key, {}));
  const [draft, setDraft] = useState({ content: "", context: "" });
  const [adding, setAdding] = useState(false);
  const [dropping, setDropping] = useState<Pattern | null>(null);
  const [busy, run] = useBusy();

  const kind = ASSETS.find((k) => k.id === kindId)!;
  const own = (k: AssetKind) => (k.patternType ? model.patterns.filter((p) => p.type === k.patternType) : []);
  const theirs = own(kind);
  const mine = kept[kind.id] ?? [];
  const tags = [kind.id, kind.label];

  const change = (edit: (list: Kept[]) => Kept[]) => setKept((all) => {
    const next = { ...all, [kind.id]: edit(all[kind.id] ?? []) };
    store(key, next);
    return next;
  });
  const vaultIt = async (id: string, content: string) => {
    await vault.save({ type: kind.vaultType, content, tags });
    change((list) => list.map((k) => (k.id === id ? { ...k, savedToVault: true } : k)));
  };
  const keep = async (content: string, context: string, toVault: boolean) => {
    const id = crypto.randomUUID();
    change((list) => [{ id, content, context, savedToVault: false, savedAt: new Date().toISOString() }, ...list]);
    if (toVault) await vaultIt(id, content);
  };
  const add = (toVault: boolean) => run(async () => {
    const { content, context } = draft;
    setDraft({ content: "", context: "" });
    await keep(content.trim(), context.trim(), toVault);
  });
  const drop = () => run(async () => {
    if (!dropping) return;
    await apiFetch(`/api/models/${model.slug}/patterns/${dropping.id}`, { method: "DELETE" });
    update((m) => ({ ...m, patterns: m.patterns.filter((p) => p.id !== dropping.id), patternCount: Math.max(0, m.patternCount - 1) }));
    setDropping(null);
  });
  const pick = (id: string) => { setKindId(id); setDraft({ content: "", context: "" }); };
  const total = (k: AssetKind) => own(k).length + (kept[k.id]?.length ?? 0);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[17rem_1fr] lg:gap-4" style={{ "--hue": KINDS[kind.vaultType].hue } as CSSProperties}>
      <nav aria-label="Kinds of asset" className="hidden rounded-[2rem] bg-card p-3 lg:block">
        {ASSETS.map((k) => (
          <button key={k.id} type="button" className="md-kind" aria-pressed={k.id === kind.id} onClick={() => pick(k.id)} style={{ "--hue": KINDS[k.vaultType].hue } as CSSProperties}>
            <k.icon aria-hidden="true" /><span className="flex-1">{k.label}</span>{total(k) > 0 && <span className="tabular-nums">{total(k)}</span>}
          </button>
        ))}
      </nav>
      <select aria-label="Kind of asset" className="min-h-14 w-full rounded-full border-r-[1.25rem] border-transparent bg-card pl-6 text-lg font-bold lg:hidden" value={kind.id} onChange={(e) => pick(e.target.value)}>
        {ASSETS.map((k) => <option key={k.id} value={k.id}>{k.label}{total(k) ? ` (${total(k)})` : ""}</option>)}
      </select>

      <section key={kind.id} className="ar-flood space-y-5 rounded-[2rem] p-5 text-[#0D0D0D] md:p-8">
        <header className="flex items-start gap-4">
          <div className="min-w-0 flex-1"><h2 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">{kind.label}</h2><p className="mt-3 text-lg font-semibold leading-snug">{kind.text}</p></div>
          <kind.icon className="h-12 w-12 shrink-0 md:h-16 md:w-16" strokeWidth={1.75} aria-hidden="true" />
        </header>

        {theirs.length > 0 && <ul className="space-y-3">{theirs.map((p, i) => <PatternNote key={p.id} pattern={p} vault={vault} tags={tags} delay={i + 2} onDelete={() => setDropping(p)} />)}</ul>}

        {mine.length > 0 && (
          <ul className="space-y-2">
            {mine.map((k) => (
              <li key={k.id} className="md-note ar-rise flex flex-wrap items-center gap-x-3 gap-y-1 p-3 pl-5">
                <div className="min-w-0 flex-1 basis-64 py-1.5"><p className="text-lg font-bold leading-snug">{k.content}</p>{k.context && <p className="mt-0.5 font-medium">{k.context}</p>}</div>
                <div className="flex items-center">
                  <ToVault saved={vault.has(k.content)} onSave={() => vaultIt(k.id, k.content)} />
                  <button type="button" onClick={() => change((list) => list.filter((x) => x.id !== k.id))} aria-label="Remove" className={ICON}><Trash2 className="h-5 w-5" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {kind.id === "patterns" ? <Do onClick={() => setAdding(true)}><Plus className="h-5 w-5" aria-hidden="true" /> Add a pattern</Do> : (
          <>
            {model.content.length > 0 && <Extract model={model} kind={kind} onKeep={(s, toVault) => keep(s.content, s.context, toVault)} />}
            <div className="space-y-2">
              <h3 className="text-lg font-bold">Or write one down</h3>
              <Field label={kind.label} rows={2} placeholder={kind.example} value={draft.content} onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))} />
              {kind.withContext && <input aria-label="Where or when" className="wb-field" placeholder="Where or when, if you know" value={draft.context} onChange={(e) => setDraft((d) => ({ ...d, context: e.target.value }))} />}
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" className="wb-less bg-[#0D0D0D]! text-white disabled:opacity-55" disabled={busy || !draft.content.trim()} onClick={() => add(true)}><Archive className="h-4 w-4" aria-hidden="true" /> Keep and vault</button>
                <button type="button" className="wb-less disabled:opacity-55" disabled={busy || !draft.content.trim()} onClick={() => add(false)}>Keep it here</button>
              </div>
            </div>
          </>
        )}
      </section>

      {adding && <AddPattern slug={model.slug} onClose={() => setAdding(false)} onAdded={(p) => { update((m) => ({ ...m, patterns: [...m.patterns, p], patternCount: m.patternCount + 1 })); vault.refresh(); }} />}
      {dropping && <Confirm title={`Delete ${dropping.name}?`} action="Delete" busy={busy} onConfirm={drop} onClose={() => setDropping(null)}>It leaves this model. A copy in your Vault stays there.</Confirm>}
    </div>
  );
}

