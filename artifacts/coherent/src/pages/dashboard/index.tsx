import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Building } from "./building";
import { Drill, Goals, Unfinished, UpNext } from "./next";
import { Activity, Race, Week } from "./progress";
import "@/components/practice/practice.css";
import "@/pages/goals/goals.css";
import "@/pages/missions/missions.css";
import "./dashboard.css";

export default function Dashboard() {
  const { data: summary } = useGetDashboardSummary();

  if (!summary) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-[52rem] rounded-[2rem] bg-card" />
        <Skeleton className="h-96 rounded-[2rem] bg-card" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-12">
      <Building summary={summary} />
      <UpNext summary={summary} />
      <Unfinished items={summary.unfinished} />
      <div className={cn("grid gap-4", summary.unfinished.length > 0 && "pt-8", summary.vaultPick && "lg:grid-cols-2")}>
        <Goals />
        {summary.vaultPick && <Drill pick={summary.vaultPick} />}
      </div>
      <Race summary={summary} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Week summary={summary} />
        <Activity summary={summary} />
      </div>
    </div>
  );
}
