import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenText, ChevronDown, Link2, Shapes, Workflow } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Do, Field, Less, Point, Saved, Score, useBusy } from "@/components/practice/workbench";
import { Lab, postLab, type LabProps } from "./kit";
import { shortDate, type LabId, type Wisdom } from "./look";

const passage = (context?: string) => (context ? { context } : {});

function Observation({ sessionId, context, onClearContext }: LabProps) {
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, run] = useBusy();

  const generate = () => run(async () => {
    const d = await postLab<{ questions?: string[] }>(sessionId, "observation", { action: "generate_questions", ...passage(context) });
    setQuestions(d.questions ?? []);
    setAnswers({});
    setSaved(false);
  });
  const save = () => run(async () => {
    for (const [i, prompt] of questions.entries()) {
      if (answers[i]?.trim()) await postLab(sessionId, "observation", { action: "save", prompt, response: answers[i] });
    }
    setSaved(true);
  });

  return (
    <Lab id="observation" context={context} onClear={() => { onClearContext(); setQuestions([]); }}>
      {questions.length === 0 ? (
        <Do busy={busy} busyLabel="Looking closely…" onClick={generate}>{context ? "Ask about this passage" : "Ask me five questions"}</Do>
      ) : (
        <>
          <ol className="space-y-5">
            {questions.map((q, i) => (
              <li key={i}>
                <p className="mb-2 font-bold leading-snug text-pretty">{i + 1}. {q}</p>
                <Field label={`Answer to question ${i + 1}`} rows={2} placeholder="What do you notice?" value={answers[i] ?? ""} onChange={(e) => { setAnswers((a) => ({ ...a, [i]: e.target.value })); setSaved(false); }} />
              </li>
            ))}
          </ol>
          {saved ? <Saved>Observations saved</Saved> : <Do busy={busy} busyLabel="Saving…" disabled={!Object.values(answers).some((a) => a.trim())} onClick={save}>Save observations</Do>}
          <Less className="w-full" onClick={() => { setQuestions([]); setSaved(false); }}>Start over</Less>
        </>
      )}
    </Lab>
  );
}

const REFLECTION_LEVELS = [
  "What stood out most, and what was your first reaction?",
  "Why did it stand out? What did it confirm or challenge?",
  "Which belief, assumption or mental model changed?",
  "How will this influence a future decision or action?",
  "What questions remain unanswered?",
];

function Reflection({ sessionId, context, onClearContext }: LabProps) {
  const [level, setLevel] = useState(1);
  const [response, setResponse] = useState("");
  const [completed, setCompleted] = useState(false);
  const [busy, run] = useBusy();
  const done = completed ? 5 : level - 1;

  const submit = () => run(async () => {
    const d = await postLab<{ completed: boolean }>(sessionId, "reflection", { action: "save", level, response });
    setResponse("");
    if (d.completed) setCompleted(true);
    else setLevel((l) => Math.min(l + 1, 5));
  });

  return (
    <Lab id="reflection" context={context} onClear={onClearContext}>
      <ol className="flex h-24 items-start gap-1.5" aria-label={`${done} of 5 levels done`}>
        {REFLECTION_LEVELS.map((_, i) => (
          <li key={i} className={cn("flex flex-1 items-end justify-center rounded-xl pb-1.5 text-lg font-bold transition-colors duration-500", i < done ? "bg-[#0D0D0D] text-white" : i === done ? "bg-white" : "bg-black/10")} style={{ height: `${36 + i * 16}%` }}>{i + 1}</li>
        ))}
      </ol>
      {completed ? (
        <div className="ar-rise">
          <p className="text-2xl font-bold leading-tight tracking-tight">You went all five levels down.</p>
          <Less className="mt-4 w-full" onClick={() => { setLevel(1); setCompleted(false); }}>Reflect again</Less>
        </div>
      ) : (
        <div key={level} className="ar-rise space-y-4">
          <p className="text-xl font-bold leading-snug tracking-tight text-pretty">{REFLECTION_LEVELS[level - 1]}</p>
          <Field label="Your reflection" rows={5} placeholder="Write freely" value={response} onChange={(e) => setResponse(e.target.value)} />
          <Do busy={busy} busyLabel="Saving…" disabled={!response.trim()} onClick={submit}>{level < 5 ? "Go deeper" : "Finish"}</Do>
        </div>
      )}
    </Lab>
  );
}

function Socratic({ sessionId, context, onClearContext }: LabProps) {
  const [statement, setStatement] = useState(context ?? "");
  const [challenges, setChallenges] = useState<string[]>([]);
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, run] = useBusy();

  useEffect(() => { if (challenges.length === 0) setStatement(context ?? ""); }, [context, challenges.length]);

  const challenge = () => run(async () => {
    const d = await postLab<{ challenges?: string[] }>(sessionId, "socratic", { action: "challenge", statement });
    setChallenges(d.challenges ?? []);
    setResponses({});
    setSaved(false);
  });
  const save = () => run(async () => {
    for (const [i, prompt] of challenges.entries()) {
      if (responses[i]?.trim()) await postLab(sessionId, "socratic", { action: "save", prompt, response: responses[i] });
    }
    setSaved(true);
  });

  return (
    <Lab id="socratic" context={context} onClear={() => { onClearContext(); setChallenges([]); setStatement(""); }}>
      {challenges.length === 0 ? (
        <>
          <Field label="Your belief" rows={4} placeholder="Great leaders inspire through purpose, not fear" value={statement} onChange={(e) => setStatement(e.target.value)} />
          <Do busy={busy} busyLabel="Socrates is thinking…" disabled={!statement.trim()} onClick={challenge}>Question this belief</Do>
        </>
      ) : (
        <>
          <Point title="You said"><p className="font-medium leading-snug">“{statement}”</p></Point>
          <ol className="space-y-5">
            {challenges.map((c, i) => (
              <li key={i}>
                <p className="mb-2 font-bold leading-snug text-pretty">{c}</p>
                <Field label={`Answer to challenge ${i + 1}`} rows={2} placeholder="Your answer" value={responses[i] ?? ""} onChange={(e) => { setResponses((r) => ({ ...r, [i]: e.target.value })); setSaved(false); }} />
              </li>
            ))}
          </ol>
          {saved ? <Saved>Thinking saved</Saved> : <Do busy={busy} busyLabel="Saving…" disabled={!Object.values(responses).some((r) => r.trim())} onClick={save}>Save my thinking</Do>}
          <Less className="w-full" onClick={() => { setChallenges([]); setSaved(false); }}>Try another belief</Less>
        </>
      )}
    </Lab>
  );
}

type ConceptItem = { id: number; name: string; definition: string; examples: string[]; connections: string[]; practiceQuestions: string[] };

function Concept({ sessionId, context, onClearContext }: LabProps) {
  const client = useQueryClient();
  const [fresh, setFresh] = useState<ConceptItem[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [busy, run] = useBusy();
  const { data: existing = [] } = useQuery<ConceptItem[]>({
    queryKey: ["observatory-concepts", sessionId],
    queryFn: async () => (await apiFetch(`/api/observatory/sessions/${sessionId}/concepts`)).json() as Promise<ConceptItem[]>,
  });
  const concepts = fresh.length ? fresh : existing;

  const extract = () => run(async () => {
    const d = await postLab<{ concepts?: ConceptItem[] }>(sessionId, "concept", { action: "extract", ...passage(context) });
    setFresh(d.concepts ?? []);
    setOpen(null);
    void client.invalidateQueries({ queryKey: ["observatory-concepts", sessionId] });
  });

  return (
    <Lab id="concept" context={context} onClear={() => { onClearContext(); setFresh([]); }}>
      <Do busy={busy} busyLabel="Pulling out the ideas…" onClick={extract}>{context ? "Find the ideas in this passage" : concepts.length ? "Find the ideas again" : "Find the ideas"}</Do>
      <ul className="space-y-2">
        {concepts.map((c) => (
          <li key={c.id} className="ar-rise">
            <button type="button" className="wb-pick flex items-center justify-between gap-3" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
              <span className="text-lg font-bold leading-tight">{c.name}</span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform duration-300", open === c.id && "rotate-180")} aria-hidden="true" />
            </button>
            {open === c.id && (
              <div className="ar-rise space-y-3 px-4 pb-3 pt-4 font-medium leading-snug">
                <p>{c.definition}</p>
                {c.examples.length > 0 && <Point title="For example"><ul className="space-y-1.5">{c.examples.map((e, i) => <li key={i}>{e}</li>)}</ul></Point>}
                {c.connections.length > 0 && <Point title="Connects to"><ul className="mt-1 flex flex-wrap gap-1.5">{c.connections.map((n, i) => <li key={i} className="rounded-full bg-[#0D0D0D] px-3 py-1 text-[15px] font-bold text-white">{n}</li>)}</ul></Point>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </Lab>
  );
}

function Connection({ sessionId, context, onClearContext }: LabProps) {
  const [connections, setConnections] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, run] = useBusy();
  const save = () => run(async () => { await postLab(sessionId, "connection", { connections }); setSaved(true); });

  return (
    <Lab id="connection" context={context} onClear={onClearContext}>
      <Field label="Connections" rows={9} placeholder={"This reminds me of Thinking, Fast and Slow, where…\n\nIt also connects to my work, when…\n\nI see a parallel in physics…"} value={connections} onChange={(e) => { setConnections(e.target.value); setSaved(false); }} />
      {saved ? <Saved>Connections saved</Saved> : <Do busy={busy} busyLabel="Saving…" disabled={!connections.trim()} onClick={save}>Save connections</Do>}
    </Lab>
  );
}

const PEAKS: Record<string, number> = { easy: 1, medium: 2, hard: 3 };

function Challenge({ sessionId, context, onClearContext }: LabProps) {
  const [challenges, setChallenges] = useState<{ level: string; title: string; scenario: string }[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [response, setResponse] = useState("");
  const [result, setResult] = useState<{ score?: number; feedback?: string; strengths?: string; gaps?: string } | null>(null);
  const [busy, run] = useBusy();
  const pick = (i: number | null) => { setSelected(i); setResult(null); setResponse(""); };

  const generate = () => run(async () => {
    pick(null);
    const d = await postLab<{ challenges?: typeof challenges }>(sessionId, "challenge", { action: "generate", ...passage(context) });
    setChallenges(d.challenges ?? []);
  });
  const evaluate = () => run(async () => {
    if (selected === null) return;
    setResult(await postLab(sessionId, "challenge", { action: "evaluate", challenge: challenges[selected].scenario, response }));
  });

  return (
    <Lab id="challenge" context={context} onClear={() => { onClearContext(); setChallenges([]); pick(null); }}>
      {challenges.length === 0 ? (
        <Do busy={busy} busyLabel="Setting the challenges…" onClick={generate}>{context ? "Challenge me on this passage" : "Challenge me"}</Do>
      ) : (
        <>
          <ul className="space-y-2">
            {challenges.map((c, i) => (
              <li key={i}>
                <button type="button" className="wb-pick" aria-pressed={selected === i} onClick={() => pick(i)}>
                  <span className="flex items-center gap-2 text-[15px] font-bold capitalize">
                    <svg viewBox="0 0 44 14" className="h-3.5 w-11" aria-hidden="true">{[0, 1, 2].map((n) => <path key={n} d={`M${n * 15} 14l7-13 7 13z`} fill="#0D0D0D" opacity={n < (PEAKS[c.level] ?? 2) ? 1 : 0.2} />)}</svg>
                    {c.level}
                  </span>
                  <span className="mt-1 block text-lg font-bold leading-tight">{c.title}</span>
                  {selected === i && <span className="mt-1.5 block font-medium leading-snug">{c.scenario}</span>}
                </button>
              </li>
            ))}
          </ul>
          {selected !== null && !result && (
            <div className="ar-rise space-y-3">
              <Field label="Your response" rows={5} placeholder="What would you do or say?" value={response} onChange={(e) => setResponse(e.target.value)} />
              <Do busy={busy} busyLabel="Reading your answer…" disabled={!response.trim()} onClick={evaluate}>Score my thinking</Do>
            </div>
          )}
          {result && (
            <>
              <Score value={result.score}>
                <p>{result.feedback}</p>
                {result.strengths && <Point title="What worked">{result.strengths}</Point>}
                {result.gaps && <Point title="What was missing">{result.gaps}</Point>}
              </Score>
              <Less className="w-full" onClick={() => { setResult(null); setResponse(""); }}>Answer again</Less>
            </>
          )}
          <Less className="w-full" disabled={busy} onClick={generate}>New challenges</Less>
        </>
      )}
    </Lab>
  );
}

function Reconstruction({ sessionId, context, onClearContext }: LabProps) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ score?: number; accuracy?: string; missed?: string[]; captured?: string; nextStep?: string } | null>(null);
  const [busy, run] = useBusy();
  const evaluate = () => run(async () => { setResult(await postLab(sessionId, "reconstruct", { reconstruction: text, ...passage(context) })); });

  return (
    <Lab id="reconstruction" context={context} onClear={() => { onClearContext(); setResult(null); }}>
      {!result ? (
        <>
          <p className="font-bold leading-snug">{context ? "Rebuild only this passage from memory, then look back." : "No looking at the content while you write."}</p>
          <Field label="What you remember" rows={9} placeholder="Key ideas, arguments, examples, quotes…" value={text} onChange={(e) => setText(e.target.value)} />
          <Do busy={busy} busyLabel="Comparing it…" disabled={!text.trim()} onClick={evaluate}>Check my memory</Do>
        </>
      ) : (
        <>
          <Score value={result.score}>
            <p>{result.accuracy}</p>
            {result.captured && <Point title="What you kept">{result.captured}</Point>}
            {!!result.missed?.length && <Point title="What slipped away"><ul className="space-y-1.5">{result.missed.map((m, i) => <li key={i}>{m}</li>)}</ul></Point>}
            {result.nextStep && <Point title="Next step">{result.nextStep}</Point>}
          </Score>
          <Less className="w-full" onClick={() => { setResult(null); setText(""); }}>Try again</Less>
        </>
      )}
    </Lab>
  );
}

type Side = { position?: string; arguments?: string[] };

function Debate({ sessionId, context }: LabProps) {
  const [concept, setConcept] = useState(context?.slice(0, 150) ?? "");
  const [debate, setDebate] = useState<{ pro?: Side; con?: Side; challenge?: string } | null>(null);
  const [defense, setDefense] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, run] = useBusy();

  const generate = () => run(async () => {
    setSaved(false);
    setDebate(await postLab(sessionId, "debate", { action: "generate", concept }));
  });
  const save = () => run(async () => {
    await postLab(sessionId, "debate", { action: "respond", concept, prompt: debate?.challenge, argument: defense });
    setSaved(true);
  });

  if (!debate) {
    return (
      <Lab id="debate">
        <Field label="Idea to debate" rows={3} placeholder="An idea or claim from this content" value={concept} onChange={(e) => setConcept(e.target.value)} />
        <Do busy={busy} busyLabel="Arguing both sides…" disabled={!concept.trim()} onClick={generate}>Start the debate</Do>
      </Lab>
    );
  }
  const sides = [{ name: "For", side: debate.pro, look: "bg-white" }, { name: "Against", side: debate.con, look: "bg-[#0D0D0D] text-white" }];
  return (
    <Lab id="debate">
      <div className="overflow-hidden rounded-3xl">
        {sides.map(({ name, side, look }) => (
          <div key={name} className={cn("p-5", look)}>
            <h3 className="font-bold">{name}</h3>
            <p className="mt-1 text-xl font-bold leading-tight tracking-tight">{side?.position}</p>
            <ul className="mt-3 space-y-2 font-medium leading-snug">{side?.arguments?.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </div>
        ))}
      </div>
      {debate.challenge && (
        <div className="space-y-3">
          <p className="font-bold leading-snug">{debate.challenge}</p>
          <Field label="Your defence" rows={5} placeholder="Three to five sentences for the other side" value={defense} onChange={(e) => { setDefense(e.target.value); setSaved(false); }} />
          {saved ? <Saved>Defence saved</Saved> : <Do busy={busy} busyLabel="Saving…" disabled={!defense.trim()} onClick={save}>Save my defence</Do>}
        </div>
      )}
      <Less className="w-full" onClick={() => { setDebate(null); setConcept(""); setDefense(""); }}>New debate</Less>
    </Lab>
  );
}

const CREATIONS = [
  { id: "framework", label: "Framework", icon: Workflow },
  { id: "analogy", label: "Analogy", icon: Link2 },
  { id: "story", label: "Story", icon: BookOpenText },
  { id: "model", label: "Model", icon: Shapes },
] as const;
type CreationType = (typeof CREATIONS)[number]["id"];

function Creation({ sessionId, context, onClearContext }: LabProps) {
  const [mode, setMode] = useState<"user" | "ai">("user");
  const [type, setType] = useState<CreationType | null>(null);
  const [prompt, setPrompt] = useState("");
  const [creation, setCreation] = useState("");
  const [result, setResult] = useState<{ score?: number; feedback?: string; originality?: string; suggestion?: string } | null>(null);
  const [making, make] = useBusy();
  const [scoring, score] = useBusy();
  const reset = () => { setPrompt(""); setCreation(""); setResult(null); };

  const choose = (next: CreationType) => make(async () => {
    setType(next);
    reset();
    if (mode === "user") setPrompt((await postLab<{ prompt?: string }>(sessionId, "creation", { action: "get_prompt", type: next })).prompt ?? "");
    else setCreation((await postLab<{ creation?: string }>(sessionId, "creation", { action: "ai_create", type: next, ...passage(context) })).creation ?? "");
  });
  const evaluate = () => score(async () => { setResult(await postLab(sessionId, "creation", { action: "evaluate", type, creation })); });
  const ready = !making && (mode === "user" ? prompt : creation);

  return (
    <Lab id="creation" context={context} onClear={() => { onClearContext(); reset(); }}>
      <div className="flex gap-1 rounded-full bg-black/10 p-1" role="group" aria-label="Who creates">
        {([["user", "I create"], ["ai", "AI creates"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setType(null); reset(); }} className="min-h-11 flex-1 rounded-full font-bold transition-colors aria-pressed:bg-[#0D0D0D] aria-pressed:text-white">{label}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="What to create">
        {CREATIONS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={type === id} disabled={making} onClick={() => choose(id)} className="wb-pick flex min-h-14 items-center gap-2.5 font-bold"><Icon className="h-5 w-5" aria-hidden="true" /> {label}</button>
        ))}
      </div>
      {making && <p role="status" className="text-center font-bold">{mode === "ai" ? "Creating it…" : "Getting your brief…"}</p>}
      {ready && (
        <div className="ar-rise space-y-3">
          {mode === "user" ? (
            <>
              <p className="font-bold leading-snug text-pretty">{prompt}</p>
              <Field label={`Your ${type}`} rows={8} placeholder={`Write your ${type} here`} value={creation} onChange={(e) => { setCreation(e.target.value); setResult(null); }} />
            </>
          ) : (
            <p className="whitespace-pre-wrap rounded-3xl bg-white p-5 font-medium leading-snug">{creation}</p>
          )}
          {result ? (
            <>
              <Score value={result.score}>
                <p>{result.feedback}</p>
                {result.originality && <Point title="Originality">{result.originality}</Point>}
                {result.suggestion && <Point title="Try this">{result.suggestion}</Point>}
              </Score>
              <Less className="w-full" onClick={() => { setResult(null); setCreation(""); if (mode === "ai") setType(null); }}>Try again</Less>
            </>
          ) : (
            <>
              <Do busy={scoring} busyLabel="Scoring it…" disabled={!creation.trim()} onClick={evaluate}>Score it</Do>
              {mode === "ai" && type && <Less className="w-full" onClick={() => choose(type)}>Create another</Less>}
            </>
          )}
        </div>
      )}
    </Lab>
  );
}

function WisdomKeeper({ sessionId, context }: LabProps) {
  const [insight, setInsight] = useState(context?.slice(0, 300) ?? "");
  const [result, setResult] = useState<{ principle?: string; why?: string; reviewQuestion?: string } | null>(null);
  const [busy, run] = useBusy();
  const { data: kept = [], refetch } = useQuery<Wisdom[]>({
    queryKey: ["observatory-wisdom"],
    queryFn: async () => (await apiFetch("/api/observatory/wisdom")).json() as Promise<Wisdom[]>,
  });

  const refine = () => run(async () => {
    setResult(await postLab(sessionId, "wisdom", { insight }));
    setInsight("");
    void refetch();
  });

  return (
    <Lab id="wisdom">
      {result ? (
        <>
          <div className="ar-open space-y-4 rounded-3xl bg-[#0D0D0D] p-6 text-white">
            <p className="text-2xl font-bold leading-[1.12] tracking-tight text-pretty">{result.principle}</p>
            {result.why && <p className="font-medium leading-snug">{result.why}</p>}
            {result.reviewQuestion && <Point title="Ask yourself in 90 days"><p className="font-medium leading-snug">{result.reviewQuestion}</p></Point>}
          </div>
          <Less className="w-full" onClick={() => setResult(null)}>Add another principle</Less>
        </>
      ) : (
        <>
          <p className="text-xl font-bold leading-snug tracking-tight text-pretty">If you could keep only one principle from this for the rest of your life, what would it be?</p>
          <Field label="Your insight" rows={4} placeholder="In your own words" value={insight} onChange={(e) => setInsight(e.target.value)} />
          <Do busy={busy} busyLabel="Refining it…" disabled={!insight.trim()} onClick={refine}>Refine and keep it</Do>
        </>
      )}
      {kept.length > 0 && (
        <div className="border-t-2 border-black/15 pt-5">
          <h3 className="text-xl font-bold tracking-tight">Principles you've kept <span className="tabular-nums">{kept.length}</span></h3>
          <ul className="mt-3 space-y-4">
            {kept.slice(0, 5).map((w) => (
              <li key={w.id}>
                <p className="font-bold leading-snug">{w.refinedPrinciple || w.rawInsight}</p>
                {w.why && <p className="mt-1 text-[15px] font-medium leading-snug">{w.why}</p>}
                {w.nextReviewAt && <p className="mt-1 text-[15px] font-medium">Review on {shortDate(w.nextReviewAt)}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Lab>
  );
}

const SCREENS: Record<LabId, (props: LabProps) => React.ReactNode> = {
  observation: Observation, reflection: Reflection, socratic: Socratic, concept: Concept, connection: Connection,
  challenge: Challenge, reconstruction: Reconstruction, debate: Debate, creation: Creation, wisdom: WisdomKeeper,
};

/** These start from the selected passage, so a new selection starts them again. */
const FROM_PASSAGE: LabId[] = ["socratic", "debate", "wisdom"];

export function LabScreen({ id, ...props }: { id: LabId } & LabProps) {
  const Screen = SCREENS[id];
  return <Screen key={FROM_PASSAGE.includes(id) ? `${id}-${props.context ?? ""}` : id} {...props} />;
}
