import { useState, type CSSProperties } from "react";
import { Do, Field, Less, Point, Score, useBusy } from "@/components/practice/workbench";
import { post } from "./data";

type Scene = { scenario: string; context: string; challenge: string; hint: string };
type Result = { overallScore: number; scores?: Partial<Record<"coherence" | "structure" | "persuasion" | "tone", number>>; feedback: string; strengths?: string[]; improvements?: string[]; vaultSuggestions?: string[] };

const PARTS = [["coherence", "Coherence", "#5AA2FF"], ["structure", "Structure", "#B98CFF"], ["persuasion", "Persuasion", "#FF6A4A"], ["tone", "Tone", "#2DD4BF"]] as const;
const ENOUGH = 20;

export function Scenario() {
  const [scene, setScene] = useState<Scene | null>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [hint, setHint] = useState(false);
  const [setting, runScene] = useBusy();
  const [judging, runJudge] = useBusy();
  const retry = () => { setResult(null); setAnswer(""); };
  const generate = () => runScene(async () => { const next = await post<Scene>("scenario", { mode: "generate" }); setScene(next); setHint(false); retry(); });
  const evaluate = () => runJudge(async () => { setResult(await post<Result>("scenario", { mode: "evaluate", scenario: scene?.scenario, response: answer })); });

  if (!scene) return (
    <section className="ar-flood flex min-h-104 flex-col justify-between gap-10 rounded-[2rem] p-6 text-[#0D0D0D] [--hue:#5AA2FF] md:p-10 lg:min-h-136">
      <h1 className="vt-head">Scenario</h1>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-2xl text-3xl font-bold leading-[1.08] tracking-tight text-balance md:text-5xl">A hard moment you didn't see coming. Answer it with what's in your Vault.</p>
        <div className="w-full shrink-0 lg:w-72"><Do busy={setting} busyLabel="Setting the scene…" onClick={generate}>Give me one</Do></div>
      </div>
    </section>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section key={scene.scenario} className="ar-flood rounded-[2rem] p-6 text-[#0D0D0D] [--hue:#5AA2FF] md:p-10">
        <h1 className="text-lg font-bold">{scene.context}</h1>
        <p className="mt-4 text-3xl font-bold leading-[1.12] tracking-tight text-pretty md:text-4xl">{scene.scenario}</p>
        <div className="mt-8 border-t-2 border-black/15 pt-5"><h2 className="font-bold">What makes it hard</h2><p className="mt-1 text-lg font-semibold leading-snug">{scene.challenge}</p></div>
        {scene.hint && (hint
          ? <p className="ar-rise mt-5 rounded-3xl bg-white p-5 text-lg font-bold leading-snug">{scene.hint}</p>
          : <Less className="mt-5" onClick={() => setHint(true)}>Give me a hint</Less>)}
        <div className="mt-8"><Less disabled={setting || judging} onClick={generate}>{setting ? "Setting the scene…" : "A different one"}</Less></div>
      </section>

      {result ? (
        <div className="space-y-4 rounded-[2rem] bg-[var(--hue)] p-4 text-[#0D0D0D] [--hue:#5AA2FF] md:p-6">
          <Score value={result.overallScore}>
            <p className="text-xl font-bold leading-snug">{result.feedback}</p>
            <ul className="space-y-3 py-2">
              {PARTS.map(([id, label, hue], i) => {
                const value = Math.max(0, Math.min(100, result.scores?.[id] ?? 0));
                return (
                  <li key={id}>
                    <span className="flex justify-between font-bold"><span>{label}</span><span className="tabular-nums">{value}</span></span>
                    <span className="mt-1 block h-3 overflow-hidden rounded-full bg-black/10" aria-hidden="true"><span className="ar-fill block h-full rounded-full" style={{ width: `${value}%`, background: hue, "--i": i } as CSSProperties} /></span>
                  </li>
                );
              })}
            </ul>
            {!!result.strengths?.length && <Point title="What worked"><ul className="list-disc space-y-1 pl-5">{result.strengths.map((s) => <li key={s}>{s}</li>)}</ul></Point>}
            {!!result.improvements?.length && <Point title="Next time"><ul className="list-disc space-y-1 pl-5">{result.improvements.map((s) => <li key={s}>{s}</li>)}</ul></Point>}
            {!!result.vaultSuggestions?.length && <Point title="From your Vault, try"><ul className="mt-1 flex flex-wrap gap-1.5">{result.vaultSuggestions.map((s) => <li key={s} className="rounded-2xl bg-[var(--hue)] px-3.5 py-1.5 font-bold">{s}</li>)}</ul></Point>}
          </Score>
          <Do onClick={retry}>Try it again</Do>
        </div>
      ) : (
        <section className="ar-open rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10">
          <Field label="Your answer" rows={9} placeholder="What do you say? Lean on your patterns and phrases." value={answer} onChange={(e) => setAnswer(e.target.value)} className="min-h-72 p-0! text-xl! leading-relaxed! shadow-none! md:text-2xl!" />
          <div className="mt-5"><Do busy={judging} busyLabel="Weighing every word…" disabled={answer.trim().length < ENOUGH} onClick={evaluate}>Score my answer</Do></div>
          {answer.trim() && answer.trim().length < ENOUGH && <p className="mt-3 text-center font-semibold">A little more. Say a full sentence.</p>}
        </section>
      )}
    </div>
  );
}
