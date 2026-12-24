import { useState, type CSSProperties } from "react";
import { useGetInsightScores, useGetRecommendations, useGetSkillHeatmap } from "@workspace/api-client-react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { useCountUp } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { Balance } from "./balance";
import { Lineup } from "./lineup";
import { LEVELS, NEXT, levelOf, withScores, type SkillKey } from "./look";
import "@/components/practice/practice.css";
import "./insights.css";

function Overall({ score }: { score: number }) {
  const shown = useCountUp(score);
  return (
    <p className="flex items-end gap-3">
      <span className="text-8xl font-bold leading-[0.74] tracking-[-0.06em] tabular-nums md:text-9xl">{shown}</span>
      <span className="text-lg font-bold leading-tight">overall,<br />out of 100</span>
    </p>
  );
}

export default function Insights() {
  const { data: scores } = useGetInsightScores();
  const { data: ranked } = useGetSkillHeatmap();
  const { data: recommendations } = useGetRecommendations();
  const [picked, setPicked] = useState<SkillKey | null>(null);

  if (!scores || !ranked || !recommendations) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[36rem] rounded-[2rem] bg-card" />
        <Skeleton className="h-96 rounded-[2rem] bg-card" />
      </div>
    );
  }

  const skills = withScores(scores);
  const skill = skills.find((s) => s.key === picked);
  const scored = scores.communicationScore > 0 || skills.some((s) => s.score > 0);

  return (
    <div className="space-y-4 pb-12">
      <header className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#4ADE80] lg:grid lg:grid-cols-[5fr_6fr]">
        <div className="flex flex-col justify-between gap-8 p-6 md:p-10 lg:pr-0" style={{ containerType: "inline-size" } as CSSProperties}>
          <h1 className="in-title font-bold">Insights</h1>
          <div className="space-y-7">
            {scores.communicationScore > 0 && <Overall score={scores.communicationScore} />}
            <div className={scored ? "min-h-36" : undefined} aria-live="polite">
              {skill ? (
                <div key={skill.key} className="in-says ar-say">
                  <p className="flex items-baseline justify-between gap-3 text-xl font-bold">
                    {skill.name}<span className="text-base" style={{ color: skill.score ? LEVELS[levelOf(skill.score)].hue : undefined }}>{skill.score ? LEVELS[levelOf(skill.score)].label : "No score yet"}</span>
                  </p>
                  <p className="mt-2 font-semibold leading-snug text-pretty">{skill.from}</p>
                </div>
              ) : (
                <>
                  <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
                    {scored ? "Your skills stand as tall as you've made them. Pick one to see where its score comes from." : "Finish one simulation, and your skills start to stand up."}
                  </p>
                  {!scored && (
                    <Link href="/simulations" className="group mt-6 inline-flex min-h-15 items-center gap-3 rounded-full bg-[#0D0D0D] px-7 text-lg font-bold text-white transition-colors duration-200 hover:bg-white hover:text-[#0D0D0D]">
                      Start a simulation <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        <Lineup skills={skills} value={picked} onChange={setPicked} />
      </header>

      {scored && <Balance skills={skills} ranked={ranked} value={picked} onChange={setPicked} />}

      {recommendations.length > 0 && (
        <section className="pt-10">
          <h2 className="px-1 text-4xl font-bold leading-none tracking-[-0.035em] md:text-5xl">What to do next</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {recommendations.map((rec, i) => {
              const { label, hue, icon: Icon, href } = NEXT[rec.type];
              return (
                <li key={rec.id} className="ar-rise flex" style={{ "--hue": hue, "--i": i + 3 } as CSSProperties}>
                  <Link href={href(rec.resourceId)} className="in-next">
                    <Icon className="in-emblem" strokeWidth={1.75} aria-hidden="true" />
                    <span className="flex items-center justify-between font-bold">{label}<ArrowRight className="in-arrow" aria-hidden="true" /></span>
                    <span className="mt-8 block max-w-sm text-3xl font-bold leading-none tracking-[-0.03em] text-balance">{rec.title}</span>
                    <span className="mt-3 block max-w-sm font-semibold leading-snug text-pretty">{rec.reason}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
