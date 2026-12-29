import { useEffect, useRef, type CSSProperties } from "react";
import { findLens } from "@workspace/lenses";
import { Plus, X } from "lucide-react";
import { useLocation } from "wouter";
import { useCountUp } from "@/components/practice/ui";
import { hueOf, movesOf, stopsOf } from "./look";
import { Curve } from "./parts";
import { dayFromNow, niceDay, saveThought, type Habit, type Thought } from "./saved";

const HABITS: { id: Habit; name: string }[] = [
  { id: "clear", name: "Saying what you mean" },
  { id: "evidence", name: "Giving reasons you can check" },
  { id: "otherSide", name: "Facing the other side" },
  { id: "honest", name: "Knowing how sure to be" },
];
const LATER = [{ days: 7, label: "In a week" }, { days: 30, label: "In a month" }, { days: 90, label: "In three months" }];
const TURNED_OUT = { right: "You looked back, and you were right.", partly: "You looked back, and you were partly right.", wrong: "You looked back, and you were wrong. That's worth knowing." };

function headline(moved: number, end: number) {
  if (Math.abs(moved) < 5) return "You held your ground.";
  if (end <= 20 && moved < 0) return "You changed your mind.";
  return moved > 0 ? "You grew surer." : end < 50 ? "You're leaning away." : "You're less sure now.";
}

function LookBack({ thought }: { thought: Thought }) {
  const set = (checkOn: string | undefined) => saveThought({ ...thought, checkOn });
  return (
    <section className="pr-section">
      <h2 className="pr-head">Were you right?</h2>
      {thought.outcome ? <p className="pr-body mt-4">{TURNED_OUT[thought.outcome]}</p> : thought.checkOn ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="pr-body">Prism will ask you on {niceDay(thought.checkOn)}, here in this browser.</p>
          <button type="button" className="pr-chip" onClick={() => set(undefined)}>Change the day</button>
        </div>
      ) : (
        <>
          <p className="pr-body mt-4 max-w-xl">Choose a day, and Prism will ask how it turned out. It's how you learn when to trust yourself.</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            {LATER.map(({ days, label }) => <button key={days} type="button" className="pr-chip" onClick={() => set(dayFromNow(days))}>{label}</button>)}
            <label className="pr-chip relative">Another day
              <input type="date" className="absolute inset-0 cursor-pointer opacity-0" min={dayFromNow(1)} aria-label="Another day" onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* it opens by itself */ } }} onChange={(e) => { if (e.target.value >= dayFromNow(1)) set(e.target.value); }} />
            </label>
          </div>
        </>
      )}
    </section>
  );
}

export function Result({ thought }: { thought: Thought }) {
  const [, navigate] = useLocation();
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.focus({ preventScroll: true }); top.current?.closest("main")?.scrollTo({ top: 0 }); }, []);
  const verdict = thought.verdict!;
  const end = thought.endSure!;
  const moved = end - thought.sure;
  const shown = useCountUp(Math.abs(moved));
  const [biggest] = movesOf(thought);
  const { clash } = thought;

  return (
    <div ref={top} tabIndex={-1} className="pr-room outline-none">
      <section className="pr-reveal">
        <header className="pr-bar"><p className="min-w-0 flex-1 truncate font-medium text-white/70">{thought.title}</p><button type="button" className="pr-x" aria-label="Close" onClick={() => navigate("/prism")}><X className="h-5 w-5" /></button></header>
        <div className="pr-reveal-words">
          <h1 className="pr-title">{headline(moved, end)}</h1>
          <p className="pr-body mx-auto mt-5 max-w-2xl text-white/80!">{verdict.shift}</p>
        </div>
        <Curve stops={stopsOf(thought)} />
      </section>

      <div className="pr-below">
        <section className="pr-section grid gap-10 md:grid-cols-2 md:gap-16">
          <div><h2 className="pr-kicker">Before</h2><p className="pr-quote mt-3 text-white/60">{thought.answer}</p></div>
          <div><h2 className="pr-kicker">After</h2><p className="pr-quote mt-3">{thought.ending}</p></div>
        </section>

        <section className="pr-section">
          <h2 className="pr-kicker">It all rests on this</h2>
          <p className="pr-crux">{verdict.crux}</p>
          <div className="mt-12 grid gap-8 md:grid-cols-2 md:gap-16">
            <div><h3 className="text-lg font-semibold">What should change your mind</h3><p className="pr-body mt-2">{verdict.change}</p></div>
            <div><h3 className="text-lg font-semibold">Check it this week</h3><p className="pr-body mt-2">{verdict.test}</p></div>
          </div>
        </section>

        <section className="pr-section grid gap-14 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="pr-kicker">{verdict.slip ? "Where you slipped" : "Your reasoning"}</h2>
            {verdict.slip ? (
              <>
                <p className="pr-quote mt-3">“{verdict.slip.quote}”</p>
                <p className="mt-5 text-lg font-semibold first-letter:uppercase">{verdict.slip.name}</p>
                <p className="pr-body mt-1">{verdict.slip.why}</p>
              </>
            ) : <p className="pr-quote mt-3">Nothing you wrote stood out as a mistake.</p>}
          </div>
          <div>
            <h2 className="pr-kicker">How you thought</h2>
            <dl className="mt-5 space-y-6">
              {HABITS.map(({ id, name }, i) => (
                <div key={id} className="pr-score" style={{ "--v": verdict.scores[id], "--i": i } as CSSProperties}><dt>{name}</dt><dd>{verdict.scores[id]}</dd><span aria-hidden="true" /></div>
              ))}
            </dl>
            <p className="pr-body mt-6 text-base!">This scores your reasoning, never your answer.</p>
          </div>
        </section>

        {biggest && (
          <section className="pr-section" style={{ "--hue": biggest.stop.hue } as CSSProperties}>
            <h2 className="pr-kicker">What moved you most</h2>
            <p className="pr-mover"><span>{biggest.stop.name}</span><b>{biggest.by > 0 ? "+" : "−"}{Math.abs(biggest.by)}</b></p>
            <p className="pr-body mt-3">In the end you moved {shown} {Math.abs(moved) === 1 ? "point" : "points"}, from {thought.sure} to {end}.</p>
          </section>
        )}

        <LookBack thought={thought} />

        <section className="pr-section">
          <details className="pr-said">
            <summary><span className="pr-head">Everything that was said</span><Plus className="h-7 w-7 shrink-0" aria-hidden="true" /></summary>
            <ol className="mt-10 space-y-12">
              {thought.looks.map((l) => {
                const lens = findLens(l.id);
                return lens && (
                  <li key={l.id} className="grid gap-x-10 gap-y-2 md:grid-cols-[12rem_1fr]">
                    <h3 className="text-lg font-semibold" style={{ color: hueOf(lens) }}>{lens.name}</h3>
                    <div className="max-w-2xl space-y-3 text-lg leading-relaxed">
                      <p className="font-semibold">{l.ask}</p>
                      <p className="whitespace-pre-wrap break-words">{l.reply ?? "You skipped this one."}</p>
                      {l.sees && <p className="text-white/65">{l.sees} {l.doubt}</p>}
                    </div>
                  </li>
                );
              })}
              <li className="grid gap-x-10 gap-y-2 md:grid-cols-[12rem_1fr]">
                <h3 className="text-lg font-semibold">The argument</h3>
                <div className="max-w-2xl space-y-3 text-lg leading-relaxed">
                  {clash.lines?.map((l, i) => { const lens = findLens(clash.pair[l.side]); return <p key={i}><span className="font-semibold" style={{ color: hueOf(lens) }}>{lens?.name}:</span> {l.text}</p>; })}
                  <p className="font-semibold">{clash.fork}</p>
                  <p className="whitespace-pre-wrap break-words">{clash.pick ? `You sided with ${findLens(clash.pick)?.name}.` : "You sided with neither."} {clash.why}</p>
                </div>
              </li>
            </ol>
          </details>
        </section>
        <div className="flex justify-center pt-4"><button type="button" className="pr-go" onClick={() => navigate("/prism")}>Ask another question</button></div>
      </div>
    </div>
  );
}
