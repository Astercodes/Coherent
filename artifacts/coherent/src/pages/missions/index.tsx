import { useState } from "react";
import { useListMissions } from "@workspace/api-client-react";
import { ArrowRight, Check, Clock } from "lucide-react";
import { Link } from "wouter";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const CATEGORIES = ["all", "career", "social", "leadership", "negotiation", "networking"] as const;

export default function Missions() {
  const { data: missions } = useListMissions();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("all");
  const shown = missions?.filter((m) => category === "all" || m.category === category);

  return (
    <div className="space-y-8 pb-8">
      <PageHeader title="Missions" description="Small challenges to try with real people. Do one, then log what you said and get a score." />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by area">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors duration-200",
              category === c ? "bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {!shown && [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
        {shown?.map((mission) => (
          <Link
            key={mission.id}
            href={`/missions/${mission.id}`}
            className="group flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors duration-200 hover:border-secondary"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold capitalize text-secondary">{mission.category}</span>
              {mission.completedAt ? (
                <span className="flex items-center gap-1 font-medium text-success"><Check className="h-4 w-4" /> Done</span>
              ) : (
                <span className="flex items-center gap-1.5 text-muted-foreground"><Clock className="h-3.5 w-3.5" /> {mission.estimatedMinutes} min</span>
              )}
            </div>
            <h2 className="mt-4 text-xl font-bold leading-snug text-balance">{mission.title}</h2>
            <p className="mt-2 flex-1 text-sm text-muted-foreground text-pretty">{mission.description}</p>
            <span className="mt-6 flex items-center justify-between text-sm">
              <span className="capitalize text-muted-foreground">{mission.difficulty}</span>
              <ArrowRight className="h-5 w-5 text-secondary transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
