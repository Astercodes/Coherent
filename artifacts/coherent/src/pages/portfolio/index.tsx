import type { CSSProperties } from "react";
import { useGetPortfolio, useGetRecentSimulationSessions, useGetScoreTimeline } from "@workspace/api-client-react";
import { ArrowRight, Check, Download, Star } from "lucide-react";
import { Link } from "wouter";
import { Person } from "@/components/practice/person";
import { DifficultyMeter } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { counterpart, moodFor } from "@/pages/simulations/look";
import { Climb } from "./climb";
import { Pass } from "./pass";
import "@/components/practice/practice.css";
import "./portfolio.css";

const MEDALS = ["#FFC72C", "#5AA2FF", "#FF7AB8", "#4ADE80"];

/** A rosette, with its ribbon behind it. */
function Medal({ hue }: { hue: string }) {
  const edge = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    const r = i % 2 ? 37 : 43;
    return `${(50 + Math.cos(a) * r).toFixed(1)} ${(46 + Math.sin(a) * r).toFixed(1)}`;
  }).join("L");
  return (
    <svg viewBox="0 0 100 124" className="pf-medal" aria-hidden="true">
      <g className="pf-ribbon" fill={`color-mix(in srgb, ${hue} 55%, #0D0D0D)`}><path d="M28 66L14 120l17-9 11 13 10-46z" /><path d="M72 66l14 54-17-9-11 13-10-46z" /></g>
      <path d={`M${edge}Z`} fill={hue} stroke={hue} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="50" cy="46" r="29" fill="#0D0D0D" />
      <Star x="33" y="29" width="34" height="34" fill={hue} stroke={hue} strokeWidth="1.5" />
    </svg>
  );
}

export default function Portfolio() {
  const { data: portfolio } = useGetPortfolio();
  const { data: timeline } = useGetScoreTimeline();
  const { data: sessions } = useGetRecentSimulationSessions();

  if (!portfolio || !timeline || !sessions) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[36rem] rounded-[2rem] bg-card" />
        <Skeleton className="h-96 rounded-[2rem] bg-card" />
      </div>
    );
  }

  const growth = portfolio.recentGrowth;
  const totals = [
    { label: "Simulations finished", value: portfolio.totalSimulations, hue: "#B98CFF" },
    { label: "Missions logged", value: portfolio.totalMissions, hue: "#FFC72C" },
    { label: "Patterns used", value: portfolio.patternsLearned, hue: "#5AA2FF" },
  ];

  return (
    <div className="pf-page space-y-4 pb-12">
      <header className="pf-hero ar-flood relative overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#FF4D2E]">
        <div className="flex flex-col justify-between gap-10 p-6 md:p-10 lg:pr-0" style={{ containerType: "inline-size" } as CSSProperties}>
          <h1 className="pf-title font-bold">Portfolio</h1>
          <div>
            <p className="text-lg font-bold">Your style</p>
            <h2 className="mt-1 text-4xl font-bold leading-[0.95] tracking-[-0.04em] text-balance md:text-6xl">{portfolio.signatureStyle}</h2>
            <p className="mt-4 max-w-md text-lg font-semibold leading-snug text-pretty">{portfolio.aiInsightSummary}</p>
            <button type="button" onClick={() => window.print()} className="pf-save mt-7"><Download className="h-5 w-5" aria-hidden="true" /> Save as PDF</button>
          </div>
        </div>
        <Pass portfolio={portfolio} />
      </header>

      <dl className="grid grid-cols-3 gap-2 md:gap-4 print:break-inside-avoid">
        {totals.map(({ label, value, hue }, i) => (
          <div key={label} className="ar-rise flex flex-col-reverse justify-end rounded-[1.5rem] p-4 text-[#0D0D0D] md:rounded-[2rem] md:p-7" style={{ background: hue, "--i": i + 3 } as CSSProperties}>
            <dt className="mt-3 text-sm font-bold leading-tight md:text-lg">{label}</dt>
            <dd className="text-5xl font-bold leading-[0.8] tracking-[-0.06em] tabular-nums md:text-8xl">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="overflow-hidden rounded-[2rem] bg-white text-[#0D0D0D] print:break-inside-avoid">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-6 pb-0 md:p-10 md:pb-0">
          <h2 className="text-3xl font-bold leading-none tracking-[-0.03em] md:text-4xl">Overall score over time</h2>
          {growth !== 0 && <p className="text-lg font-bold">{growth > 0 ? "Up" : "Down"} {Math.abs(growth)} in 30 days</p>}
        </div>
        {timeline.length > 1 ? <Climb timeline={timeline} /> : (
          <div className="pf-foot">
            <div className="relative p-6 md:p-10">
              <p className="max-w-sm text-lg font-semibold leading-snug text-pretty">Practice on two different days, and your climb starts here.</p>
              <Link href="/simulations" className="pf-save mt-5">Start a simulation <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
            </div>
            <Person bust color="#FF4D2E" index={1} emotion="engaged" className="pf-waiting" />
          </div>
        )}
      </section>

      <section className="rounded-[2rem] bg-card p-6 md:p-10 print:break-inside-avoid">
        <h2 className="text-3xl font-bold leading-none tracking-[-0.03em] md:text-4xl">Strengths</h2>
        {portfolio.keyStrengths.length ? (
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {portfolio.keyStrengths.map((strength, i) => (
              <li key={strength} className="pf-award" style={{ "--i": i } as CSSProperties}>
                <Medal hue={MEDALS[i % MEDALS.length]} />
                <p className="mt-3 text-lg font-bold leading-tight text-balance">{strength}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 max-w-lg text-lg font-semibold leading-snug text-pretty">Score 70 or more in a skill and you earn a medal here. So do the patterns you use most.</p>
        )}
      </section>

      <section className="pt-10 print:break-inside-avoid">
        <h2 className="px-1 text-4xl font-bold leading-none tracking-[-0.035em] md:text-5xl">Recent simulations</h2>
        {sessions.length ? (
          <ul className="mt-5 grid gap-2">
            {sessions.slice(0, 5).map((session, i) => {
              const finished = session.status === "completed";
              return (
                <li key={session.id} className="ar-rise" style={{ "--i": i } as CSSProperties}>
                  <Link href={`/simulations/session/${session.id}${finished ? "/feedback" : ""}`} className="pf-row">
                    <span className="pf-face"><Person {...counterpart(session.simulationId)} emotion={finished ? "nodding" : moodFor(session.difficulty, session.tone)} className="h-full w-full" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold leading-tight tracking-tight md:text-xl">{session.simulationTitle}</span>
                      <DifficultyMeter level={session.difficulty} steps={3} plain className="mt-1.5 opacity-80" />
                    </span>
                    <span className="pf-state" data-finished={finished || undefined}>
                      {finished ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <ArrowRight className="h-5 w-5" aria-hidden="true" />}
                      <span className="sr-only sm:not-sr-only">{finished ? "Finished" : "Carry on"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 max-w-lg px-1 text-lg font-semibold leading-snug">Sessions you start are listed here, so you can pick them up again.</p>
        )}
      </section>
    </div>
  );
}
