import { useGetDashboardSummary, useGetInsightScores, type ActivityItemType } from "@workspace/api-client-react";
import { ArrowRight, Flame, Library, MessageSquare, Microscope, Sparkles, Target, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { Rings } from "@/components/brand/rings";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, formatScore } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ACTIVITY_ICONS: Record<ActivityItemType, LucideIcon> = {
  simulation: MessageSquare,
  mission: Target,
  dissector: Microscope,
  vault: Library,
};

export default function Dashboard() {
  const { data: summary } = useGetDashboardSummary();
  const { data: scores } = useGetInsightScores();

  if (!summary) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 rounded-3xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const { recommendedSimulation: simulation, recommendedMission: mission } = summary;
  const isNew = summary.totalSimulations + summary.totalMissions === 0;
  const trend = scores?.weeklyTrend ?? 0;

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        title={isNew ? "Welcome to Coherent" : "Welcome back"}
        description={
          isNew
            ? "Pick a conversation and rehearse it. Your scores start with the first one you finish."
            : "Here's what to practice next, and how you're coming across."
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {simulation && (
          <section className="relative flex min-h-64 flex-col justify-between overflow-hidden rounded-3xl bg-primary p-6 text-background md:p-8 lg:col-span-2">
            <div className="bg-grid absolute inset-0" />
            <Rings className="absolute -bottom-24 -right-24 h-80 w-80 text-secondary" />
            <div className="relative max-w-md">
              <p className="font-semibold">{isNew ? "Start here" : "Up next"}</p>
              <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-balance md:text-4xl">{simulation.title}</h2>
              <p className="mt-3 text-lg font-medium text-pretty">{simulation.description}</p>
            </div>
            <Button asChild size="lg" className="relative mt-8 self-start border-transparent bg-background text-foreground">
              <Link href={`/simulations/${simulation.id}`}>
                Rehearse it, {simulation.estimatedMinutes} min <ArrowRight />
              </Link>
            </Button>
          </section>
        )}

        <section className="flex flex-col justify-between rounded-3xl bg-secondary p-6 text-secondary-foreground md:p-8">
          <Flame className="h-7 w-7" aria-hidden="true" />
          <div className="mt-8">
            <p className="text-6xl font-bold leading-none tracking-tight tabular-nums">{summary.streakDays}</p>
            <p className="mt-2 text-lg font-semibold">day streak</p>
            <p className="mt-1 text-sm font-medium">
              {summary.streakDays > 0 ? "Practice today to keep it going." : "One session today starts it."}
            </p>
          </div>
        </section>
      </div>

      <section aria-labelledby="scores">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="scores" className="text-xl font-bold">How you're coming across</h2>
          <Link href="/insights" className="rounded text-sm font-semibold text-primary hover:underline">See insights</Link>
        </div>
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-4">
          {[
            { label: "Overall", value: summary.communicationScore, note: trend },
            { label: "Fluency", value: summary.fluencyScore },
            { label: "Adaptability", value: summary.adaptabilityScore },
            { label: "Engagement", value: summary.engagementScore },
          ].map(({ label, value, note }, i) => (
            <div key={label} className={cn("flex flex-col-reverse justify-end p-5", i % 2 && "border-l border-border", i > 1 && "border-t border-border lg:border-t-0", i === 2 && "lg:border-l")}>
              {note ? (
                <p className={cn("mt-1 text-sm font-medium", note > 0 ? "text-success" : "text-destructive")}>
                  {note > 0 ? "Up" : "Down"} {Math.abs(note)} this week
                </p>
              ) : null}
              <dd className={cn("text-4xl font-bold tabular-nums", value ? "" : "text-muted-foreground/80")}>{formatScore(value)}</dd>
              <dt className="mb-1 text-sm text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="activity">
          <h2 id="activity" className="mb-3 text-xl font-bold">Recent activity</h2>
          {summary.recentActivity.length === 0 ? (
            <EmptyState icon={Sparkles} title="Nothing here yet" action={{ label: "Browse simulations", href: "/simulations" }}>
              Finished simulations, missions and dissections show up here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {summary.recentActivity.map((activity) => {
                const Icon = ACTIVITY_ICONS[activity.type] ?? Sparkles;
                return (
                  <li key={`${activity.type}-${activity.id}`} className="flex items-center gap-4 px-5 py-4">
                    <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{activity.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{activity.description}</p>
                    </div>
                    <time dateTime={activity.createdAt} className="shrink-0 text-sm text-muted-foreground">
                      {new Date(activity.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-8">
          {mission && (
            <section aria-labelledby="mission">
              <h2 id="mission" className="mb-3 text-xl font-bold">Try it for real</h2>
              <Link
                href={`/missions/${mission.id}`}
                className="group block rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-secondary"
              >
                <Target className="h-6 w-6 text-secondary" aria-hidden="true" />
                <p className="mt-4 text-lg font-bold leading-snug">{mission.title}</p>
                <p className="mt-1 text-sm text-muted-foreground text-pretty">{mission.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary">
                  Open mission <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </Link>
            </section>
          )}
          <section aria-labelledby="totals">
            <h2 id="totals" className="mb-3 text-xl font-bold">So far</h2>
            <dl className="divide-y divide-border rounded-2xl border border-border bg-card px-5">
              {[
                ["Simulations finished", summary.totalSimulations],
                ["Missions logged", summary.totalMissions],
                ["Items in your Vault", summary.totalPatternsLearned],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-3">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
