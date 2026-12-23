import { useGetPortfolio, useGetRecentSimulationSessions, useGetScoreTimeline } from "@workspace/api-client-react";
import { Award, Download, History, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "wouter";
import { Rings } from "@/components/brand/rings";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, formatScore } from "@/components/layout/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Dates arrive as YYYY-MM-DD, which Date would otherwise read as midnight UTC.
const shortDate = (day: string) =>
  new Date(`${day}T00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function Portfolio() {
  const { data: portfolio } = useGetPortfolio();
  const { data: timeline } = useGetScoreTimeline();
  const { data: sessions } = useGetRecentSimulationSessions();

  if (!portfolio || !timeline || !sessions) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      <PageHeader title="Portfolio" description="A record of what you've practiced and how you come across.">
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Download /> Save as PDF
        </Button>
      </PageHeader>

      <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-background md:p-10 print:break-inside-avoid">
        <div className="bg-grid absolute inset-0" />
        <Rings className="absolute -right-20 -top-20 h-80 w-80 text-secondary" />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
          <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full bg-background text-foreground">
            <span className="text-5xl font-bold tabular-nums">{formatScore(portfolio.communicationScore)}</span>
            <span className="text-sm">overall</span>
          </div>
          <div className="max-w-xl">
            <p className="font-semibold">Your style</p>
            <h2 className="mt-1 text-4xl font-bold tracking-tight">{portfolio.signatureStyle}</h2>
            <p className="mt-3 text-lg font-medium text-pretty">{portfolio.aiInsightSummary}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-border bg-card p-6 lg:col-span-2 print:break-inside-avoid">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold">Overall score over time</h2>
            {portfolio.recentGrowth !== 0 && (
              <p className={portfolio.recentGrowth > 0 ? "text-sm font-medium text-success" : "text-sm font-medium text-destructive"}>
                {portfolio.recentGrowth > 0 ? "Up" : "Down"} {Math.abs(portfolio.recentGrowth)} in 30 days
              </p>
            )}
          </div>
          <div className="mt-6 h-72">
            {timeline.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickFormatter={shortDate} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} domain={[0, 100]} />
                  <Tooltip
                    labelFormatter={shortDate}
                    formatter={(value) => [value, "Overall"]}
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: 12 }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Area type="monotone" dataKey="communicationScore" stroke="hsl(var(--primary))" strokeWidth={3} fill="url(#score-fill)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={TrendingUp} title="Not enough days yet" action={{ label: "Start a simulation", href: "/simulations" }}>
                The line starts once you've practiced on two different days.
              </EmptyState>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 print:break-inside-avoid">
          <h2 className="text-xl font-bold">Strengths</h2>
          {portfolio.keyStrengths.length ? (
            <ul className="mt-4 space-y-3">
              {portfolio.keyStrengths.map((strength) => (
                <li key={strength} className="flex items-center gap-3 font-medium">
                  <Award className="h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
                  {strength}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Skills that score 70 or more, and the patterns you use most, are listed here.</p>
          )}
          <dl className="mt-6 divide-y divide-border border-t border-border">
            {[
              ["Simulations finished", portfolio.totalSimulations],
              ["Missions logged", portfolio.totalMissions],
              ["Patterns used", portfolio.patternsLearned],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-3 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="print:break-inside-avoid">
        <h2 className="mb-3 text-xl font-bold">Recent simulations</h2>
        {sessions.length ? (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {sessions.slice(0, 5).map((session) => (
              <li key={session.id}>
                <Link
                  href={`/simulations/session/${session.id}${session.status === "completed" ? "/feedback" : ""}`}
                  className="flex items-center gap-4 rounded-2xl px-5 py-4 transition-colors duration-200 hover:bg-muted/50"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{session.simulationTitle}</span>
                  <span className="text-sm capitalize text-muted-foreground">{session.difficulty}</span>
                  <span className={session.status === "completed" ? "text-sm font-medium text-success" : "text-sm font-medium text-secondary"}>
                    {session.status === "completed" ? "Finished" : "In progress"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={History} title="No simulations yet">Sessions you start are listed here, so you can pick them up again.</EmptyState>
        )}
      </section>
    </div>
  );
}
