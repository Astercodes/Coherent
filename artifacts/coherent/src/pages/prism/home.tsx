import { useState, type CSSProperties, type FormEvent } from "react";
import { DEPTHS, findLens } from "@workspace/lenses";
import { ArrowRight, Loader2, Shuffle, Trash2, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Confirm } from "@/components/practice/confirm";
import { useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { Care } from "./care";
import { Collection } from "./collection";
import { movesOf, stopsOf } from "./look";
import { Beam, LensDisc, Needle } from "./parts";
import { deleteThought, isDue, niceDay, saveThought, useThoughts, type Outcome, type Thought } from "./saved";
import { PrismScene } from "./scene";
import { STARTERS } from "./starters";

const DEPTH_NAMES: Record<number, string> = { 3: "Quick", 5: "Proper", 7: "Deep" };
const OUTCOMES: { id: Outcome; label: string }[] = [{ id: "right", label: "I was right" }, { id: "partly", label: "Partly" }, { id: "wrong", label: "I was wrong" }];

/** Decisions whose day has come. */
function Due({ thoughts }: { thoughts: Thought[] }) {
  return (
    <section aria-label="Time to look back" className="space-y-3">
      {thoughts.map((t) => (
        <article key={t.id} className="ar-rise rounded-[2rem] bg-[#FFC72C] p-6 text-[#0D0D0D] md:p-8">
          <p className="font-bold">Time to look back</p>
          <h2 className="mt-1 text-3xl font-bold leading-[1.02] tracking-tight text-balance">{t.title}</h2>
          <p className="mt-3 max-w-2xl text-lg font-semibold leading-snug text-pretty">You landed on: “{t.ending}” How did it turn out?</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {OUTCOMES.map(({ id, label }) => <button key={id} type="button" className="pr-pill" onClick={() => saveThought({ ...t, outcome: id })}>{label}</button>)}
          </div>
        </article>
      ))}
    </section>
  );
}

function Past({ thoughts }: { thoughts: Thought[] }) {
  const [all, setAll] = useState(false);
  const [removing, setRemoving] = useState<Thought | null>(null);
  const checked = thoughts.filter((t) => t.outcome);
  const right = checked.filter((t) => t.outcome === "right").length;
  const shown = all ? thoughts : thoughts.slice(0, 6);
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 px-2">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">What you've thought through</h2>
        {checked.length > 0 && <p className="font-semibold">Right {right} of {checked.length} {checked.length === 1 ? "time" : "times"} so far</p>}
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((t) => {
          const biggest = movesOf(t)[0];
          return (
            <li key={t.id} className="group relative">
              <Link href={`/prism/${t.id}`} className="pr-past">
                <Beam small stops={stopsOf(t)} className="h-28" />
                <span className="block break-words p-5 pr-14 text-xl font-bold leading-tight tracking-tight">{t.title}</span>
                <span className="mt-auto block px-5 pb-5 font-medium leading-snug text-muted-foreground">
                  {!t.verdict ? "Carry on" : biggest ? `${biggest.stop.name} moved you most` : "Nothing moved you"}
                  {t.checkOn && !t.outcome ? `. Look back on ${niceDay(t.checkOn)}` : t.outcome ? `. ${OUTCOMES.find((o) => o.id === t.outcome)!.label}` : ""}
                </span>
              </Link>
              <button type="button" className="absolute right-3 top-31 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={`Delete ${t.title}`} onClick={() => setRemoving(t)}><Trash2 className="h-5 w-5" /></button>
            </li>
          );
        })}
      </ul>
      {thoughts.length > shown.length && <button type="button" className="wb-toggle mt-4 bg-card" onClick={() => setAll(true)}>Show all {thoughts.length}</button>}
      {removing && <Confirm title="Delete this one?" action="Delete it" onClose={() => setRemoving(null)} onConfirm={() => { deleteThought(removing.id); setRemoving(null); }}>“{removing.title}” and everything you wrote about it will be gone from this browser.</Confirm>}
    </section>
  );
}

function Starters({ onPick }: { onPick: (question: string) => void }) {
  const [group, setGroup] = useState(0);
  return (
    <section>
      <h2 className="px-2 text-3xl font-bold tracking-tight md:text-4xl">Borrow a question</h2>
      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Kinds of question">
        {STARTERS.map((s, i) => <button key={s.group} type="button" className="wb-toggle" aria-pressed={i === group} onClick={() => setGroup(i)}>{s.group}</button>)}
      </div>
      <ul key={group} className="mt-4 grid gap-2 md:grid-cols-2">
        {STARTERS[group].questions.map((q, i) => (
          <li key={q} className="ar-rise" style={{ "--i": i } as CSSProperties}><button type="button" className="pr-starter" onClick={() => onPick(q)}>{q} <ArrowRight aria-hidden="true" /></button></li>
        ))}
      </ul>
    </section>
  );
}

const QUESTIONS = STARTERS.flatMap((s) => s.questions);

export function Home() {
  const thoughts = useThoughts();
  const [, navigate] = useLocation();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sure, setSure] = useState(70);
  const [depth, setDepth] = useState<number>(5);
  const [picked, setPicked] = useState<string[]>([]);
  const [care, setCare] = useState("");
  const [busy, run] = useBusy();
  const ready = question.trim() && answer.trim();
  const due = thoughts.filter(isDue);

  const pose = (q: string) => {
    if (busy) return;
    setQuestion(q);
    setAnswer("");
    const box = document.getElementById("prism-answer");
    box?.scrollIntoView({ behavior: "smooth", block: "center" });
    box?.focus({ preventScroll: true });
  };
  const toggle = (id: string) => setPicked((p) => {
    if (p.includes(id)) return p.filter((other) => other !== id);
    const next = [...p, id].slice(-Math.max(...DEPTHS));
    // More lenses than the chosen depth holds, so go deeper.
    setDepth((d) => DEPTHS.find((n) => n >= next.length && n >= d) ?? d);
    return next;
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    void run(async () => {
      const asked = { question: question.trim(), answer: answer.trim(), sure };
      const d = await (await postJson("/api/prism/open", { ...asked, depth, lensIds: picked })).json() as { care?: string; title: string; lenses: { id: string; ask: string }[]; clash: [string, string] };
      if (d.care) return setCare(d.care);
      const id = crypto.randomUUID();
      saveThought({ id, startedAt: Date.now(), title: d.title, ...asked, looks: d.lenses, clash: { pair: d.clash } });
      navigate(`/prism/${id}`);
    });
  };

  return (
    <div className="space-y-14 pb-12">
      <div className="space-y-4">
        {due.length > 0 && <Due thoughts={due} />}
        <div className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#4ADE80]">
          <div className="grid gap-8 p-6 md:p-10 lg:grid-cols-[5fr_6fr] lg:grid-rows-[auto_1fr] lg:gap-x-12">
            <header className="flex flex-col gap-6" style={{ containerType: "inline-size" }}>
              <h1 className="pr-title font-bold">Prism</h1>
              <p className="max-w-md text-xl font-bold leading-snug text-pretty">Answer first. Then let the great mental models try to change your mind.</p>
              <ol className="max-w-md space-y-2.5 text-lg font-semibold leading-snug">
                {["Each one asks what only it would ask.", "Two of them argue, and you settle it.", "You see what moved you, and what you missed."].map((s, i) => (
                  <li key={s} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-base font-bold text-white" aria-hidden="true">{i + 1}</span>{s}</li>
                ))}
              </ol>
            </header>
            <form onSubmit={submit} className="space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 rounded-[1.75rem] bg-white p-5 md:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="prism-question" className="text-lg font-bold">What are you trying to work out?</label>
                  <button type="button" className="wb-less shrink-0" disabled={busy} onClick={() => pose(QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)])}><Shuffle className="h-4 w-4" aria-hidden="true" /> Give me one</button>
                </div>
                <textarea id="prism-question" className="ar-field mt-2 resize-none" rows={2} maxLength={600} readOnly={busy} placeholder="Should I leave a safe job for one I'd love?" value={question} onChange={(e) => setQuestion(e.target.value)} />
              </div>
              <div>
                <label htmlFor="prism-answer" className="text-lg font-bold">Your answer, before you think twice</label>
                <textarea id="prism-answer" className="ar-field mt-2 resize-none" rows={3} maxLength={1500} readOnly={busy} placeholder="Yes, because…" value={answer} onChange={(e) => setAnswer(e.target.value)} />
              </div>
              <Needle label="How sure are you?" value={sure} onChange={setSure} />
              <fieldset>
                <legend className="font-bold">How many models?</legend>
                <div className="mt-2 grid grid-cols-3 gap-1 rounded-3xl bg-[#0D0D0D]/[0.07] p-1">
                  {DEPTHS.map((n) => (
                    <label key={n} className="ar-mode min-h-14! gap-0!">
                      <input type="radio" name="depth" className="sr-only" checked={depth === n} onChange={() => { setDepth(n); setPicked((p) => p.slice(0, n)); }} />
                      <span className="text-xl leading-tight">{n}</span>{DEPTH_NAMES[n]}
                    </label>
                  ))}
                </div>
              </fieldset>
              {picked.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5" aria-label="Models you chose">
                  {picked.map((id) => {
                    const lens = findLens(id)!;
                    return <li key={id}><button type="button" className="pr-chosen" onClick={() => toggle(id)} aria-label={`Remove ${lens.name}`}><LensDisc lens={lens} />{lens.name}<X className="h-4 w-4" aria-hidden="true" /></button></li>;
                  })}
                  {picked.length < depth && <li className="flex min-h-11 items-center px-1 font-semibold">Prism picks the other {depth - picked.length}.</li>}
                </ul>
              ) : (
                <p className="font-semibold leading-snug">Prism picks the ones that will test you hardest, or <a href="#models" className="font-bold underline decoration-2 underline-offset-4" onClick={(e) => { e.preventDefault(); document.getElementById("models")?.scrollIntoView({ behavior: "smooth" }); }}>choose your own</a>.</p>
              )}
              <button type="submit" disabled={!ready || busy} className="ar-enter group">
                {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Choosing your models…</> : <>Send it through <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></>}
              </button>
            </form>
            <PrismScene asked={!!question.trim()} answered={!!answer.trim()} sure={sure} sending={busy} className="min-h-0 lg:h-0 lg:min-h-full" />
          </div>
        </div>
      </div>
      {thoughts.length > 0 && <Past thoughts={thoughts} />}
      <Starters onPick={pose} />
      <Collection thoughts={thoughts} picked={picked} onToggle={toggle} />
      {care && <Care message={care} onClose={() => setCare("")} />}
    </div>
  );
}
