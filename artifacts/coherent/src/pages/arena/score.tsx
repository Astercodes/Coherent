import { useEffect, useState, type CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, Check, RotateCcw, TriangleAlert } from "lucide-react";
import type { EmotionState } from "./data";
import { House } from "./house";
import { scoreColor } from "./look";
import { Person } from "./person";
import type { ScoreBreakdown, SessionConfig } from "./types";

const SCORE_LABELS: Record<string, string> = {
  fluency: "Fluency", structure: "Structure", persuasion: "Persuasion",
  confidence: "Confidence", engagement: "Engagement", adaptability: "Adaptability",
};

/** Counts up to the score while the seats fill. */
function useCountUp(target: number, ms = 1600) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(target); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / ms);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

export function ScorePanel({ scores, config, onRestart }: { scores: ScoreBreakdown; config: SessionConfig; onRestart: () => void }) {
  const shown = useCountUp(scores.overall);
  const mood: EmotionState = scores.overall >= 80 ? "impressed" : scores.overall >= 60 ? "nodding" : "skeptical";

  return (
    <div className="space-y-4">
      <header className="overflow-hidden rounded-[2rem] bg-primary p-6 text-[#0D0D0D] md:p-10">
        <div className="grid gap-10 xl:grid-cols-[5fr_7fr] xl:items-end">
          <div className="flex h-full flex-col">
            <p className="text-lg font-bold">Performance report</p>
            <h1 className="mt-2 text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{config.subScenario || config.arenaType}</h1>
            <p className="mt-5 max-w-md text-lg font-semibold leading-snug text-pretty xl:mt-auto xl:pt-10">{scores.overallFeedback}</p>
          </div>
          <div role="img" aria-label={`Arena score: ${scores.overall} out of 100`}>
            {/* One seat per point, filling from the left. */}
            <House
              rows={4}
              seats={Array.from({ length: 100 }, (_, i) => {
                const won = i < scores.overall;
                return { key: String(i), fill: won ? "#FFFFFF" : "#0D0D0D", className: won ? "ar-dot-won" : "ar-dot-lost" };
              })}
            >
              <span className="ar-score font-bold tracking-tighter">{shown}</span>
              <span className="text-sm font-bold md:text-base">Arena score</span>
            </House>
          </div>
        </div>
      </header>

      <section className="rounded-3xl bg-card p-5 md:p-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Six skills</h2>
          <div className="flex -space-x-2" aria-hidden="true">
            {config.participants.slice(0, 5).map((p, i) => <Person key={p.id} color={p.color} index={i} emotion={mood} className="h-11 w-11" />)}
          </div>
        </div>
        <dl className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">
          {Object.entries(scores.breakdown).map(([key, val], i) => (
            <div key={key}>
              <div className="flex items-baseline justify-between">
                <dt className="text-lg font-semibold">{SCORE_LABELS[key] ?? key}</dt>
                <dd className="text-3xl font-bold tracking-tight">{val}</dd>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div className="ar-fill h-full rounded-full" style={{ width: `${val}%`, background: scoreColor(val), "--i": i } as CSSProperties} />
              </div>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {[
          { title: "Strengths", items: scores.strengths, icon: Check, color: "#22C55E" },
          { title: "To improve", items: scores.weaknesses, icon: TriangleAlert, color: "#FF4D2E" },
        ].map(({ title, items, icon: Icon, color }) => (
          <section key={title} className="rounded-3xl bg-card p-5 md:p-8">
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            <ul className="mt-4 space-y-3">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-3 leading-snug">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.5} style={{ color }} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {scores.keyMoments?.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Key moments</h2>
          <ol className="mt-4 divide-y divide-border">
            {scores.keyMoments.map((m, i) => {
              const good = m.impact === "positive";
              const Icon = good ? ArrowUpRight : ArrowDownRight;
              return (
                <li key={i} className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-1 py-4 md:grid-cols-[auto_9rem_1fr]">
                  <Icon className="h-6 w-6" strokeWidth={2.5} style={{ color: good ? "#22C55E" : "#FF4D2E" }} aria-label={good ? "Helped you" : "Cost you"} />
                  <span className="font-bold">Exchange {m.exchange}</span>
                  <span className="col-start-2 text-muted-foreground md:col-start-3">{m.observation}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="flex flex-col gap-6 rounded-[2rem] bg-secondary p-6 text-[#0D0D0D] md:flex-row md:items-end md:justify-between md:p-10">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold">Next focus</h2>
          <p className="mt-2 text-2xl font-bold leading-tight tracking-tight text-pretty md:text-3xl">{scores.nextFocus}</p>
        </div>
        <button type="button" onClick={onRestart} className="group inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0D0D0D] px-7 text-lg font-bold text-white">
          <RotateCcw className="h-5 w-5 transition-transform duration-500 group-hover:-rotate-180" /> Try another arena
        </button>
      </section>
    </div>
  );
}
