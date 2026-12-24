import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, Trash2, X } from "lucide-react";
import { kindLook } from "@/components/practice/kinds";
import { Do, Less, Point, Score, clock } from "@/components/practice/workbench";
import { cn } from "@/lib/utils";
import type { TranscriptSegment } from "../data";
import { MARKS, MARK_COLORS, type Analysis, type Highlight, type Mined } from "./study";

export const ROUND = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10";

export function Head({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <header>
      <h2 className="text-3xl font-bold leading-none tracking-tight">{title}{!!count && <span className="ml-2 tabular-nums opacity-65">{count}</span>}</h2>
      {children && <p className="mt-2.5 font-semibold leading-snug text-pretty">{children}</p>}
    </header>
  );
}

// ── Script ───────────────────────────────────────────────────────────────────

export function ScriptPanel({ segments, time, loading, hasText, onGenerate, onSeek, onMine, onNote, onClip }: {
  segments: TranscriptSegment[]; time: number; loading: boolean; hasText: boolean; onGenerate: () => void; onSeek: (t: number) => void;
  onMine: (text: string) => void; onNote: (text: string, at: number) => void; onClip: (segments: TranscriptSegment[]) => void;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  const active = time > 0 ? segments.findIndex((s) => time >= s.start && time <= s.end) : -1;
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => { activeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [active]);

  if (loading) return <div className="space-y-5"><Head title="Script">Writing out the script. A long recording can take a minute.</Head><div className="lb-lines" role="status" aria-label="Working"><i /><i /><i /><i /><i /></div></div>;
  if (!segments.length) {
    return (
      <div className="space-y-5">
        <Head title="Script">{hasText ? "The text is on the page. Make a study outline of it here, or get timed lines from a recording." : "Get the captions of a YouTube video, a transcript of a recording you upload, or an outline of a text."}</Head>
        <Do onClick={onGenerate}>{hasText ? "Outline it" : "Get the script"}</Do>
      </div>
    );
  }

  const chosen = [...picked].sort((a, b) => a - b).map((i) => segments[i]).filter(Boolean);
  const text = chosen.map((s) => s.text.trim()).join(" ");
  const done = (work: () => void) => { work(); setPicked([]); };

  return (
    <div className="flex min-h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3"><Head title="Script">Tap the lines you want to keep. Tap a time to jump to it.</Head><Less className="shrink-0" onClick={onGenerate}>Redo</Less></div>
      <ul className="-mx-2 flex-1 space-y-1">
        {segments.map((s, i) => (
          <li key={i} ref={i === active ? activeRef : undefined} className="flex items-start gap-1">
            <button type="button" onClick={() => onSeek(s.start)} aria-label={`Jump to ${clock(s.start)}`} data-active={i === active || undefined} className="lb-time">{clock(s.start)}</button>
            <button type="button" aria-pressed={picked.includes(i)} onClick={() => setPicked((p) => (p.includes(i) ? p.filter((n) => n !== i) : [...p, i]))} className="lb-line">{s.text.trim()}</button>
          </li>
        ))}
      </ul>
      {chosen.length > 0 && (
        <div className="wb-pop sticky bottom-3 flex lg:bottom-0 items-center gap-1 rounded-full bg-[#0D0D0D] p-1 text-white">
          <button type="button" className="lb-act bg-primary text-[#0D0D0D]" onClick={() => done(() => onMine(text))}>Mine</button>
          <button type="button" className="lb-act" onClick={() => done(() => onNote(text, chosen[0].start))}>Note</button>
          <button type="button" className="lb-act" onClick={() => done(() => onClip(chosen))}>{chosen.length > 1 ? "Save clips" : "Save clip"}</button>
          <button type="button" className={`${ROUND} hover:bg-white/15!`} onClick={() => setPicked([])} aria-label="Clear the selection"><X className="h-5 w-5" /></button>
        </div>
      )}
    </div>
  );
}

// ── Analysis ─────────────────────────────────────────────────────────────────

export function AnalysisPanel({ analysis, loading, ready, onAnalyse }: { analysis: Analysis | null; loading: boolean; ready: boolean; onAnalyse: () => void }) {
  if (!analysis) {
    return (
      <div className="space-y-5">
        <Head title="Analysis">See how it works: the patterns, the persuasion, the tone and the strongest lines.</Head>
        <Do busy={loading} busyLabel="Reading it closely…" disabled={!ready} onClick={onAnalyse}>Analyze it</Do>
        {!ready && <p className="font-semibold">It needs some text first. Get the script, then come back.</p>}
      </div>
    );
  }
  const card = "ar-rise rounded-3xl bg-white p-5 leading-snug font-medium";
  return (
    <div className="space-y-5">
      <Head title="Analysis" />
      <Score value={analysis.communicationScore}><p>{analysis.summary}</p></Score>
      {!!analysis.patterns?.length && (
        <section className="space-y-2">
          <h3 className="text-xl font-bold tracking-tight">Patterns</h3>
          {analysis.patterns.map((p, i) => (
            <div key={i} className={card} style={{ "--i": i } as CSSProperties}>
              <p className="text-lg font-bold leading-tight">{p.name}</p><p className="mt-1">{p.description}</p>
              {p.formula && <p className="mt-3 rounded-2xl bg-[var(--hue)] px-4 py-2.5 font-bold">{p.formula}</p>}
            </div>
          ))}
        </section>
      )}
      {!!analysis.persuasion?.length && (
        <section className="space-y-2">
          <h3 className="text-xl font-bold tracking-tight">Persuasion</h3>
          {analysis.persuasion.map((p, i) => (
            <div key={i} className={card} style={{ "--i": i } as CSSProperties}><p className="text-lg font-bold leading-tight">{p.technique}</p><p className="mt-1 font-semibold">“{p.example}”</p><p className="mt-2">{p.effect}</p></div>
          ))}
        </section>
      )}
      {!!analysis.powerPhrases?.length && (
        <section className="rounded-3xl bg-[#0D0D0D] p-5 text-white">
          <h3 className="text-xl font-bold tracking-tight text-[var(--hue)]">Strongest lines</h3>
          <ul className="mt-3 space-y-3 text-lg font-bold leading-snug">{analysis.powerPhrases.map((p, i) => <li key={i}>“{p}”</li>)}</ul>
        </section>
      )}
      <div className="space-y-4 font-medium leading-snug">
        {analysis.toneAnalysis && <Point title="Tone"><p>{analysis.toneAnalysis}</p></Point>}
        {analysis.structuralBreakdown && <Point title="Structure"><p>{analysis.structuralBreakdown}</p></Point>}
      </div>
      <Less onClick={onAnalyse} disabled={loading}>{loading ? "Reading it again…" : "Analyze again"}</Less>
    </div>
  );
}

// ── Mined ────────────────────────────────────────────────────────────────────

export function MinedPanel({ items, mining, freshId, onPractice }: { items: Mined[]; mining: string; freshId: number | null; onPractice: (item: Mined) => void }) {
  const [open, setOpen] = useState<number | null>(freshId);
  useEffect(() => setOpen(freshId), [freshId]);
  return (
    <div className="space-y-5">
      <Head title="Mined" count={items.length}>{items.length ? undefined : "Select any words on the page and mine them. They're explained, turned into a formula and saved to your Vault."}</Head>
      {mining && (
        <div role="status" className="ar-rise rounded-3xl bg-white p-5"><p className="font-bold">Breaking it down…</p><p className="mt-1 line-clamp-3 font-medium leading-snug">“{mining}”</p></div>
      )}
      <ul className="space-y-2">
        {items.map((item) => {
          const kind = kindLook(item.type);
          const shown = open === item.id;
          return (
            <li key={item.id} className="ar-rise overflow-hidden rounded-3xl bg-[#0D0D0D] text-white" style={{ "--kind": kind.hue } as CSSProperties}>
              <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : item.id)} className="flex w-full items-start gap-3 rounded-3xl p-5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap gap-x-3 text-[15px] font-bold">
                    <span className="text-[var(--kind)]">{kind.one}</span>
                    {item.vaultItemId && <span className="flex items-center gap-1"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> In Vault</span>}
                    {item.timestampSeconds != null && <span className="tabular-nums">{clock(item.timestampSeconds)}</span>}
                  </span>
                  <span className="mt-1 block text-lg font-bold leading-tight">{item.name}</span>
                  <span className={cn("mt-1 font-medium leading-snug text-white/80", shown ? "block" : "line-clamp-2")}>“{item.content}”</span>
                </span>
                <ChevronDown className={cn("mt-1 h-5 w-5 shrink-0 transition-transform duration-300", shown && "rotate-180")} aria-hidden="true" />
              </button>
              {shown && (
                <div className="ar-open space-y-4 px-5 pb-5">
                  {item.explanation && <p className="font-medium leading-snug">{item.explanation}</p>}
                  {item.formula && <p className="rounded-2xl bg-[var(--kind)] px-4 py-3 font-bold leading-snug text-[#0D0D0D]">{item.formula}</p>}
                  {item.vaultItemId && <button type="button" onClick={() => onPractice(item)} className="min-h-11 w-full rounded-full bg-white font-bold text-[#0D0D0D] transition-colors hover:bg-secondary">Practice it</button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── Highlights ───────────────────────────────────────────────────────────────

export function MarksPanel({ highlights, onDelete }: { highlights: Highlight[]; onDelete: (id: number) => void }) {
  return (
    <div className="space-y-5">
      <Head title="Highlights" count={highlights.length}>{highlights.length ? undefined : "Select words on the page and pick a colour for what they are."}</Head>
      {!highlights.length && (
        <ul className="space-y-1.5">{MARK_COLORS.map((c) => <li key={c} className="w-fit rounded-xl px-4 py-2 text-lg font-bold outline-2 outline-black" style={{ background: MARKS[c].hue }}>{MARKS[c].label}</li>)}</ul>
      )}
      <ul className="space-y-2">
        {highlights.map((h) => (
          <li key={h.id} className="ar-rise flex items-start gap-1 rounded-3xl bg-white py-2 pl-5 pr-2">
            <div className="min-w-0 flex-1 py-2">
              <p className="text-[15px] font-bold">{MARKS[h.color].label}</p>
              <p className="mt-1 break-words font-semibold leading-relaxed"><span className="wb-mark" style={{ "--hue": MARKS[h.color].hue, "--i": 0 } as CSSProperties}>{h.text}</span></p>
            </div>
            <button type="button" className={ROUND} onClick={() => onDelete(h.id)} aria-label="Remove this highlight"><Trash2 className="h-[1.125rem] w-[1.125rem]" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
