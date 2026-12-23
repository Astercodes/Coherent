import { useGetInsightScores, useGetRecommendations, useGetSkillHeatmap, type RecommendationType } from "@workspace/api-client-react";
import { ArrowRight, BarChart3 } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { Link } from "wouter";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, formatScore } from "@/components/layout/states";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const RECOMMENDATION_LINKS: Record<RecommendationType, (id?: number | null) => string> = {
  simulation: (id) => (id ? `/simulations/${id}` : "/simulations"),
  mission: (id) => (id ? `/missions/${id}` : "/missions"),
  pattern: () => "/vault",
  vocabulary: () => "/vault",
};

export default function Insights() {
  const { data: scores } = useGetInsightScores();
  const { data: skills } = useGetSkillHeatmap();
  const { data: recommendations } = useGetRecommendations();

  if (!scores || !skills || !recommendations) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  const metrics = [
    { label: "Overall", value: scores.communicationScore },
    { label: "Fluency", value: scores.fluencyScore },
    { label: "Adaptability", value: scores.adaptabilityScore },
    { label: "Engagement", value: scores.engagementScore },
    { label: "Patterns", value: scores.patternMasteryScore },
    { label: "Vocabulary", value: scores.vocabularyScore },
  ];
  const hasScores = metrics.some((m) => m.value > 0);

  return (
    <div className="space-y-8 pb-8">
      <PageHeader title="Insights" description="Worked out from the simulations, arena sessions, missions and drills you've finished." />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
        {metrics.map(({ label, value }, i) => (
          <div key={label} className={cn("flex flex-col-reverse justify-end p-5", i === 0 ? "bg-primary text-white" : "bg-card")}>
            <dd className={cn("text-4xl font-bold tabular-nums", !value && "opacity-40")}>{formatScore(value)}</dd>
            <dt className={cn("mb-1 text-sm", i === 0 ? "font-semibold" : "text-muted-foreground")}>{label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-bold">Your balance of skills</h2>
          {hasScores ? (
            <>
              <div className="mt-2 h-72 w-full" role="img" aria-label={metrics.slice(1).map((m) => `${m.label} ${formatScore(m.value)}`).join(", ")}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart outerRadius="70%" data={metrics.slice(1)}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="label" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 13 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} strokeWidth={2} isAnimationActive={false} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-4 space-y-3">
                {skills.map((skill) => (
                  <li key={skill.skill}>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{skill.skill}</span>
                      <span className="text-muted-foreground tabular-nums">{skill.score}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full", skill.category === "strength" ? "bg-success" : skill.category === "developing" ? "bg-secondary" : "bg-primary")}
                        style={{ width: `${skill.score}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="mt-5">
              <EmptyState icon={BarChart3} title="No scores yet" action={{ label: "Start a simulation", href: "/simulations" }}>
                Finish one simulation and your chart fills in with real numbers.
              </EmptyState>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-bold">What to do next</h2>
          <ul className="mt-3 divide-y divide-border">
            {recommendations.map((rec) => (
              <li key={rec.id}>
                <Link href={RECOMMENDATION_LINKS[rec.type](rec.resourceId)} className="group flex items-center gap-4 rounded-lg py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold transition-colors duration-200 group-hover:text-primary">{rec.title}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{rec.reason}</p>
                    <p className="mt-1.5 text-xs font-semibold capitalize text-secondary">{rec.type}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
