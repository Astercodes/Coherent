import { useEffect, useId, useState } from "react";
import { formatScore } from "@/components/layout/states";
import { cn } from "@/lib/utils";

const WAVE_POINTS = 24;

/** The surface of the fill, `level` percent up. The wave settles as `calm` goes from 0 to 1. */
function surface(level: number, calm: number) {
  const height = 5 * (1 - calm) + 1;
  const points = Array.from({ length: WAVE_POINTS + 1 }, (_, i) => {
    const x = i / WAVE_POINTS;
    const y = 100 - level + Math.sin(x * Math.PI * 3 + calm * 16) * height;
    return `${(x * 100).toFixed(1)}% ${y.toFixed(2)}%`;
  });
  return `polygon(0% 100%, ${points.join(", ")}, 100% 100%)`;
}

/** A speech bubble that fills up to the score. */
export function ScoreBubble({ score, fill, empty, className }: { score: number; fill: string; empty: string; className?: string }) {
  const clip = `bubble-${useId().replace(/\W/g, "")}`;
  const [t, setT] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(1); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const next = Math.min(1, Math.max(0, now - start) / 2200);
      setT(next);
      if (next < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const eased = 1 - (1 - t) ** 3;
  const shown = Math.round(score * eased);
  const number = <b>{score > 0 ? shown : formatScore(score)}</b>;

  return (
    <div className={cn("sm-bubble", className)} style={{ clipPath: `url(#${clip})` }} aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <clipPath id={clip} clipPathUnits="objectBoundingBox">
          <path d="M.15 0H.85Q1 0 1 .18V.67Q1 .85 .85 .85H.36L.13 1Q.16 .92 .15 .85Q0 .85 0 .67V.18Q0 0 .15 0Z" />
        </clipPath>
      </svg>
      <div style={{ background: empty, color: fill }}>{number}</div>
      <div style={{ background: fill, color: empty, clipPath: surface(score * eased * 0.85 + (score > 0 ? 15 * eased : 0), eased) }}>{number}</div>
    </div>
  );
}
