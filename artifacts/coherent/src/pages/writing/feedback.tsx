import { useState, type CSSProperties } from "react";
import { ArrowRight, Check, PenLine, Quote, Users } from "lucide-react";
import { Person, type Expression } from "@/components/practice/person";
import { scoreColor, useCountUp } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { KIND_LOOK, WRITER_COLORS } from "./look";
import { changePiece, toolId, useKept } from "./saved";
import { KeepButton } from "./tool";
import { SKILLS, type Piece, type Skill, type Step } from "./types";
import { cut, isUsed, marksIn } from "./words";

const NAMES: Record<Skill, string> = { structure: "Structure", clarity: "Clarity", vocabulary: "Vocabulary", flow: "Flow", voice: "Voice", impact: "Impact" };
const GOOD = "#4ADE80";
const FIX = "#FFC72C";

/** What the writer, and the person it was for, made of a draft. */
export function Feedback({ piece, onStep }: { piece: Piece; onStep: (step: Step) => void }) {
  const [at, setAt] = useState(piece.drafts.length - 1);
  const [on, setOn] = useState<number | null>(null);
  const draft = piece.drafts[Math.min(at, piece.drafts.length - 1)];
  const before = piece.drafts[at - 1];
  const { score } = draft;
  const writer = piece.writers[draft.writer] ?? piece.writers[0];
  const model = piece.models[draft.writer];
  const first = writer.name.split(" ")[0];
  const shown = useCountUp(score.overall);
  const kept = useKept();
  const face: Expression = score.overall >= 80 ? "impressed" : score.overall >= 65 ? "nodding" : score.overall >= 50 ? "neutral" : "skeptical";

  const offered = model?.tools ?? [];
  const isIn = (name: string) => score.patterns.some((p) => p.name === name);
  const used = [...offered, ...kept.filter((k) => !offered.some((t) => toolId(t) === k.id))].filter((t) => isUsed(t, draft.text) || (t.kind === "pattern" && isIn(t.name)));
  const missed = offered.filter((t) => !used.includes(t));
  const notes = score.notes.map((n, i) => ({ ...n, i }));
  const pick = (i: number) => {
    setOn(i);
    document.getElementById(`wr-note-${i}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const again = () => {
    // The draft you had read is the one to build on, unless you've begun another.
    changePiece(piece.id, (p) => ({ step: "write", draft: p.draft.trim() ? p.draft : draft.text }));
  };

  return (
    <div className="space-y-4">
      {piece.drafts.length > 1 && (
        <div className="ar-groups" role="radiogroup" aria-label="Draft">
          {piece.drafts.map((d, i) => <button key={d.at} type="button" role="radio" aria-checked={i === at} onClick={() => { setAt(i); setOn(null); }}>Draft {i + 1} <span>{d.score.overall}</span></button>)}
        </div>
      )}
      <header className="wr-hero">
        <div className="grid gap-8 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
          <div>
            <h1 className="text-lg font-bold">{piece.brief.title}</h1>
            <div className="mt-5 flex items-start gap-4">
              <Person color={WRITER_COLORS[draft.writer % 3]} index={draft.writer + 1} emotion={face} className="h-16 w-16 md:h-24 md:w-24" />
              <blockquote className="max-w-2xl"><p className="text-xl font-bold leading-snug text-pretty md:text-2xl">{score.summary}</p><footer className="mt-2 font-semibold text-white/80">{writer.name}</footer></blockquote>
            </div>
          </div>
          <p className="wr-score" aria-label={`${score.overall} out of 100`}><b>{shown}</b>{before && <span>{score.overall - before.score.overall >= 0 ? "+" : "−"}{Math.abs(score.overall - before.score.overall)} on the last draft</span>}</p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl bg-secondary p-6 text-[#0D0D0D] md:p-8">
          <h2 className="font-bold">What your reader thinks</h2>
          <p className="mt-3 font-serif text-2xl font-bold leading-snug text-pretty">“{score.reader.replace(/^[“"]|[”"]$/g, "")}”</p>
          <p className="mt-3 font-semibold">{piece.brief.reader}</p>
          {score.changed && <><h2 className="mt-8 border-t border-black/20 pt-5 font-bold">Since the last draft</h2><p className="mt-1 text-lg font-semibold leading-snug">{score.changed}</p></>}
        </section>
        <section className="rounded-3xl bg-card p-6 md:p-8">
          <h2 className="sr-only">Six skills</h2>
          <dl className="space-y-4">
            {SKILLS.map((s, i) => (
              <div key={s} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3">
                <dt className="font-semibold">{NAMES[s]}</dt>
                <div className="relative h-3 rounded-full bg-muted" aria-hidden="true"><div className="ar-fill h-full rounded-full" style={{ width: `${score.skills[s]}%`, background: scoreColor(score.skills[s]), "--i": i } as CSSProperties} />{before && <i className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-white" style={{ left: `${before.score.skills[s]}%` }} />}</div>
                <dd className="text-right text-2xl font-bold tracking-tight tabular-nums">{score.skills[s]}</dd>
              </div>
            ))}
          </dl>
          {before && <p className="mt-4 text-sm text-muted-foreground">The white marks are your last draft.</p>}
        </section>
      </div>

      {score.borrowed >= 25 && <p className="rounded-3xl bg-card p-5 text-lg font-semibold leading-snug">About {score.borrowed}% of this is {first}'s own wording. Copying is a fine way to start. For the next draft, keep the structure and swap in your own words.</p>}

      <section className="grid gap-6 pt-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="wr-sheet wr-sheet-study">
          <h2 className="text-[15px] font-bold text-black/60">Your draft, marked by {first}</h2>
          <p className="wr-prose mt-5">
            {cut(draft.text, marksIn(draft.text, notes)).map((run, j) => {
              const note = run.on[0];
              return note ? <span key={j} role="button" tabIndex={0} aria-label={`${run.text}. Note ${note.i + 1}`} className={cn("wr-tap wr-noted", on === note.i && "wr-noted-on")} style={{ "--back": note.good ? GOOD : FIX, "--under": "transparent" } as CSSProperties} onClick={() => pick(note.i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(note.i); } }}>{run.text}<sup aria-hidden="true">{note.i + 1}</sup></span> : run.text;
            })}
          </p>
        </div>
        <ol className="space-y-2">
          {notes.map((n) => (
            <li key={n.i} id={`wr-note-${n.i}`} className="wr-note" data-on={on === n.i || undefined} style={{ "--hue": n.good ? GOOD : FIX } as CSSProperties}>
              <button type="button" onClick={() => setOn(on === n.i ? null : n.i)}><b className="wr-number">{n.i + 1}</b><span><span className="sr-only">{n.good ? "Works: " : "Change: "}</span>{n.note}{n.better && <span className="mt-2 block font-serif text-[1.0625rem] text-foreground">{n.better}</span>}</span></button>
            </li>
          ))}
        </ol>
      </section>

      {score.rework && (
        <section className="grid gap-px overflow-hidden rounded-[2rem] md:grid-cols-2">
          <div className="bg-card p-6 md:p-8"><h2 className="font-bold text-muted-foreground">You wrote</h2><p className="mt-3 font-serif text-xl leading-snug">{score.rework.quote}</p></div>
          <div className="bg-white p-6 text-[#0D0D0D] md:p-8"><h2 className="font-bold text-black/60">{first} would write</h2><p className="mt-3 font-serif text-xl leading-snug">{score.rework.text}</p>{score.rework.why && <p className="mt-4 font-semibold leading-snug">{score.rework.why}</p>}</div>
        </section>
      )}

      {offered.length > 0 && (
        <section className="rounded-3xl bg-card p-6 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">{used.length ? `You put ${used.length} to work` : "None put to work yet"}</h2>
          {used.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{used.map((t) => <li key={toolId(t)} className="wr-used" style={{ "--hue": KIND_LOOK[t.kind].hue } as CSSProperties}><Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />{t.name}</li>)}</ul>}
          {missed.length > 0 && <><h3 className="mt-6 font-bold text-muted-foreground">Still on the bench</h3><ul className="mt-3 flex flex-wrap gap-2">{missed.map((t) => <li key={toolId(t)} className="wr-missed" style={{ "--hue": KIND_LOOK[t.kind].hue } as CSSProperties}>{t.name}<KeepButton tool={t} from={`${writer.name}, “${model?.title}”`} /></li>)}</ul></>}
        </section>
      )}

      <section className="rounded-[2rem] bg-primary p-6 text-[#0D0D0D] md:p-10">
        <h2 className="text-lg font-bold">For the next draft</h2>
        <p className="mt-2 max-w-3xl text-2xl font-bold leading-tight tracking-tight text-pretty md:text-3xl">{score.next}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="wr-dark" onClick={again}><PenLine className="h-5 w-5" aria-hidden="true" /> Write the next draft <ArrowRight className="h-5 w-5" aria-hidden="true" /></button>
          <button type="button" className="wr-light" onClick={() => onStep("study")}><Quote className="h-5 w-5" aria-hidden="true" /> Read {piece.writers[piece.chosen ?? 0].name.split(" ")[0]}'s again</button>
          <button type="button" className="wr-light" onClick={() => onStep("writers")}><Users className="h-5 w-5" aria-hidden="true" /> Learn from another writer</button>
        </div>
      </section>
    </div>
  );
}
