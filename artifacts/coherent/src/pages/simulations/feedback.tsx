import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetSimulationSession } from "@workspace/api-client-react";
import { ArrowRight, Check, Library, Lightbulb, ThumbsUp } from "lucide-react";
import { Link, useParams } from "wouter";
import { Rings } from "@/components/brand/rings";
import { formatScore } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { postJson } from "@/lib/api";

export default function SimulationFeedback() {
  const sessionId = Number(useParams().id);
  const client = useQueryClient();
  const { data: session } = useGetSimulationSession(sessionId);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  if (!session) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const { feedback } = session;
  if (!feedback) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-background md:p-10">
        <div className="bg-grid absolute inset-0" />
        <Rings className="absolute -right-16 -top-16 h-80 w-80 text-secondary" />
        <div className="relative">
          <p className="font-semibold">Session finished</p>
          <h1 className="mt-1 max-w-xl text-3xl font-bold tracking-tight text-balance md:text-4xl">{session.simulationTitle}</h1>
          <p className="mt-8 text-8xl font-bold leading-none tracking-tight tabular-nums">{formatScore(feedback.communicationScore)}</p>
          <p className="mt-2 font-semibold">overall, out of 100</p>
        </div>
      </section>

      <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card">
        {[
          ["Fluency", feedback.fluencyScore],
          ["Pattern use", feedback.patternUsageScore],
          ["Engagement", feedback.engagementScore],
        ].map(([label, score]) => (
          <div key={label} className="flex flex-col-reverse justify-end p-4 md:p-5">
            <dd className="text-3xl font-bold tabular-nums md:text-4xl">{formatScore(Number(score))}</dd>
            <dt className="mb-1 text-sm text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 md:grid-cols-2">
        {[
          { title: "What worked", icon: ThumbsUp, color: "text-success", items: feedback.whatWorked, none: "Nothing stood out this time." },
          { title: "What to try next time", icon: Lightbulb, color: "text-secondary", items: feedback.whatToImprove, none: "No suggestions this time." },
        ].map(({ title, icon: Icon, color, items, none }) => (
          <section key={title} className="rounded-2xl border border-border bg-card p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-bold">
              <Icon className={`h-5 w-5 ${color}`} aria-hidden="true" /> {title}
            </h2>
            <ul className="mt-4 space-y-3">
              {items.length ? items.map((item) => <li key={item} className="text-pretty">{item}</li>) : <li className="text-muted-foreground">{none}</li>}
            </ul>
          </section>
        ))}
      </div>

      {feedback.patternsDetected.length > 0 && (
        <p className="text-muted-foreground">
          Patterns you used: <span className="font-semibold text-foreground">{feedback.patternsDetected.join(", ")}</span>
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href={`/simulations/${session.simulationId}`}>Try it again <ArrowRight /></Link>
        </Button>
        {feedback.whatToImprove.length > 0 && (
          <Button size="lg" variant="outline" onClick={() => void saveToVault()} disabled={saveState !== "idle"}>
            {saveState === "saved" ? <Check /> : <Library />}
            {saveState === "saved" ? "Saved to your Vault" : saveState === "saving" ? "Saving…" : "Save suggestions to Vault"}
          </Button>
        )}
        <Button asChild size="lg" variant="ghost">
          <Link href="/simulations">All simulations</Link>
        </Button>
      </div>
    </div>
  );
}
