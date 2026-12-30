import { useMemo, useState, type CSSProperties } from "react";
import { DEPTHS, findLens } from "@workspace/lenses";
import { ArrowLeft, Mic, Shuffle, Trash2, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { Care } from "./care";
import { Collection } from "./collection";
import { hueOf, movesOf } from "./look";
import { Certainty, Go, Moment, Panel, Write } from "./parts";
import { deleteThought, isDue, niceDay, saveThought, useThoughts, type Outcome, type Thought } from "./saved";
import { Stage } from "./stage";
import { STARTERS } from "./starters";

const OUTCOMES: { id: Outcome; label: string }[] = [{ id: "right", label: "I was right" }, { id: "partly", label: "Partly" }, { id: "wrong", label: "I was wrong" }];
const QUESTIONS = STARTERS.flatMap((s) => s.questions);
const draw = (n: number) => { const from = [...QUESTIONS]; return Array.from({ length: n }, () => from.splice(Math.floor(Math.random() * from.length), 1)[0]); };

const noteOf = (t: Thought) => {
  const [biggest] = movesOf(t);
  if (t.outcome) return OUTCOMES.find((o) => o.id === t.outcome)!.label;
  if (!t.verdict) return "Not finished";
  return t.checkOn ? `Look back on ${niceDay(t.checkOn)}` : biggest ? `${biggest.stop.name} moved you most` : "Nothing moved you";
};

/** What you've thought through before. It stays shut until you ask for it. */
function Past({ thoughts, onClose }: { thoughts: Thought[]; onClose: () => void }) {
  const [removing, setRemoving] = useState<string | null>(null);
  const checked = thoughts.filter((t) => t.outcome);
  return (
    <Panel title="Your thinking" onClose={onClose}>
      {checked.length > 0 && <p className="pr-body mt-2">Right {checked.filter((t) => t.outcome === "right").length} of {checked.length} so far</p>}
      {thoughts.filter(isDue).map((t) => (
        <div key={t.id} className="mt-6 rounded-2xl bg-white/[0.07] p-5">
          <p className="pr-kicker">Time to look back</p>
          <p className="mt-1 text-xl font-semibold leading-tight">{t.title}</p>
          <p className="pr-body mt-2 text-base!">You landed on “{t.ending}” How did it turn out?</p>
          <div className="mt-4 flex flex-wrap gap-2">{OUTCOMES.map(({ id, label }) => <button key={id} type="button" className="pr-chip" onClick={() => saveThought({ ...t, outcome: id })}>{label}</button>)}</div>
        </div>
      ))}
      <ul className="mt-4">
        {thoughts.map((t) => (
          <li key={t.id} className="pr-row">
            {removing === t.id ? (
              <div className="flex min-h-[4.5rem] flex-1 flex-wrap items-center justify-between gap-2 py-2">
                <p className="font-semibold">Delete this for good?</p>
                <div className="flex gap-2"><button type="button" autoFocus className="pr-chip" onClick={() => { deleteThought(t.id); setRemoving(null); }}>Delete</button><button type="button" className="pr-chip" onClick={() => setRemoving(null)}>Keep</button></div>
              </div>
            ) : (
              <>
                <Link href={`/prism/${t.id}`}>
                  <span className="min-w-0 flex-1"><span className="pr-row-title">{t.title}</span><span className="pr-row-note">{noteOf(t)}</span></span>
                </Link>
                <button type="button" className="pr-x" aria-label={`Delete ${t.title}`} onClick={() => setRemoving(t.id)}><Trash2 className="h-[18px] w-[18px]" /></button>
              </>
            )}
          </li>
        ))}
      </ul>
      {thoughts.length === 0 && <p className="pr-body mt-4">Nothing here now.</p>}
    </Panel>
  );
}

type Part = "question" | "answer" | "sure";

export function Home() {
  const thoughts = useThoughts();
  const [, navigate] = useLocation();
  const [part, setPart] = useState<Part>("question");
  const [moved, setMoved] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sure, setSure] = useState(70);
  const [depth, setDepth] = useState<number>(5);
  const [picked, setPicked] = useState<string[]>([]);
  const [ideas, setIdeas] = useState(() => draw(3));
  const [looking, setLooking] = useState(false);
  const [care, setCare] = useState("");
  const [busy, run] = useBusy();

  const go = (next: Part) => { setMoved(true); setPart(next); };
  const toggle = (id: string) => setPicked((p) => {
    if (p.includes(id)) return p.filter((other) => other !== id);
    const next = [...p, id].slice(-Math.max(...DEPTHS));
    // More models than the chosen depth holds, so go deeper.
    setDepth((d) => DEPTHS.find((n) => n >= next.length && n >= d) ?? d);
    return next;
  });
  const send = () => run(async () => {
    const asked = { question: question.trim(), answer: answer.trim(), sure };
    const d = await (await postJson("/api/prism/open", { ...asked, depth, lensIds: picked })).json() as { care?: string; title: string; lenses: { id: string; ask: string }[]; clash: [string, string] };
    if (d.care) return setCare(d.care);
    const id = crypto.randomUUID();
    saveThought({ id, startedAt: Date.now(), title: d.title, ...asked, looks: d.lenses, clash: { pair: d.clash } });
    navigate(`/prism/${id}`);
  });

  // White light goes in with the question. The answer splits it, and the surer you are, the tighter it stays.
  const typed = question.trim().length > 0;
  const light = useMemo(() => ({
    beam: busy ? 1.25 : typed || part !== "question" ? 1 : 0.62,
    colours: busy ? 1.35 : part === "sure" ? 1 : part === "answer" ? (answer.trim() ? 0.85 : 0.3) : 0.6,
    spread: part === "sure" ? 1 - sure / 100 : 0.45,
    x: 0.5, y: part === "sure" ? 0.18 : 0.25, size: part === "sure" ? 0.12 : 0.165,
  }), [busy, typed, part, answer, sure]);

  return (
    <div className="pr-room">
      <section className="pr-stage pr-stage-home">
        <Stage light={light} />
        <div className="pr-floor" aria-hidden="true" />
        <div className="pr-corner">
          <Link href="/prism/drill" className="pr-chip"><Mic className="h-[18px] w-[18px]" aria-hidden="true" />Drill yourself</Link>
          {thoughts.length > 0 && (
            <button type="button" className="pr-chip" data-due={thoughts.some(isDue) || undefined} onClick={() => setLooking(true)}>Your thinking<span>{thoughts.length}</span>{thoughts.some(isDue) && <span className="sr-only">, time to look back</span>}</button>
          )}
        </div>
        <Moment key={part} focus={moved} className={part === "sure" ? "pr-front pr-front-sure" : "pr-front"}>
          {part === "question" && (
            <form className="contents" onSubmit={(e) => { e.preventDefault(); if (typed) go("answer"); }}>
              <h1 className="pr-title">What are you trying <br className="sm:hidden" />to work out?</h1>
              <div className="pr-box">
                <Write label="Your question" maxLength={600} placeholder="Ask it here" value={question} onChange={(e) => setQuestion(e.target.value)} onSend={() => { if (typed) go("answer"); }} />
              </div>
              {typed ? <Go type="submit">Now answer it</Go> : (
                <div className="pr-ideas">
                  {ideas.map((q) => <button key={q} type="button" className="pr-chip" onClick={() => { setQuestion(q); go("answer"); }}>{q}</button>)}
                  <button type="button" className="pr-chip px-0! w-11" aria-label="Show other questions" onClick={() => setIdeas(draw(3))}><Shuffle className="mx-auto h-[18px] w-[18px]" aria-hidden="true" /></button>
                </div>
              )}
            </form>
          )}
          {part === "answer" && (
            <form className="contents" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) go("sure"); }}>
              <button type="button" className="pr-back" onClick={() => go("question")}><ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{question}</span></button>
              <h1 className="pr-title">Your first answer?</h1>
              <div className="pr-box">
                <Write label="Your first answer" maxLength={1500} placeholder="Before you think twice" value={answer} onChange={(e) => setAnswer(e.target.value)} onSend={() => { if (answer.trim()) go("sure"); }} />
              </div>
              <Go type="submit" disabled={!answer.trim()}>That's my answer</Go>
            </form>
          )}
          {part === "sure" && (
            <>
              <button type="button" className="pr-back" disabled={busy} onClick={() => go("answer")}><ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{answer}</span></button>
              <Certainty label="How sure are you?" value={sure} onChange={setSure} />
              <div className="flex flex-col items-center gap-3">
                <fieldset className="pr-depth">
                  <legend className="sr-only">How many models question you</legend>
                  {DEPTHS.map((n) => <label key={n}><input type="radio" name="depth" className="sr-only" checked={depth === n} onChange={() => { setDepth(n); setPicked((p) => p.slice(0, n)); }} />{n} models</label>)}
                </fieldset>
                {picked.length > 0 ? (
                  <ul className="flex flex-wrap justify-center gap-2" aria-label="Models you chose">
                    {picked.map((id) => { const lens = findLens(id)!; return <li key={id}><button type="button" className="pr-chip" aria-label={`Remove ${lens.name}`} onClick={() => toggle(id)}><span className="pr-dot" style={{ "--hue": hueOf(lens) } as CSSProperties} />{lens.name}<X className="h-4 w-4 opacity-60" aria-hidden="true" /></button></li>; })}
                  </ul>
                ) : <button type="button" className="pr-link" onClick={() => document.getElementById("models")?.scrollIntoView({ behavior: "smooth" })}>Choose the models yourself</button>}
              </div>
              <Go busy={busy && "Splitting the light"} onClick={send}>Test my answer</Go>
            </>
          )}
        </Moment>
      </section>
      <div className="pr-below">
        <Collection thoughts={thoughts} picked={picked} onToggle={toggle} onChosen={() => document.querySelector(".pr-stage")?.scrollIntoView({ behavior: "smooth" })} />
      </div>
      {looking && <Past thoughts={thoughts} onClose={() => setLooking(false)} />}
      {care && <Care message={care} onClose={() => setCare("")} />}
    </div>
  );
}
