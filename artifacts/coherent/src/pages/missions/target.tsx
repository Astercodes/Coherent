import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const RINGS = [92, 62, 32];

/**
 * A target with one filled ring per level of difficulty, from the middle out.
 * A finished mission has a tick in the bull's-eye.
 */
export function Target({ level, done = false, className }: { level: number; done?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={cn("ms-target", className)} aria-hidden="true">
      {RINGS.map((r, i) => (
        <circle key={r} cx="100" cy="100" r={r} className="ms-ring" data-on={RINGS.length - i <= level || undefined} style={{ "--i": i } as CSSProperties} />
      ))}
      {done && <path d="M86 101l10 10 19-21" className="ms-tick" pathLength="1" />}
    </svg>
  );
}

/** Where the dart lands: the higher the score, the nearer the middle. */
export function ScoreTarget({ score, seed, className }: { score: number; seed: number; className?: string }) {
  const distance = ((100 - score) / 100) * 168;
  const angle = ((seed * 137 + 215) % 360) * (Math.PI / 180);
  const x = 200 + Math.cos(angle) * distance;
  const y = 200 + Math.sin(angle) * distance;
  return (
    <svg viewBox="0 0 400 400" className={cn("overflow-visible", className)} aria-hidden="true">
      {[196, 158, 120, 82, 44].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} fill={i % 2 ? "#FFFFFF" : "#0D0D0D"} className="ms-hoop" style={{ "--i": i } as CSSProperties} />
      ))}
      <circle cx="200" cy="200" r="14" fill="#FF4D2E" className="ms-hoop" style={{ "--i": 5 } as CSSProperties} />
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <circle r="16" className="ms-hit" />
        <g className="ms-dart">
          <path d="M0 0L26-26" stroke="#0D0D0D" strokeWidth="13" strokeLinecap="round" />
          <path d="M0 0L26-26" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M22-22L64-64" stroke="#0D0D0D" strokeWidth="20" strokeLinecap="round" />
          <path d="M22-22L64-64" stroke="#FF4D2E" strokeWidth="13" strokeLinecap="round" />
          <path d="M56-56l2-30 22-22 4 24 24 4-22 22z" fill="#FFC72C" stroke="#0D0D0D" strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
