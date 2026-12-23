import { useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetSimulationQueryKey, useGetSimulation, useGetSimulationSession } from "@workspace/api-client-react";
import { ArrowRight, Check, Library, RotateCcw } from "lucide-react";
import { Link, useParams } from "wouter";
import { formatScore } from "@/components/layout/states";
import { Person, type EmotionState } from "@/components/practice/person";
import { scoreColor } from "@/components/practice/ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { postJson } from "@/lib/api";
import { ScoreBubble } from "./bubble";
import { categoryLook, counterpart } from "./look";
import "./simulations.css";

export default function SimulationFeedback() {
  const sessionId = Number(useParams().id);
  const client = useQueryClient();
  const { data: session } = useGetSimulationSession(sessionId);
  // Only for the look of the person, so the page doesn't wait for it or fail with it.
  const { data: sim, isLoading: simLoading } = useGetSimulation(session?.simulationId ?? 0, {
    query: { queryKey: getGetSimulationQueryKey(session?.simulationId ?? 0), enabled: Boolean(session), throwOnError: false },
  });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  if (!session || simLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-[480px] rounded-[2rem] bg-card" />
        <Skeleton className="h-64 rounded-3xl bg-card" />
      </div>
    );
  }

  const { feedback } = session;
  if (!feedback) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <Person color="#FFC72C" emotion="bored" className="mb-5 h-20 w-20" />
        <h1 className="text-2xl font-bold">This session isn't finished</h1>
        <p className="mt-2 text-muted-foreground">End it to see your scores.</p>
        <Button asChild className="mt-6">
          <Link href={`/simulations/session/${session.id}`}>Go back to the session</Link>
        </Button>
      </div>
    );
  }

  const saveToVault = async () => {
    setSaveState("saving");
    try {
      await postJson("/api/vault/items", {
        items: feedback.whatToImprove.map((advice) => ({
          type: "template",
          name: `From “${session.simulationTitle}”`,
          content: advice,
          explanation: "Coach feedback from one of your simulations.",
          category: "workplace",
          secondaryTags: ["feedback", ...feedback.patternsDetected],
          tone: session.tone,
          difficulty: session.difficulty,
        })),
      });
      void client.invalidateQueries({ queryKey: ["vault-items"] });
      void client.invalidateQueries({ queryKey: ["vault-stats"] });
      setSaveState("saved");
    } catch {
      setSaveState("idle");
    }
  };

  const overall = feedback.communicationScore;
  const mood: EmotionState = overall >= 80 ? "impressed" : overall >= 60 ? "nodding" : "skeptical";

  return (
    <div className="space-y-4 pb-12">
      <header className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D]" style={{ "--hue": categoryLook(sim?.category).hue } as CSSProperties}>
        <div className="grid gap-8 p-6 md:p-10 lg:grid-cols-2">
          <div className="flex flex-col">
            <p className="text-lg font-bold">Session finished</p>
            <h1 className="mt-2 text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{session.simulationTitle}</h1>
            {feedback.patternsDetected.length > 0 && (
              <div className="mt-8 lg:mt-auto lg:pt-10">
                <h2 className="font-bold">Patterns you used</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {feedback.patternsDetected.map((pattern) => (
                    <li key={pattern} className="rounded-full bg-[#0D0D0D] px-4 py-2 text-sm font-semibold text-white">{pattern}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div role="img" aria-label={`Overall score: ${formatScore(overall)} out of 100`} className="mx-auto w-full max-w-md">
            <ScoreBubble score={overall} fill="#FFFFFF" empty="#0D0D0D" />
            <div className="-mb-6 mt-1 flex items-end gap-3 md:-mb-10" aria-hidden="true">
              {sim && <Person {...counterpart(sim.id, sim.category)} bust emotion={mood} className="sm-enter -mb-4 h-32 w-25" />}
              <span className="mb-12 text-lg font-bold">Overall, out of 100</span>
            </div>
          </div>
        </div>
      </header>

      <dl className="grid gap-4 sm:grid-cols-3">
        {([
          ["Fluency", feedback.fluencyScore],
          ["Pattern use", feedback.patternUsageScore],
          ["Engagement", feedback.engagementScore],
        ] as const).map(([label, score]) => (
          <div key={label} className="flex items-center gap-4 rounded-3xl bg-card p-5 sm:flex-col-reverse sm:items-start md:flex-row md:items-center">
            <dd className="w-24 shrink-0">
              <span className="sr-only">{formatScore(score)}</span>
              <ScoreBubble score={score} fill={scoreColor(score)} empty="#262626" />
            </dd>
            <dt className="text-xl font-bold leading-tight tracking-tight">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">What worked</h2>
          <ul className="mt-5 space-y-4 text-lg leading-snug">
            {feedback.whatWorked.length ? feedback.whatWorked.map((item) => (
              <li key={item} className="flex gap-3 text-pretty">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" /> {item}
              </li>
            )) : <li className="text-muted-foreground">Nothing stood out this time.</li>}
          </ul>
        </section>

        <section className="flex flex-col rounded-[2rem] bg-secondary p-6 text-[#0D0D0D] md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">What to try next time</h2>
          <ul className="mb-8 mt-5 space-y-4 text-lg font-semibold leading-snug">
            {feedback.whatToImprove.length ? feedback.whatToImprove.map((item) => (
              <li key={item} className="flex gap-3 text-pretty">
                <ArrowRight className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={3} aria-hidden="true" /> {item}
              </li>
            )) : <li>No suggestions this time.</li>}
          </ul>
          {feedback.whatToImprove.length > 0 && (
            <button
              type="button"
              onClick={() => void saveToVault()}
              disabled={saveState !== "idle"}
              className="mt-auto inline-flex min-h-12 w-fit items-center gap-2 rounded-full bg-[#0D0D0D] px-6 font-bold text-white transition-transform duration-200 enabled:hover:scale-[1.03]"
            >
              {saveState === "saved" ? <Check className="h-5 w-5" /> : <Library className="h-5 w-5" />}
              {saveState === "saved" ? "Saved to your Vault" : saveState === "saving" ? "Saving…" : "Save suggestions to Vault"}
            </button>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-3 pt-4 sm:flex-row">
        <Link href={`/simulations/${session.simulationId}`} className="ar-enter group px-8 sm:w-auto!">
          <RotateCcw className="h-5 w-5 transition-transform duration-500 group-hover:-rotate-180" /> Try it again
        </Link>
        <Link href="/simulations" className="inline-flex min-h-[3.75rem] items-center justify-center rounded-full bg-card px-8 text-lg font-bold transition-colors duration-200 hover:bg-muted">All simulations</Link>
      </div>
    </div>
  );
}
