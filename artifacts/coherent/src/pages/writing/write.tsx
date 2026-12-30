import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Eye, Info, Loader2, Search, Send } from "lucide-react";
import { Person } from "@/components/practice/person";
import { useBusy } from "@/components/practice/workbench";
import { apiFetch } from "@/lib/api";
import { faceFor, KIND_LOOK, WRITER_COLORS } from "./look";
import { useRoom } from "./room";
import { changePiece, countUse, toolId, useKept } from "./saved";
import { structureOf } from "./study";
import { ToolCard } from "./tool";
import type { Draft, Kind, Model, Part, Piece, Score, Tool, Way } from "./types";
import { countWords, isUsed, joinUp, shareOut } from "./words";

const WAYS: { id: Way; label: string; about: string }[] = [
  { id: "parts", label: "Part by part", about: "Follow a structure, one box for each part." },
  { id: "page", label: "Open page", about: "A blank page, with your words and phrases beside it." },
  { id: "memory", label: "From memory", about: "Everything is put away. See what stayed with you." },
];

type VaultItem = { id: number; type: string; name: string; content: string; formula: string; explanation: string; examples: string[] };
const VAULT_KIND: Record<string, Kind> = { vocabulary: "word", phrase: "phrase", connector: "phrase", template: "phrase", pattern: "pattern", structure: "pattern", tone_shift: "pattern" };
const fromVault = (v: VaultItem): Tool => {
  const kind = VAULT_KIND[v.type] ?? "pattern";
  return { kind, name: kind === "phrase" ? v.content || v.name : v.name, quote: "", meaning: v.explanation, use: v.formula || (kind === "pattern" ? v.content : ""), example: v.examples?.[0] ?? "" };
};

type Source = "piece" | "kept" | "vault";
const MOST_SHOWN = 40;

/** Words, phrases and patterns within reach. Pressing one puts it where the cursor is. */
function Bench({ tools, kept, text, onInsert, onOpen }: { tools: Tool[] | undefined; kept: Tool[]; text: string; onInsert: (t: Tool) => void; onOpen: (t: Tool) => void }) {
  const [source, setSource] = useState<Source>("piece");
  const [search, setSearch] = useState("");
  const vault = useQuery({ queryKey: ["writing-vault"], enabled: source === "vault", throwOnError: false, queryFn: async () => ((await (await apiFetch("/api/vault/items", { quiet: true })).json()) as VaultItem[]).map(fromVault) });
  const from = source === "piece" ? tools ?? [] : source === "kept" ? kept.filter((t) => t.kind !== "structure") : vault.data ?? [];
  const wanted = search.trim().toLowerCase();
  const found = from.filter((t) => source === "piece" || !wanted || `${t.name} ${t.meaning}`.toLowerCase().includes(wanted));
  return (
    <section id="wr-bench" className="scroll-mt-4">
      <h2 className="text-xl font-bold tracking-tight">Put these to work</h2>
      <div className="wr-sources" role="radiogroup" aria-label="Where from">
        {([["piece", "This piece"], ["kept", "Word bank"], ["vault", "Vault"]] as const).map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={source === id} onClick={() => setSource(id)}>{label}</button>)}
      </div>
      {source !== "piece" && from.length > 8 && <label className="wr-find"><Search className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" /><input type="search" aria-label="Search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>}
      <div className="wr-bench-list">
        {(["phrase", "word", "pattern"] as const).map((kind) => {
          const mine = found.filter((t) => t.kind === kind);
          if (!mine.length) return null;
          const look = KIND_LOOK[kind];
          return (
            <div key={kind} style={{ "--hue": look.hue } as CSSProperties}>
              <h3><i aria-hidden="true" />{look.many}{kind === "pattern" && <span>Press to see the formula</span>}</h3>
              <ul>
                {mine.slice(0, MOST_SHOWN).map((t, i) => {
                  const used = isUsed(t, text);
                  return (
                    <li key={`${toolId(t)}${i}`} data-used={used || undefined}>
                      <button type="button" title={t.meaning} onClick={() => (kind === "pattern" ? onOpen(t) : onInsert(t))}>{used && <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-label="Used" />}{t.name}</button>
                      {kind !== "pattern" && <button type="button" aria-label={`About ${t.name}`} onClick={() => onOpen(t)}><Info className="h-4 w-4" /></button>}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {!found.length && (
          <p className="py-3 leading-snug text-muted-foreground">
            {source === "piece" ? "The page hasn't been marked yet. Go back to Study for a moment."
              : source === "vault" && vault.isFetching ? "Opening the Vault"
              : source === "vault" && vault.isError ? "The Vault didn't open. Try again in a moment."
              : wanted ? `Nothing matches “${search}”.`
              : source === "kept" ? "Nothing kept yet. Press the bookmark beside anything you like in Study." : "The Vault is empty."}
          </p>
        )}
      </div>
    </section>
  );
}

/** Ask the writer about what you have so far. They answer without writing it for you. */
function Shoulder({ piece, index, draft, part }: { piece: Piece; index: number; draft: () => string; part: () => string }) {
  const writer = piece.writers[index];
  const first = writer.name.split(" ")[0];
  const [question, setQuestion] = useState("");
  const [says, setSays] = useState("");
  const [busy, run] = useBusy();
  const { ask, halt } = useRoom();
  const send = () => run(async () => {
    const d = await ask<{ says: string }>("nudge", { brief: piece.brief, writer, draft: draft(), part: part(), question: question.trim() });
    if (d) { setSays(d.says); setQuestion(""); }
  });
  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center gap-3">
        <Person color={WRITER_COLORS[index % 3]} index={index + 1} emotion={busy ? "skeptical" : faceFor(writer.face)} speaking={false} className="h-12 w-12" />
        <h2 className="font-bold leading-tight">{busy ? `${first} is reading` : `Stuck? Ask ${first}`}</h2>
      </div>
      {says && <p key={says} className="ar-rise mt-3 leading-snug" role="status">{says}</p>}
      <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input value={question} maxLength={500} onChange={(e) => setQuestion(e.target.value)} aria-label={`Ask ${first}`} placeholder="Or just press for a nudge" className="h-12 min-w-0 flex-1 rounded-full bg-muted px-4 font-medium outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-secondary" />
        <button type="submit" disabled={busy} aria-label={question.trim() ? "Send" : "Get a nudge"} className="wr-send">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}</button>
      </form>
      {halt}
    </section>
  );
}

/** A box that grows with what's in it. */
function Page({ value, onChange, onFocus, label, placeholder, rows, className = "" }: { value: string; onChange: (v: string) => void; onFocus: (el: HTMLTextAreaElement) => void; label: string; placeholder: string; rows: number; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    const main = el?.closest("main");
    if (!el) return;
    // Measuring it would otherwise make a long page jump.
    const at = main?.scrollTop;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
    if (main && at !== undefined) main.scrollTop = at;
  }, [value]);
  return <textarea ref={ref} rows={rows} value={value} aria-label={label} placeholder={placeholder} maxLength={16000} spellCheck onChange={(e) => onChange(e.target.value)} onFocus={(e) => onFocus(e.currentTarget)} className={`wr-page ${className}`} />;
}

export function Write({ piece, index, model }: { piece: Piece; index: number; model: Model }) {
  const writer = piece.writers[index];
  const first = writer.name.split(" ")[0];
  const keptTools = useKept();
  const { ask, halt } = useRoom();
  const [busy, run] = useBusy();
  const [open, setOpen] = useState<Tool | null>(null);
  const [peek, setPeek] = useState<number | null>(null);

  const own = structureOf(model);
  const shapes = [{ name: `${own.name} (${first}'s)`, parts: own.parts ?? [] }, ...keptTools.filter((t) => t.kind === "structure" && t.parts?.length && t.name !== own.name).map((t) => ({ name: t.name, parts: t.parts ?? [] }))];
  const shape = piece.shape ?? shapes[0];
  const theirs = !piece.shape;

  const [way, setWay] = useState<Way>(piece.way);
  const [sections, setSections] = useState(() => (piece.way === "parts" ? shareOut(piece.draft, shape.parts.length) : [piece.draft]));
  const text = way === "parts" ? joinUp(sections) : sections[0];
  const words = countWords(text);

  // Saved a moment after you stop, and when you leave.
  const latest = useRef(text);
  latest.current = text;
  const saved = useRef(piece.draft);
  const save = useCallback(() => {
    if (saved.current === latest.current) return;
    saved.current = latest.current;
    changePiece(piece.id, () => ({ draft: latest.current }));
  }, [piece.id]);
  useEffect(() => { const t = setTimeout(save, 600); return () => clearTimeout(t); }, [text, save]);
  useEffect(() => {
    window.addEventListener("pagehide", save);
    return () => { window.removeEventListener("pagehide", save); save(); };
  }, [save]);

  const box = useRef<{ el: HTMLTextAreaElement; at: number } | null>(null);
  const set = (i: number, value: string) => setSections((all) => all.map((s, j) => (j === i ? value : s)));

  const lay = (next: Way, parts: Part[]) => { box.current = null; setPeek(null); setSections(next === "parts" ? shareOut(text, parts.length) : [text]); };
  const changeWay = (next: Way) => { lay(next, shape.parts); setWay(next); changePiece(piece.id, () => ({ way: next })); };
  const changeShape = (i: number) => { const next = i ? shapes[i] : undefined; lay("parts", (next ?? shapes[0]).parts); changePiece(piece.id, () => ({ shape: next })); };

  const insert = (tool: Tool) => {
    const at = box.current?.el.isConnected ? box.current : null;
    const i = at?.at ?? (way === "parts" ? Math.max(0, sections.findIndex((s) => !s.trim())) : 0);
    const now = sections[i] ?? "";
    const from = at ? at.el.selectionStart : now.length;
    const to = at ? at.el.selectionEnd : now.length;
    const before = now.slice(0, from);
    const gap = before && !/\s$/.test(before) ? " " : "";
    const after = now.slice(to);
    const put = `${gap}${tool.name}${after && !/^[\s,.;:!?]/.test(after) ? " " : ""}`;
    set(i, before + put + after);
    setOpen(null);
    const el = at?.el;
    if (el) requestAnimationFrame(() => {
      el.focus();
      // The gap in a phrase is where your words go.
      const blank = put.indexOf("…");
      if (blank >= 0) el.setSelectionRange(from + blank, from + blank + 1);
      else el.setSelectionRange(from + put.length, from + put.length);
    });
  };

  const offered = useMemo(() => (model.tools ?? []).filter((t) => t.kind !== "pattern"), [model.tools]);
  const usedNow = offered.filter((t) => isUsed(t, text)).length;
  const last = piece.drafts.at(-1);

  const finish = () => run(async () => {
    save();
    const score = await ask<Score>("score", { brief: piece.brief, writer, model, tools: model.tools ?? [], draft: text, ...(last && { before: { draft: last.text, skills: last.score.skills } }) });
    if (!score) return;
    const used = [...(model.tools ?? []), ...keptTools].filter((t) => isUsed(t, text) || score.patterns.some((p) => p.name === t.name));
    countUse([...new Set(used.map(toolId))]);
    const draft: Draft = { text, at: Date.now(), writer: index, score };
    changePiece(piece.id, (p) => ({ drafts: [...p.drafts, draft], step: "feedback" }));
  });

  const focused = (i: number) => (el: HTMLTextAreaElement) => { box.current = { el, at: i }; };
  const progress = Math.min(100, Math.round((100 * words) / piece.brief.words));

  return (
    <div>
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-balance md:text-5xl">{piece.brief.title}</h1>
      <p className="mt-2 max-w-3xl text-muted-foreground text-pretty">{piece.brief.task} <span className="inline-flex items-center gap-1.5 font-semibold text-foreground"><Eye className="h-4 w-4" aria-hidden="true" />{piece.brief.reader}</span></p>

      <div className="wr-ways" role="radiogroup" aria-label="How you want to write">
        {WAYS.map((w) => <button key={w.id} type="button" role="radio" aria-checked={way === w.id} onClick={() => way !== w.id && changeWay(w.id)}><b>{w.label}</b><span>{w.about}</span></button>)}
      </div>

      {last && way !== "memory" && <p className="mt-4 rounded-2xl bg-card p-4 font-semibold leading-snug"><span className="text-muted-foreground">Work on this: </span>{last.score.next}</p>}

      <div className={way === "memory" ? "mx-auto mt-5 max-w-3xl" : "mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]"}>
        <div className="min-w-0">
          <div className="wr-sheet wr-sheet-write">
            {way === "parts" ? (
              <>
                {shapes.length > 1 && (
                  <label className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 font-bold">Structure
                    <select className="wr-select" value={Math.max(0, theirs ? 0 : shapes.findIndex((s, i) => i > 0 && s.name === shape.name))} onChange={(e) => changeShape(Number(e.target.value))}>{shapes.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</select>
                  </label>
                )}
                {shape.parts.map((part, i) => (
                  <section key={`${shape.name}${i}`} className="wr-box" data-done={Boolean(sections[i]?.trim()) || undefined}>
                    <header>
                      <b className="wr-number">{i + 1}</b>
                      <span className="flex-1"><b>{part.name}</b> {part.does}</span>
                      {theirs && <button type="button" aria-expanded={peek === i} onClick={() => setPeek(peek === i ? null : i)}>{peek === i ? "Hide" : `See ${first}'s`}</button>}
                    </header>
                    {peek === i && <p className="wr-peeked">{model.parts[i]?.text}</p>}
                    <Page rows={2} label={part.name} placeholder={i === 0 && !text ? "Start here" : ""} value={sections[i] ?? ""} onChange={(v) => set(i, v)} onFocus={focused(i)} />
                  </section>
                ))}
              </>
            ) : <Page rows={12} className="wr-page-open" label="Your piece" placeholder="Start anywhere" value={sections[0]} onChange={(v) => set(0, v)} onFocus={focused(0)} />}
          </div>
          <div className="wr-foot">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-4"><span><b className="text-xl tabular-nums">{words}</b> of about {piece.brief.words} words</span>{way !== "memory" && offered.length > 0 && <span className="text-muted-foreground">{usedNow} of {offered.length} words and phrases used</span>}</p>
              <span className="wr-meter" aria-hidden="true"><i style={{ width: `${progress}%` }} /></span>
            </div>
            {way !== "memory" && <button type="button" className="wr-chip bg-muted! xl:hidden" onClick={() => document.getElementById("wr-bench")?.scrollIntoView({ behavior: "smooth" })}>Words and phrases</button>}
            <button type="button" className="wr-go" disabled={busy || words < 8} onClick={finish}>{busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {first} is reading</> : <>Get feedback <ArrowRight className="h-5 w-5" aria-hidden="true" /></>}</button>
          </div>
        </div>

        {way !== "memory" && (
          <aside className="space-y-6">
            <Bench tools={model.tools} kept={keptTools} text={text} onInsert={insert} onOpen={setOpen} />
            <Shoulder piece={piece} index={index} draft={() => latest.current} part={() => { const p = way === "parts" && box.current ? shape.parts[box.current.at] : null; return p ? `${p.name}. ${p.does}` : ""; }} />
          </aside>
        )}
      </div>
      {open && <ToolCard tool={open} from={`${writer.name}, “${model.title}”`} ask={ask} onClose={() => setOpen(null)} onUse={open.kind === "word" || open.kind === "phrase" ? () => insert(open) : undefined} />}
      {halt}
    </div>
  );
}

