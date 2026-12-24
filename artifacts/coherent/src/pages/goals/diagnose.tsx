import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { BookOpen, Loader2, Plus, Target } from "lucide-react";
import { Person } from "@/components/practice/person";
import { BackButton } from "@/components/practice/ui";
import { useDiagnose, type Diagnosis, type NewGoal } from "./data";
import { cog } from "./gears";
import { deficiencyHue, horizonLook, suggested, typeLook } from "./look";

const EXAMPLES = [
  "I ramble when explaining ideas",
  "I freeze in conflicts and don't know what to say",
  "I struggle to be assertive without being aggressive",
  "I can't hold attention when presenting",
];

/** You, with your mind open. The gears inside run while your plan is worked out. */
function Mind({ running, written }: { running: boolean; written: boolean }) {
  return (
    <div className="ge-mind" data-running={running || undefined}>
      <svg viewBox="-96 -104 172 152" className="ge-thoughts" aria-hidden="true">
        {/* Each small gear is turned so that its teeth start between the big one's. */}
        <g transform="translate(-36 -26)"><path d={cog(10)} fill="#FF8A3D" /><circle r="14" fill="#B98CFF" /></g>
        <g transform="translate(33.3 -66) rotate(10)"><path d={cog(6)} fill="#FFFFFF" /><circle r="9" fill="#B98CFF" /></g>
        <g transform="translate(34.6 11.6) rotate(44.7)"><path d={cog(6)} fill="#FFC72C" /><circle r="9" fill="#B98CFF" /></g>
      </svg>
      <Person bust color="#FF4D2E" index={1} emotion={running ? "engaged" : written ? "neutral" : "confused"} className="relative w-full" />
    </div>
  );
}

function Result({ result, onBack, onAdd }: { result: Diagnosis; onBack: () => void; onAdd: (goals: NewGoal[]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.closest("main")?.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  const goals = suggested(result.suggestedGoals);
  return (
    <div ref={ref} tabIndex={-1} className="space-y-4 outline-none" style={{ "--hue": deficiencyHue(result.deficiencyType) } as CSSProperties}>
      <header className="ar-flood relative isolate overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <svg viewBox="-110 -110 220 220" className="ge-emblem" aria-hidden="true"><path d={cog(20)} /></svg>
        <BackButton onClick={onBack} className="-mt-2">Describe something else</BackButton>
        <h1 className="mt-6 max-w-3xl break-words text-5xl font-bold leading-[0.92] tracking-[-0.045em] text-balance md:text-7xl">{result.deficiencyLabel}</h1>
        <p className="mt-5 max-w-2xl text-lg font-semibold leading-snug text-pretty md:text-xl">{result.summary}</p>
      </header>

      <h2 className="px-1 pt-6 text-3xl font-bold tracking-tight">Your three weeks</h2>
      <ol className="grid gap-4 lg:grid-cols-3">
        {(result.weeklyPlan ?? []).map((week, i) => (
          <li key={i} className="ar-rise flex flex-col overflow-hidden rounded-[2rem] bg-white text-[#0D0D0D]" style={{ "--i": i * 3 + 4 } as CSSProperties}>
            <div className="flex items-start gap-4 bg-[var(--hue)] p-6">
              <span className="text-7xl font-bold leading-[0.78] tracking-[-0.06em]">{i + 1}</span>
              <h3 className="text-xl font-bold leading-[1.1] tracking-tight text-balance">{week.focus}</h3>
            </div>
            <div className="flex flex-1 flex-col gap-5 p-6">
              {([["Learn", BookOpen, week.learn], ["Practice", Target, week.practice]] as const).map(([name, Icon, list]) => (
                <div key={name}>
                  <h4 className="flex items-center gap-2 font-bold"><Icon className="h-5 w-5" aria-hidden="true" />{name}</h4>
                  <ul className="mt-2 space-y-1.5 font-medium leading-snug">{(list ?? []).map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
              ))}
              <p className="mt-auto rounded-2xl bg-[#0D0D0D] p-4 font-semibold leading-snug text-white"><span className="block text-sm text-[var(--hue)]">By the end</span>{week.goal}</p>
            </div>
          </li>
        ))}
      </ol>

      {goals.length > 0 && (
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-3xl font-bold tracking-tight">Goals to start with</h2>
          <ul className="mt-5 grid gap-2">
            {goals.map((g, i) => (
              <li key={i} className="flex items-center gap-4 rounded-2xl bg-muted p-4">
                <svg viewBox="-62 -62 124 124" className="h-9 w-9 shrink-0" aria-hidden="true"><path d={cog(10, 8)} fill={typeLook(g.type).hue} /></svg>
                <span className="min-w-0 flex-1 text-lg font-bold leading-tight">{g.title}</span>
                <span className="shrink-0 text-sm font-semibold opacity-80">{horizonLook(g.horizon).label}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="ar-enter mt-5" onClick={() => onAdd(goals)}><Plus className="h-6 w-6" aria-hidden="true" /> Add {goals.length === 1 ? "it" : "them all"} to my goals</button>
        </section>
      )}
    </div>
  );
}

export function Diagnose({ onAdd }: { onAdd: (goals: NewGoal[]) => void }) {
  const [weakness, setWeakness] = useState("");
  const diagnose = useDiagnose();
  const busy = diagnose.isPending;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (weakness.trim() && !busy) diagnose.mutate(weakness);
  };
  if (diagnose.data) return <Result result={diagnose.data} onBack={diagnose.reset} onAdd={onAdd} />;

  return (
    <div className="ar-flood grid overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#B98CFF] lg:grid-cols-[6fr_5fr]">
      <div className="p-6 md:p-10" style={{ containerType: "inline-size" } as CSSProperties}>
        <h1 className="ge-head">What trips you up?</h1>
        <p className="mt-7 max-w-md text-lg font-semibold leading-snug text-pretty">Describe it, and get a diagnosis, a three-week plan, and goals to match.</p>
        <form onSubmit={submit} className="ge-sheet mt-7 rounded-[1.75rem] bg-white p-3">
          <label htmlFor="weakness" className="sr-only">What you struggle with</label>
          <textarea id="weakness" className="ge-write" value={weakness} readOnly={busy} onChange={(e) => setWeakness(e.target.value)}
            placeholder="I struggle to stay confident in conflict and back down too quickly." />
          <button type="submit" className="ar-enter" disabled={!weakness.trim() || busy}>
            {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Working it out…</> : "Build my plan"}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => <button key={example} type="button" disabled={busy} className="ge-idea" onClick={() => setWeakness(example)}>{example}</button>)}
        </div>
      </div>
      <Mind running={busy} written={!!weakness.trim()} />
    </div>
  );
}
