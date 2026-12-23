import { useState, type CSSProperties } from "react";
import { useListMissions, type Mission } from "@workspace/api-client-react";
import { ArrowRight, Check, Clock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CATEGORIES, LEVEL, missionHue } from "./look";
import { Target } from "./target";
import { Trail } from "./trail";
import "./missions.css";

type Filter = "all" | (typeof CATEGORIES)[number];

function Hero({ missions, category }: { missions: Mission[]; category: Filter }) {
  const [, setLocation] = useLocation();
  const [pointed, setPointed] = useState<number | null>(null);

  const done = missions.filter((m) => m.completedAt).length;
  const inArea = (m: Mission) => category === "all" || m.category === category;
  // The first unfinished stop in the chosen area, or its first stop once all are done.
  const unfinished = missions.findIndex((m) => inArea(m) && !m.completedAt);
  const next = unfinished >= 0 ? unfinished : Math.max(0, missions.findIndex(inArea));
  const at = pointed ?? next;
  const mission = missions[at];

  return (
    <header className="rounded-[2rem] bg-secondary text-[#0D0D0D]">
      <div className="grid gap-8 p-6 md:p-10 lg:grid-cols-[5fr_6fr] lg:gap-10">
        <div className="flex flex-col justify-between gap-6" style={{ containerType: "inline-size" } as CSSProperties}>
          <h1 className="ms-title font-bold">Missions</h1>
          <div>
            <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
              Small challenges to try with real people. Do one, then log what you said and get a score.
            </p>
            {mission && (
              <Link href={`/missions/${mission.id}`} className="group mt-6 flex min-h-20 items-center gap-4 rounded-3xl bg-[#0D0D0D] py-4 pl-6 pr-4 text-white">
                <span key={mission.id} className="ar-rise min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-secondary">
                    {mission.completedAt ? "Done" : at === unfinished ? "Next up" : `${mission.estimatedMinutes} min`}
                  </span>
                  <span className="block text-xl font-bold leading-tight tracking-tight">{mission.title}</span>
                </span>
                <ArrowRight className="h-12 w-12 shrink-0 rounded-full bg-secondary p-3 text-[#0D0D0D] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-col">
          <p className="text-lg font-bold lg:self-end"><span className="text-3xl tracking-tight">{done}</span> of {missions.length} done</p>
          <Trail
            missions={missions}
            at={at}
            category={category}
            onHover={setPointed}
            onLeave={() => setPointed(null)}
            onPick={(m) => setLocation(`/missions/${m.id}`)}
          />
        </div>
      </div>
    </header>
  );
}

function MissionCard({ mission, index }: { mission: Mission; index: number }) {
  return (
    <Link
      href={`/missions/${mission.id}`}
      className="ms-card ar-rise flex min-h-[19rem] flex-col rounded-[1.75rem] bg-card p-6"
      style={{ "--hue": missionHue(mission.category), "--i": index % 12 } as CSSProperties}
    >
      <Target level={LEVEL[mission.difficulty] ?? 1} done={Boolean(mission.completedAt)} />
      <span className="flex items-center justify-between text-sm font-semibold">
        <span className="ms-tag capitalize">{mission.category}</span>
        {mission.completedAt
          ? <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> Done</span>
          : <span className="inline-flex items-center gap-1.5 opacity-75"><Clock className="h-4 w-4" aria-hidden="true" /> {mission.estimatedMinutes} min</span>}
      </span>
      <h2 className="mt-5 text-2xl font-bold leading-[1.05] tracking-tight text-balance">{mission.title}</h2>
      <p className="mt-2.5 text-[15px] leading-snug opacity-75 text-pretty">{mission.description}</p>
      <span className="mt-auto pt-6 text-sm font-semibold capitalize">{mission.difficulty}</span>
    </Link>
  );
}

export default function Missions() {
  const { data: missions } = useListMissions();
  const [category, setCategory] = useState<Filter>("all");
  const shown = missions?.filter((m) => category === "all" || m.category === category);

  return (
    <div className="space-y-4 pb-12">
      {missions ? <Hero missions={missions} category={category} /> : <Skeleton className="h-[520px] rounded-[2rem] bg-card" />}

      <div className="flex flex-wrap gap-2 py-2" role="group" aria-label="Filter by area">
        {(["all", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={cn(
              "min-h-11 rounded-full px-5 font-semibold capitalize transition-[background-color,color,scale] duration-200 active:scale-95",
              category === c ? "text-[#0D0D0D]" : "bg-card hover:bg-muted",
            )}
            style={category === c ? { background: c === "all" ? "#FFFFFF" : missionHue(c) } : undefined}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {!shown && [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-72 rounded-[1.75rem] bg-card" />)}
        {shown?.map((mission, i) => <MissionCard key={mission.id} mission={mission} index={i} />)}
      </div>
    </div>
  );
}
