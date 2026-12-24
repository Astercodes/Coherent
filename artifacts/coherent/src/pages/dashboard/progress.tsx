import type { CSSProperties } from "react";
import type { DashboardSummary } from "@workspace/api-client-react";
import { ArrowRight, BarChart3, Library, MessageSquare } from "lucide-react";
import { Link } from "wouter";
import { Person } from "@/components/practice/person";
import { SKILLS, faceOf } from "@/pages/insights/look";
import { roomOf } from "./look";

/** Your five skills in a race to 100. */
export function Race({ summary }: { summary: DashboardSummary }) {
  return (
    <section className="rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="db-h2">How you're coming across</h2>
        <Link href="/insights" className="db-more">See insights</Link>
      </div>
      <ul className="mt-6 space-y-2">
        {SKILLS.map(({ key, name, color }, i) => {
          const score = summary[key];
          return (
            <li key={key} className="db-lane" style={{ "--hue": color, "--score": score, "--i": i } as CSSProperties}>
              <span className="db-lane-name">{name}</span>
              <span className="db-track">
                <span className="db-run"><Person color={color} index={i} emotion={faceOf(score)} className="db-runner" /></span>
              </span>
              <span className="db-lane-score" data-none={!score || undefined}>{score || "No score"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const weekday = (date: string, style: "short" | "long") => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: style, timeZone: "UTC" });

/** The last seven days. A day fills up the more you practice. */
export function Week({ summary }: { summary: DashboardSummary }) {
  const { week } = summary;
  const total = week.reduce((sum, d) => sum + d.count, 0);
  const most = Math.max(4, ...week.map((d) => d.count));
  return (
    <section id="week" className="flex flex-col rounded-[2rem] min-w-0 bg-[#FFC72C] p-6 text-[#0D0D0D] md:p-8">
      <h2 className="db-h2">Your week</h2>
      <p className="mt-3 text-lg font-semibold leading-snug">{total ? `You practiced ${total === 1 ? "once" : `${total} times`} in seven days.` : "Nothing yet. One session today starts your streak."}</p>
      <ol className="mt-6 grid min-h-52 flex-1 grid-cols-7 gap-1.5">
        {week.map(({ date, count }, i) => (
          <li key={date} className="flex flex-col items-center gap-2" aria-label={`${weekday(date, "long")}: ${count}`}>
            <span className="db-day" aria-hidden="true">
              {count > 0 && <span className="db-day-fill" style={{ "--h": count / most, "--i": i } as CSSProperties}>{count}</span>}
            </span>
            <span className="db-day-name" data-today={i === 6 || undefined} aria-hidden="true">{weekday(date, "short").slice(0, 2)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function when(date: string) {
  const at = new Date(date);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The latest from every room. */
export function Activity({ summary }: { summary: DashboardSummary }) {
  return (
    <section className="min-w-0 rounded-[2rem] bg-card p-6 md:p-8 lg:col-span-2">
      <h2 className="db-h2">Lately</h2>
      {summary.recentActivity.length ? (
        <ul className="db-log mt-5">
          {summary.recentActivity.map((item, i) => {
            const { icon: Icon, hue } = roomOf(item.area);
            return (
              <li key={`${item.area}-${item.id}`} style={{ "--hue": hue, "--i": i } as CSSProperties}>
                <Link href={item.href} className="db-entry">
                  <span className="db-dot"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold leading-tight tracking-tight">{item.title}</span>
                    <span className="block truncate font-medium opacity-80">{item.description}, {when(item.createdAt).toLowerCase().replace(/^[a-z]{3} /, (m) => m[0].toUpperCase() + m.slice(1))}</span>
                  </span>
                  {item.score !== undefined && <span className="text-2xl font-bold tracking-tight tabular-nums"><span className="sr-only">Score </span>{item.score}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="db-log mt-5">
          {([["Rehearse a conversation", "#5AA2FF", MessageSquare], ["Get your score", "#4ADE80", BarChart3], ["Keep the lines that worked", "#FFC72C", Library]] as const).map(([step, hue, Icon]) => (
            <p key={step} className="db-entry" style={{ "--hue": hue } as CSSProperties}>
              <span className="db-dot"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="text-lg font-bold">{step}</span>
            </p>
          ))}
          <Link href="/simulations" className="db-go mt-5">Browse simulations <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </div>
      )}
    </section>
  );
}
