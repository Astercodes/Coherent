import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, Check, RotateCcw, TriangleAlert } from "lucide-react";
import { Person, type EmotionState } from "@/components/practice/person";
import { scoreColor, useCountUp } from "@/components/practice/ui";
import { House } from "./house";
import { Minutes } from "./meeting/review";
import { FactCheck } from "./news/review";
import { PanelVerdicts, SlideNotes } from "./pitch/review";
import { KnowledgeReport } from "./subject/review";
import type { ScoreBreakdown, SessionConfig } from "./types";

const SCORE_LABELS: Record<string, string> = {
  fluency: "Fluency", structure: "Structure", persuasion: "Persuasion",
  confidence: "Confidence", engagement: "Engagement", adaptability: "Adaptability",
};

const SLOWEST = 80;
const FASTEST = 220;
const alongPace = (wpm: number) => `${Math.max(0, Math.min(100, ((wpm - SLOWEST) / (FASTEST - SLOWEST)) * 100))}%`;

/** How fast you spoke, against the pace that's easy to follow. */
function Delivery({ replies, seconds, wordsPerMinute: wpm }: NonNullable<ScoreBreakdown["delivery"]>) {
  const verdict = wpm < 110 ? "Slow. Fine for weight, but shorten your pauses to keep the room with you."
    : wpm <= 165 ? "A pace that's easy to follow."
    : "Fast. Slow down on the lines that matter most.";
  return (
    <section className="grid gap-6 rounded-3xl bg-card p-5 md:grid-cols-[auto_1fr] md:items-center md:gap-12 md:p-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Your voice</h2>
        <p className="mt-3 text-5xl font-bold leading-none tracking-tight">{wpm} <span className="text-lg font-semibold tracking-normal text-muted-foreground">words a minute</span></p>
      </div>
      <div>
        <div className="relative h-3 rounded-full bg-muted" aria-hidden="true">
          <span className="absolute inset-y-0 rounded-full bg-[#22C55E]/60" style={{ left: alongPace(120), right: `calc(100% - ${alongPace(160)})` }} />
          <span className="absolute top-1/2 h-7 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: alongPace(wpm) }} />
        </div>
        <p className="mt-4 text-lg font-semibold leading-snug">{verdict}</p>
        <p className="mt-1 text-muted-foreground">You spoke {replies === 1 ? "once" : `${replies} times`}, for {seconds < 60 ? `${seconds} seconds` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`} in all. The green band is 120 to 160.</p>
      </div>
    </section>
  );
}

export function ScorePanel({ scores, config, again = "Try another arena", busy = false, onRestart }: { scores: ScoreBreakdown; config: SessionConfig; again?: string; busy?: boolean; onRestart: () => void }) {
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

      {scores.panel && scores.panel.length > 0 && <PanelVerdicts panel={scores.panel} pitch={scores.pitch} config={config} />}

      {scores.subject && <KnowledgeReport {...scores.subject} />}
      {scores.news && <FactCheck {...scores.news} sources={config.news?.sources} />}

      {scores.meeting && <Minutes meeting={scores.meeting} config={config} />}

      {scores.delivery && <Delivery {...scores.delivery} />}

      {scores.slides && scores.slides.length > 0 && config.pitch?.deck && <SlideNotes notes={scores.slides} deck={config.pitch.deck} />}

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
        <button type="button" onClick={onRestart} disabled={busy} className="group inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0D0D0D] px-7 text-lg font-bold text-white">
          <RotateCcw className="h-5 w-5 transition-transform duration-500 group-hover:-rotate-180" /> {again}
        </button>
      </section>
    </div>
  );
}
