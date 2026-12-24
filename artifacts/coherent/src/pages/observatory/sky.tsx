import { useRef, type CSSProperties } from "react";
import { useWatchPointer } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { METRICS, type Metrics } from "./look";

const STAR = "M0-14 3.6-3.6 14 0 3.6 3.6 0 14-3.6 3.6-14 0-3.6-3.6Z";

/** Faint stars behind the map, the same ones on every visit. */
const DUST = Array.from({ length: 70 }, (_, i) => {
  const angle = i * 2.39996;
  const r = 285 * Math.sqrt((i + 0.5) / 70);
  return { x: 300 + r * Math.cos(angle), y: 300 + r * Math.sin(angle), r: 1 + ((i * 7) % 5) * 0.45 };
});

/** Where the ten stars rest before there is anything to map. */
const LOOSE = [186, 214, 178, 222, 190, 172, 218, 184, 206, 176];

const place = (i: number, r: number) => {
  const a = (i / METRICS.length) * Math.PI * 2 - Math.PI / 2;
  return [300 + r * Math.cos(a), 300 + r * Math.sin(a)] as const;
};

/**
 * Your thinking as a constellation, seen through the eyepiece. Each star is one of the ten measures,
 * and the higher it scores the further out it shines.
 */
export function Sky({ metrics, active, onActive, className }: {
  metrics: Metrics | null; active: number | null; onActive: (i: number | null) => void; className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useWatchPointer(ref);
  const stars = METRICS.map((m, i) => {
    const score = metrics?.[m.key] ?? 0;
    const [x, y] = place(i, metrics ? 46 + score * 1.74 : LOOSE[i]);
    return { ...m, score, x, y };
  });
  const summary = metrics ? `Your thinking map. ${stars.map((s) => `${s.label} ${s.score}`).join(", ")}` : "A star map with nothing joined up yet";

  return (
    <svg ref={ref} viewBox="0 0 600 600" role="img" aria-label={summary} className={cn("ob-sky", className)}>
      <circle cx="300" cy="300" r="300" fill="#0D0D0D" />
      <g className="ob-dust" fill="#fff">
        {DUST.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} className="ob-twinkle" style={{ "--i": i } as CSSProperties} />)}
      </g>
      <path className="ob-comet" d="M0 0-90 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {metrics && (
        <>
          <g fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="1.5">
            {[50, 100].map((s) => <circle key={s} cx="300" cy="300" r={46 + s * 1.74} strokeDasharray={s === 50 ? "2 9" : undefined} strokeLinecap="round" />)}
          </g>
          <polygon className="ob-shape" points={stars.map((s) => `${s.x},${s.y}`).join(" ")} pathLength={1} />
        </>
      )}
      {stars.map((s, i) => {
        const [tx, ty] = place(i, 254);
        return (
          <g key={s.key} onPointerEnter={() => onActive(i)} onPointerLeave={() => onActive(null)} data-on={active === i || undefined} className="ob-star-group">
            {metrics && <line x1="300" y1="300" x2={s.x} y2={s.y} stroke={s.hue} strokeWidth="4" strokeLinecap="round" className="ob-ray" />}
            <g transform={`translate(${s.x} ${s.y})`}>
              <circle r="30" fill="transparent" />
              <path d={STAR} fill={s.hue} className="ob-star" style={{ "--i": i } as CSSProperties} />
            </g>
            {metrics && <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className="ob-label">{"short" in s ? s.short : s.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}
