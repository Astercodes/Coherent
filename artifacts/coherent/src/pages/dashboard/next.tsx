import { useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetDashboardSummaryQueryKey, type ActivityItem, type DashboardSummary } from "@workspace/api-client-react";
import { ArrowRight, Plus } from "lucide-react";
import { Link } from "wouter";
import { kindLook } from "@/components/practice/kinds";
import { Person } from "@/components/practice/person";
import { DifficultyMeter } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useGoals, useUpdateGoal, type Goal } from "@/pages/goals/data";
import { CogCheck } from "@/pages/goals/gears";
import { HORIZONS, horizonLook, typeLook } from "@/pages/goals/look";
import { LEVEL, missionHue } from "@/pages/missions/look";
import { Target } from "@/pages/missions/target";
import { categoryLook, counterpart, moodFor } from "@/pages/simulations/look";
import { isNew, roomOf } from "./look";

const Go = ({ children }: { children: string }) => (
  <span className="db-go">{children} <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" /></span>
);

/** The next simulation to rehearse, and the next mission to try for real. */
export function UpNext({ summary }: { summary: DashboardSummary }) {
  const { recommendedSimulation: sim, recommendedMission: mission } = summary;
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {sim && (
        <Link href={`/simulations/${sim.id}`} className="db-next group xl:col-span-2" style={{ "--hue": categoryLook(sim.category).hue } as CSSProperties}>
          <span className="relative z-10 flex h-full flex-col items-start md:max-w-[62%]">
            <span className="text-lg font-bold">{isNew(summary) ? "Start here" : "Rehearse next"}</span>
            <span className="mt-3 block text-4xl font-bold leading-[0.95] tracking-[-0.04em] text-balance md:text-6xl">{sim.title}</span>
            <span className="mt-4 block text-lg font-semibold leading-snug text-pretty">{sim.description}</span>
            <span className="mt-auto block pt-8"><Go>{`Rehearse it, ${sim.estimatedMinutes} min`}</Go></span>
          </span>
          <span className="db-halo" aria-hidden="true" />
          <Person bust {...counterpart(sim.id, sim.category)} emotion={moodFor(sim.difficulty)} className="db-them" />
        </Link>
      )}
      {mission && (
        <Link href={`/missions/${mission.id}`} className="db-next db-mission group" style={{ "--hue": missionHue(mission.category) } as CSSProperties}>
          <span className="relative z-10 flex h-full flex-col items-start">
            <span className="text-lg font-bold">Try it for real</span>
            <span className="mt-3 block text-3xl font-bold leading-none tracking-[-0.03em] text-balance md:text-4xl">{mission.title}</span>
            <span className="mt-3 block font-semibold leading-snug text-pretty">{mission.description}</span>
            <DifficultyMeter level={mission.difficulty} steps={3} plain className="mt-4" />
            <span className="mt-auto block pt-8"><Go>Open mission</Go></span>
          </span>
          <Target level={LEVEL[mission.difficulty] ?? 1} className="db-aim" />
        </Link>
      )}
    </div>
  );
}

/** Everything you started and haven't finished, whichever screen it's on. */
export function Unfinished({ items }: { items: ActivityItem[] }) {
  if (!items.length) return null;
  return (
    <section className="pt-8">
      <h2 className="db-h2 px-1">Pick up where you left off</h2>
      <ul className="mt-5 grid gap-2 md:grid-cols-2">
        {items.map((item, i) => {
          const { icon: Icon, hue } = roomOf(item.area);
          return (
            <li key={`${item.area}-${item.id}-${item.href}`} className={cn("ar-rise flex", i === 0 && items.length % 2 === 1 && "md:col-span-2")} style={{ "--hue": hue, "--i": i } as CSSProperties}>
              <Link href={item.href} className="db-resume group">
                <span className="db-chip"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-lg font-bold leading-tight tracking-tight md:text-xl">{item.title}</span>
                  <span className="mt-1 block font-medium leading-tight opacity-80">{item.description}</span>
                </span>
                <ArrowRight className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const SHOWN = 3;
const soonest = (a: Goal, b: Goal) => HORIZONS.findIndex((h) => h.id === a.horizon) - HORIZONS.findIndex((h) => h.id === b.horizon);

/** The goals that come due first. You can finish one without leaving the page. */
export function Goals() {
  const client = useQueryClient();
  const { data: goals } = useGoals();
  const update = useUpdateGoal();
  // What you finish here stays put, so you can see it done or undo it.
  const [ticked, setTicked] = useState<number[]>([]);
  const open = goals?.filter((g) => !g.isCompleted || ticked.includes(g.id)).sort(soonest) ?? [];
  const toggle = (goal: Goal) => {
    setTicked((ids) => [...ids, goal.id]);
    update.mutate({ id: goal.id, isCompleted: !goal.isCompleted }, { onSuccess: () => client.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() }) });
  };

  return (
    <section className="flex min-w-0 flex-col rounded-[2rem] bg-card p-6 md:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="db-h2">Your goals</h2>
        <Link href="/goals" className="db-more">{open.length > SHOWN ? `All ${open.length}` : "Goal Engine"}</Link>
      </div>
      {!goals ? <Skeleton className="mt-6 min-h-44 flex-1 rounded-3xl bg-muted" /> : open.length ? (
        <ul className="mt-5 space-y-2">
          {open.slice(0, SHOWN).map((goal) => (
            <li key={goal.id} className="db-goal" data-done={goal.isCompleted || undefined} style={{ "--hue": typeLook(goal.type).hue } as CSSProperties}>
              <CogCheck done={goal.isCompleted} onClick={() => toggle(goal)} label={goal.isCompleted ? `Mark ${goal.title} as not done` : `Mark ${goal.title} as done`} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-lg font-bold leading-tight tracking-tight">{goal.title}</span>
                <span className="mt-1 block font-medium leading-tight opacity-80">
                  {horizonLook(goal.horizon).label}{goal.targetValue > 1 && `, ${goal.currentValue} of ${goal.targetValue}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Link href="/goals" className="db-empty mt-5"><Plus className="h-7 w-7 shrink-0" aria-hidden="true" /> {goals.length ? "All done. Set another goal" : "Set your first goal"}</Link>
      )}
    </section>
  );
}

/** One thing from the Vault to say out loud today. */
export function Drill({ pick }: { pick: NonNullable<DashboardSummary["vaultPick"]> }) {
  const { one, hue } = kindLook(pick.type);
  return (
    <Link href={`/vault?item=${pick.id}`} className="db-drill group" style={{ "--hue": hue } as CSSProperties}>
      <span className="text-lg font-bold">{one} from your Vault</span>
      <span className="db-quote">
        <span className="block text-2xl font-bold leading-[1.05] tracking-[-0.03em] text-balance md:text-3xl">{pick.name}</span>
        <span className="mt-2 line-clamp-3 font-semibold leading-snug">{pick.content}</span>
      </span>
      <span className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <span className="font-bold leading-tight">{pick.sourcePerson && <>{pick.sourcePerson}<br /></>}<span className="font-semibold">{pick.usageCount ? `Drilled ${pick.usageCount === 1 ? "once" : `${pick.usageCount} times`}` : "Not drilled yet"}</span></span>
        <Go>Drill it</Go>
      </span>
    </Link>
  );
}
