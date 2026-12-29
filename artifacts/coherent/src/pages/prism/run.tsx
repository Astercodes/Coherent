import { useEffect, useRef, useState, type CSSProperties } from "react";
import { findLens } from "@workspace/lenses";
import { useLocation } from "wouter";
import { Person } from "@/components/practice/person";
import { BackButton } from "@/components/practice/ui";
import { Do, Field, Less, useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Care } from "./care";
import { HUE, hueOf, stopsOf } from "./look";
import { Beam, LensDisc, Needle, Step } from "./parts";
import { saveThought, type Thought, type Verdict } from "./saved";

type StepProps = {
  thought: Thought;
  /** How sure they were when this step began. */
  before: number;
  sure: number; setSure: (sure: number) => void;
  /** Asks the server. Nothing comes back when someone may be in danger and the thinking has stopped. */
  ask: <T>(path: string, body: object) => Promise<T | null>;
};

const caseOf = (t: Thought) => ({ question: t.question, answer: t.answer, sure: t.sure, looks: t.looks.map(({ id, ask, reply, sure }) => ({ id, ask, reply, sure })) });

/** One mental model questions you. */
function LensStep({ thought, before, sure, setSure, ask, index }: StepProps & { index: number }) {
  const look = thought.looks[index];
  const lens = findLens(look.id)!;
  const [reply, setReply] = useState("");
  const [busy, run] = useBusy();
  const update = (changes: Partial<typeof look>) => saveThought({ ...thought, looks: thought.looks.map((l, i) => (i === index ? { ...l, ...changes } : l)) });

  const answer = () => run(async () => {
    const said = reply.trim();
    const looks = thought.looks.slice(0, index + 1).map((l, i) => (i === index ? { ...l, reply: said } : l));
    const d = await ask<{ sees: string; doubt: string }>("look", caseOf({ ...thought, looks }));
    if (d) update({ reply: said, sees: d.sees, doubt: d.doubt });
  });

  return (
    <Step hue={hueOf(lens)}>
      <div className="grid gap-8 lg:grid-cols-[4fr_6fr] lg:gap-12">
        <div>
          <LensDisc lens={lens} className="pr-disc-big" />
          <p className="mt-6 font-bold">Model {index + 1} of {thought.looks.length}</p>
          <h1 className="mt-1 text-4xl font-bold leading-[0.95] tracking-[-0.04em] text-balance md:text-5xl">{lens.name}</h1>
          <p className="mt-4 max-w-sm text-lg font-semibold leading-snug text-pretty">{lens.idea}</p>
          <details className="mt-4 max-w-sm font-medium leading-snug">
            <summary className="w-fit cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">When it misleads</summary>
            <p>{lens.trap}</p>
          </details>
        </div>
        <div className="space-y-5">
          <p className="pr-ask">{look.ask}</p>
          {!look.sees ? (
            <>
              <Field label="Your answer" rows={5} maxLength={2000} readOnly={busy} placeholder="Be honest. That is how you find out." value={reply} onChange={(e) => setReply(e.target.value)} />
              <Do busy={busy} busyLabel="Looking at it…" disabled={!reply.trim()} onClick={answer}>Answer</Do>
              <Less className="w-full" disabled={busy} onClick={() => update({ sure: before })}>Skip this one</Less>
            </>
          ) : (
            <>
              <p className="ar-say-me ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-[#0D0D0D] px-5 py-4 font-semibold leading-snug text-white">{look.reply}</p>
              <div className="ar-rise space-y-3 rounded-3xl bg-white p-5 md:p-6" aria-live="polite">
                <p className="text-lg font-semibold leading-snug text-pretty">{look.sees}</p>
                <p className="text-xl font-bold leading-snug tracking-tight text-pretty">{look.doubt}</p>
              </div>
              <div className="ar-rise space-y-5 rounded-3xl bg-white p-5 md:p-6">
                <Needle label="Still sure of your first answer?" value={sure} start={before} onChange={setSure} />
                <Do onClick={() => update({ sure })}>{index + 1 < thought.looks.length ? "Next model" : "Hear two of them argue"}</Do>
              </div>
            </>
          )}
        </div>
      </div>
    </Step>
  );
}

/** Two of the models disagree, and you rule. */
function ClashStep({ thought, before, sure, setSure, ask }: StepProps) {
  const { clash } = thought;
  const sides = clash.pair.map((id) => findLens(id)!);
  const [pick, setPick] = useState<number | null>(null);
  const [why, setWhy] = useState("");
  const [busy, run] = useBusy();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  const load = () => run(async () => {
    setFailed(false);
    try {
      const d = await ask<Pick<typeof clash, "lines" | "fork">>("clash", { ...caseOf(thought), pair: clash.pair });
      if (d) saveThought({ ...thought, clash: { ...clash, ...d } });
      else setFailed(true);
    } catch (error) { setFailed(true); throw error; }
  });
  useEffect(() => {
    if (started.current || clash.lines) return;
    started.current = true;
    void load();
  }, []);

  return (
    <Step hue="#FFFFFF" className="pr-clash">
      <h1 className="text-4xl font-bold leading-[0.95] tracking-[-0.04em] text-balance md:text-6xl">They don't agree about you.</h1>
      <div className="mt-8 grid grid-cols-2 gap-3 md:gap-5" style={{ "--gy": 0 } as CSSProperties}>
        {sides.map((lens, i) => (
          <div key={lens.id} className="flex min-w-0 flex-col items-center overflow-hidden rounded-3xl px-3 pt-5 text-center" style={{ background: hueOf(lens), "--gx": i ? -0.9 : 0.9 } as CSSProperties}>
            <p className="mb-3 text-lg font-bold leading-tight tracking-tight md:text-2xl">{lens.name}</p>
            <svg viewBox="0 0 100 128" className="mt-auto h-32 md:h-44" overflow="hidden" aria-hidden="true"><Person bust color="#FFFFFF" index={i ? 3 : 2} emotion={busy ? "hostile" : i ? "skeptical" : "resolute"} speaking={busy} /></svg>
          </div>
        ))}
      </div>
      {!clash.lines ? (
        <div className="mt-6 flex min-h-32 items-center justify-center text-center text-xl font-bold" role="status">
          {failed && !busy ? <div className="w-full max-w-sm"><p className="mb-4">The argument didn't come through.</p><Do onClick={load}>Try again</Do></div> : "They're reading what you said…"}
        </div>
      ) : (
        <>
          <ol className="mt-5 space-y-2.5" aria-label="The argument">
            {clash.lines.map((l, i) => (
              <li key={i} className={cn("ar-rise flex", l.side === 1 && "justify-end")} style={{ "--i": i * 9 } as CSSProperties}>
                <p className={cn("max-w-[88%] rounded-3xl px-5 py-4 text-lg font-semibold leading-snug text-pretty md:max-w-[70%]", l.side ? "rounded-br-md" : "rounded-bl-md")} style={{ background: hueOf(sides[l.side]) }}><span className="sr-only">{sides[l.side].name}: </span>{l.text}</p>
              </li>
            ))}
          </ol>
          <div className="ar-rise mt-8 space-y-5 border-t-2 border-black/10 pt-8" style={{ "--i": 30 } as CSSProperties}>
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-balance">{clash.fork}</h2>
            <div className="grid gap-2 md:grid-cols-3" role="group" aria-label="Your ruling">
              {[...sides.map((l) => ({ name: l.name, hue: hueOf(l) })), { name: "Neither, quite", hue: "#FFC72C" }].map((o, i) => (
                <button key={o.name} type="button" className="pr-side" aria-pressed={pick === i} style={{ "--hue": o.hue } as CSSProperties} onClick={() => setPick(i)}>{o.name}</button>
              ))}
            </div>
            {pick !== null && (
              <div className="ar-rise space-y-5">
                <textarea className="ar-field" rows={3} maxLength={2000} aria-label="Why" autoFocus placeholder={pick === 2 ? "What did they both miss?" : `Why does ${sides[pick].name} win this one?`} value={why} onChange={(e) => setWhy(e.target.value)} />
                <Needle label="Still sure of your first answer?" value={sure} start={before} onChange={setSure} />
                <Do disabled={!why.trim()} onClick={() => saveThought({ ...thought, clash: { ...clash, pick: sides[pick]?.id ?? null, why: why.trim(), sure } })}>That's my ruling</Do>
              </div>
            )}
          </div>
        </>
      )}
    </Step>
  );
}

/** Where you've landed, in your own words. */
function EndStep({ thought, before, sure, setSure, ask }: StepProps) {
  const [ending, setEnding] = useState("");
  const [busy, run] = useBusy();
  const finish = () => run(async () => {
    const said = ending.trim();
    const { fork, pick, why } = thought.clash;
    const verdict = await ask<Verdict>("verdict", { ...caseOf(thought), ruling: { fork, pick, why }, ending: said, endSure: sure });
    if (verdict) saveThought({ ...thought, ending: said, endSure: sure, verdict });
  });
  return (
    <Step hue={HUE}>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="text-5xl font-bold leading-[0.9] tracking-[-0.045em] text-balance md:text-7xl">So where do you stand?</h1>
          <p className="mt-6 font-bold">You started with</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-xl font-semibold leading-snug">“{thought.answer}”</p>
        </div>
        <div className="space-y-5">
          <Field label="Your answer now" rows={6} maxLength={1500} readOnly={busy} placeholder="What do you think now, and why?" value={ending} onChange={(e) => setEnding(e.target.value)} />
          <div className="rounded-3xl bg-white p-5 md:p-6"><Needle label="Still sure of your first answer?" value={sure} start={before} onChange={setSure} /></div>
          <Do busy={busy} busyLabel="Looking back over your thinking…" disabled={!ending.trim()} onClick={finish}>Show me how I thought</Do>
          {!ending.trim() && <Less className="w-full" onClick={() => setEnding(thought.answer)}>I'd say the same again</Less>}
        </div>
      </div>
    </Step>
  );
}

export function Run({ thought }: { thought: Thought }) {
  const [, navigate] = useLocation();
  const [care, setCare] = useState("");
  const next = thought.looks.findIndex((l) => l.sure === undefined);
  const at = next >= 0 ? next + 1 : thought.looks.length + (thought.clash.sure === undefined ? 1 : 2);
  const stops = stopsOf(thought);
  const before = stops[at - 1].sure!;
  const [sure, setSure] = useState(before);
  // The needle starts each step where it was left.
  useEffect(() => setSure(before), [at, before]);

  const ask = async <T,>(path: string, body: object): Promise<T | null> => {
    const d = await (await postJson(`/api/prism/${path}`, body)).json() as T & { care?: string };
    if (!d.care) return d;
    setCare(d.care);
    return null;
  };
  const props: StepProps = { thought, before, sure, setSure, ask };
  // The beam follows the needle while you move it.
  const live = stops.map((s, i) => (i === at && sure !== before ? { ...s, sure } : s));

  return (
    <div className="space-y-4 pb-12">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <BackButton onClick={() => navigate("/prism")}>Prism</BackButton>
        <p className="min-w-0 break-words text-xl font-bold tracking-tight md:text-2xl">{thought.title}</p>
      </div>
      <Beam stops={live} at={at} className="h-52 md:h-64" />
      {next >= 0 ? <LensStep key={next} index={next} {...props} /> : at === thought.looks.length + 1 ? <ClashStep key="clash" {...props} /> : <EndStep key="end" {...props} />}
      {care && <Care message={care} onClose={() => { setCare(""); navigate("/prism"); }} />}
    </div>
  );
}
