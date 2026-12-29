import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { findLens } from "@workspace/lenses";
import { X } from "lucide-react";
import { useLocation } from "wouter";
import { useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Care } from "./care";
import { hueOf, stopsOf } from "./look";
import { Certainty, Go, Moment, Write } from "./parts";
import { saveThought, type Thought, type Verdict } from "./saved";
import { Stage } from "./stage";

type StepProps = {
  thought: Thought;
  /** How sure they were when this step began. */
  before: number;
  sure: number; setSure: (sure: number) => void;
  /** Asks the server. Nothing comes back when someone may be in danger and the thinking has stopped. */
  ask: <T>(path: string, body: object) => Promise<T | null>;
};

const STILL_SURE = "Still sure of your first answer?";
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
    if (!said) return;
    const looks = thought.looks.slice(0, index + 1).map((l, i) => (i === index ? { ...l, reply: said } : l));
    const d = await ask<{ sees: string; doubt: string }>("look", caseOf({ ...thought, looks }));
    if (d) update({ reply: said, sees: d.sees, doubt: d.doubt });
  });

  if (!look.sees) {
    return (
      <Moment key="ask" className="pr-front">
        <div><h1 className="pr-lens-name">{lens.name}</h1><p className="pr-body mx-auto mt-2 max-w-xl">{lens.idea}</p></div>
        <p className="pr-question">{look.ask}</p>
        <div className="pr-ask-line"><Write label="Your answer" maxLength={2000} readOnly={busy} placeholder="Be honest" value={reply} onChange={(e) => setReply(e.target.value)} onSend={answer} /></div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Go busy={busy && "Looking at it"} disabled={!reply.trim()} onClick={answer}>Answer</Go>
          <Go quiet disabled={busy} onClick={() => update({ sure: before })}>Skip</Go>
        </div>
      </Moment>
    );
  }
  return (
    <Moment key="reply" className="pr-front pr-front-tight">
      <h1 className="pr-lens-name">{lens.name}</h1>
      <div><p className="pr-yours">{look.reply}</p><p className="pr-body mx-auto mt-6 max-w-2xl text-white/85!">{look.sees}</p></div>
      <p className="pr-question">{look.doubt}</p>
      <Certainty label={STILL_SURE} value={sure} start={before} onChange={setSure} />
      <Go onClick={() => update({ sure })}>{index + 1 < thought.looks.length ? "Next model" : "Hear two of them argue"}</Go>
    </Moment>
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
    <Moment className="pr-argue">
      <h1 className="sr-only">{sides[0].name} and {sides[1].name} argue</h1>
      <div className="pr-versus" aria-hidden="true">{sides.map((l) => <span key={l.id} style={{ "--hue": hueOf(l) } as CSSProperties}>{l.name}</span>)}</div>
      {!clash.lines ? (
        <div className="flex min-h-64 items-center justify-center text-center" role="status">
          {failed && !busy ? <div className="space-y-6"><p className="pr-body">The argument didn't come through.</p><Go onClick={load}>Try again</Go></div> : <p className="pr-body pr-breathe">They're reading what you said</p>}
        </div>
      ) : (
        <>
          <ol className="pr-lines">
            {clash.lines.map((l, i) => <li key={i} data-side={l.side} style={{ "--hue": hueOf(sides[l.side]), "--i": i } as CSSProperties}><span className="sr-only">{sides[l.side].name}: </span>{l.text}</li>)}
          </ol>
          <div className="pr-rule">
            <h2 className="pr-question">{clash.fork}</h2>
            <div className="flex flex-wrap justify-center gap-2.5" role="group" aria-label="Your ruling">
              {[...sides.map((l) => ({ name: l.name, hue: hueOf(l) })), { name: "Neither", hue: "#FFFFFF" }].map((o, i) => (
                <button key={o.name} type="button" className="pr-chip pr-chip-big" aria-pressed={pick === i} style={{ "--hue": o.hue } as CSSProperties} onClick={() => setPick(i)}>{o.name}</button>
              ))}
            </div>
            {pick !== null && (
              <div className="pr-more">
                <div className="pr-ask-line"><Write label="Why" maxLength={2000} autoFocus placeholder={pick === 2 ? "What did they both miss?" : "Why?"} value={why} onChange={(e) => setWhy(e.target.value)} /></div>
                <Certainty label={STILL_SURE} value={sure} start={before} onChange={setSure} />
                <Go disabled={!why.trim()} onClick={() => saveThought({ ...thought, clash: { ...clash, pick: sides[pick]?.id ?? null, why: why.trim(), sure } })}>That's my ruling</Go>
              </div>
            )}
          </div>
        </>
      )}
    </Moment>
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
    <Moment className="pr-front">
      <div><p className="pr-body">You started with</p><p className="pr-yours mt-2">{thought.answer}</p></div>
      <h1 className="pr-title">What's your answer now?</h1>
      <div className="pr-ask-line"><Write label="Your answer now" maxLength={1500} readOnly={busy} placeholder="In your own words" value={ending} onChange={(e) => setEnding(e.target.value)} /></div>
      {!ending.trim() && <button type="button" className="pr-link -mt-3" onClick={() => setEnding(thought.answer)}>I'd say the same again</button>}
      <Certainty label={STILL_SURE} value={sure} start={before} onChange={setSure} />
      <Go busy={busy && "Looking back over it"} disabled={!ending.trim()} onClick={finish}>Show me how I thought</Go>
    </Moment>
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
  const arguing = at === thought.looks.length + 1;
  // Each model lets only its own colour through.
  const only = next >= 0 ? stops[at].hue : undefined;
  const light = useMemo(() => ({ beam: 0.9, colours: only ? 1.1 : 0.9, spread: 1 - sure / 100, only, x: 0.5, y: 0.2, size: 0.1 }), [only, sure]);

  return (
    <div className={cn("pr-room", arguing && "pr-two")} style={{ "--hue": only ?? "#FFFFFF", "--a": hueOf(findLens(thought.clash.pair[0])), "--b": hueOf(findLens(thought.clash.pair[1])) } as CSSProperties}>
      <section className="pr-stage pr-stage-run">
        {!arguing && <div className="pr-sky"><Stage light={light} /><div className="pr-floor" aria-hidden="true" /></div>}
        <header className="pr-bar">
          <ol aria-label={`Step ${at} of ${stops.length - 1}`}>
            {stops.slice(1).map((s, i) => <li key={s.key} data-on={i + 1 <= at || undefined} data-at={i + 1 === at || undefined} style={{ "--hue": s.hue } as CSSProperties} />)}
          </ol>
          <button type="button" className="pr-x" aria-label="Leave. You can carry on later" onClick={() => navigate("/prism")}><X className="h-5 w-5" /></button>
        </header>
        {next >= 0 ? <LensStep key={next} index={next} {...props} /> : arguing ? <ClashStep key="clash" {...props} /> : <EndStep key="end" {...props} />}
      </section>
      {care && <Care message={care} onClose={() => { setCare(""); navigate("/prism"); }} />}
    </div>
  );
}
