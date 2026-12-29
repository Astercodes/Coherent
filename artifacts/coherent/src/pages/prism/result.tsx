import { useState, type CSSProperties } from "react";
import { findLens } from "@workspace/lenses";
import { ChevronDown } from "lucide-react";
import { useLocation } from "wouter";
import { BackButton, useCountUp } from "@/components/practice/ui";
import { HUE, hueOf, movesOf, stopsOf } from "./look";
import { Beam, LensDisc, Step } from "./parts";
import { dayFromNow, niceDay, saveThought, type Habit, type Thought } from "./saved";

const HABITS: { id: Habit; name: string; hue: string }[] = [
  { id: "clear", name: "Saying what you mean", hue: "#5AA2FF" },
  { id: "evidence", name: "Giving reasons you can check", hue: "#2DD4BF" },
  { id: "otherSide", name: "Facing the other side", hue: "#B98CFF" },
  { id: "honest", name: "Knowing how sure to be", hue: "#FFC72C" },
];
const LATER = [{ days: 7, label: "In a week" }, { days: 30, label: "In a month" }, { days: 90, label: "In three months" }];

function headline(moved: number, end: number) {
  if (Math.abs(moved) < 5) return "You held your ground.";
  if (end <= 20 && moved < 0) return "You changed your mind.";
  return moved > 0 ? "You grew surer." : end < 50 ? "You're leaning away." : "You're less sure now.";
}

function LookBack({ thought }: { thought: Thought }) {
  const set = (checkOn: string | undefined) => saveThought({ ...thought, checkOn });
  return (
    <section className="rounded-[2rem] bg-[#FF8A3D] p-6 text-[#0D0D0D] md:p-10">
      <h2 className="text-3xl font-bold leading-none tracking-tight md:text-4xl">Were you right?</h2>
      {thought.outcome ? (
        <p className="mt-3 text-lg font-semibold">{{ right: "You looked back, and you were right.", partly: "You looked back, and you were partly right.", wrong: "You looked back, and you were wrong. That's worth knowing." }[thought.outcome]}</p>
      ) : thought.checkOn ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <p className="text-lg font-semibold">Prism will ask you on {niceDay(thought.checkOn)}, here in this browser.</p>
          <button type="button" className="pr-pill" onClick={() => set(undefined)}>Change the day</button>
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-xl text-lg font-semibold leading-snug text-pretty">Choose a day, and Prism will ask how it turned out. It's how you learn when to trust yourself.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {LATER.map(({ days, label }) => <button key={days} type="button" className="pr-pill" onClick={() => set(dayFromNow(days))}>{label}</button>)}
            <label className="pr-pill relative">Another day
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
  const [open, setOpen] = useState(false);
  const verdict = thought.verdict!;
  const end = thought.endSure!;
  const moved = end - thought.sure;
  const points = useCountUp(Math.abs(moved));
  const [biggest] = movesOf(thought);
  const { clash } = thought;

  return (
    <div className="space-y-4 pb-12">
      <Step hue={HUE} className="pb-0! overflow-hidden px-0!">
        <div className="px-6 md:px-10">
          <BackButton onClick={() => navigate("/prism")} className="-mt-2">Prism</BackButton>
          <p className="mt-4 break-words text-lg font-bold">{thought.title}</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-6">
            <h1 className="max-w-3xl text-5xl font-bold leading-[0.9] tracking-[-0.05em] text-balance md:text-8xl">{headline(moved, end)}</h1>
            <p className="font-bold leading-tight"><span className="block text-7xl leading-[0.85] tracking-[-0.05em] tabular-nums">{points}</span>{moved ? `points ${moved > 0 ? "up" : "down"}, from ${thought.sure} to ${end}` : "points either way"}</p>
          </div>
          <p className="mt-6 max-w-3xl text-xl font-semibold leading-snug text-pretty">{verdict.shift}</p>
        </div>
        <Beam stops={stopsOf(thought)} className="mt-8 h-64 rounded-none! md:h-80" />
      </Step>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[2rem] bg-card p-6 md:p-8"><h2 className="font-bold text-muted-foreground">Before</h2><p className="mt-2 whitespace-pre-wrap break-words text-xl font-semibold leading-snug">{thought.answer}</p></section>
        <section className="rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-8"><h2 className="font-bold">After</h2><p className="mt-2 whitespace-pre-wrap break-words text-xl font-semibold leading-snug">{thought.ending}</p></section>
      </div>

      <section className="rounded-[2rem] bg-[#FFC72C] p-6 text-[#0D0D0D] md:p-10">
        <h2 className="text-lg font-bold">It all rests on this</h2>
        <p className="mt-3 max-w-4xl text-3xl font-bold leading-[1.05] tracking-tight text-balance md:text-5xl">{verdict.crux}</p>
        <div className="mt-8 grid gap-6 border-t-2 border-black/15 pt-6 text-lg md:grid-cols-2 md:gap-10">
          <div><h3 className="font-bold">What should change your mind</h3><p className="mt-1 font-medium leading-snug text-pretty">{verdict.change}</p></div>
          <div><h3 className="font-bold">Check it this week</h3><p className="mt-1 font-medium leading-snug text-pretty">{verdict.test}</p></div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col rounded-[2rem] bg-[#FF7AB8] p-6 text-[#0D0D0D] md:p-8">
          {verdict.slip ? (
            <>
              <h2 className="text-lg font-bold">Where you slipped</h2>
              <p className="mt-2 text-3xl font-bold leading-none tracking-tight first-letter:uppercase">{verdict.slip.name}</p>
              <blockquote className="mt-5 w-fit rounded-3xl rounded-bl-md bg-[#0D0D0D] px-5 py-4 text-lg font-semibold leading-snug text-white">“{verdict.slip.quote}”</blockquote>
              <p className="mt-5 text-lg font-medium leading-snug text-pretty">{verdict.slip.why}</p>
            </>
          ) : <><h2 className="text-3xl font-bold leading-none tracking-tight">No clear slip</h2><p className="mt-3 text-lg font-medium leading-snug">Nothing you wrote stood out as a mistake in reasoning.</p></>}
          {biggest && (
            <div className="mt-auto flex items-center gap-4 pt-8">
              {biggest.stop.lens && <LensDisc lens={biggest.stop.lens} className="shadow-[0_0_0_4px_#0D0D0D]" />}
              <p className="text-lg font-bold leading-snug">{biggest.stop.name} moved you most: {biggest.by > 0 ? "up" : "down"} {Math.abs(biggest.by)}.</p>
            </div>
          )}
        </section>
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-3xl font-bold tracking-tight">How you thought</h2>
          <p className="mt-1 font-medium text-muted-foreground">Scored on your reasoning, never on your answer.</p>
          <dl className="mt-6 space-y-5">
            {HABITS.map(({ id, name, hue }, i) => (
              <div key={id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
                <dt className="text-lg font-bold leading-tight">{name}</dt>
                <dd className="text-2xl font-bold tabular-nums">{verdict.scores[id]}</dd>
                <div className="col-span-2 mt-2 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="ar-fill h-full rounded-full" style={{ width: `${verdict.scores[id]}%`, background: hue, "--i": i } as CSSProperties} /></div>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <LookBack thought={thought} />

      <section className="rounded-[2rem] bg-card p-3 md:p-4">
        <button type="button" className="flex min-h-14 w-full items-center justify-between rounded-3xl px-4 text-left text-2xl font-bold tracking-tight" aria-expanded={open} onClick={() => setOpen(!open)}>
          Everything that was said <ChevronDown className="h-6 w-6 shrink-0 transition-transform duration-300 [[aria-expanded=true]>&]:rotate-180" aria-hidden="true" />
        </button>
        {open && (
          <ol className="ar-rise space-y-8 p-4 text-lg font-medium leading-snug">
            {thought.looks.map((l) => {
              const lens = findLens(l.id);
              return lens && (
                <li key={l.id} className="grid gap-4 md:grid-cols-[auto_1fr]">
                  <LensDisc lens={lens} />
                  <div className="max-w-3xl space-y-2">
                    <h3 className="font-bold" style={{ color: hueOf(lens) }}>{lens.name}</h3>
                    <p className="font-bold">{l.ask}</p>
                    <p className="whitespace-pre-wrap break-words">{l.reply ?? "You skipped this one."}</p>
                    {l.sees && <p className="text-muted-foreground">{l.sees} {l.doubt}</p>}
                  </div>
                </li>
              );
            })}
            <li className="max-w-3xl space-y-2">
              <h3 className="font-bold">The argument</h3>
              {clash.lines?.map((l, i) => <p key={i}><span className="font-bold" style={{ color: hueOf(findLens(clash.pair[l.side])) }}>{findLens(clash.pair[l.side])?.name}:</span> {l.text}</p>)}
              <p className="font-bold">{clash.fork}</p>
              <p className="whitespace-pre-wrap break-words">{clash.pick ? `You sided with ${findLens(clash.pick)?.name}.` : "You sided with neither."} {clash.why}</p>
            </li>
          </ol>
        )}
      </section>
      <button type="button" className="ar-enter" onClick={() => navigate("/prism")}>Ask another question</button>
    </div>
  );
}
