import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ScoreTimelinePoint } from "@workspace/api-client-react";
import { Person } from "@/components/practice/person";
import { ownFace } from "./pass";

// Dates arrive as YYYY-MM-DD, which Date would otherwise read as midnight UTC.
const dayName = (day: string) => new Date(`${day}T00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const HEIGHT = 340;
const FLOOR = 300;
const PEAK = 92;
const SIDE = 60;
const yOf = (score: number) => FLOOR - (score / 100) * (FLOOR - PEAK);

/** Your overall score as a hill, with you on it. Move along it to go back to any day. */
export function Climb({ timeline }: { timeline: ScoreTimelinePoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const last = timeline.length - 1;
  const [chosen, setChosen] = useState<number | null>(null);
  const at = Math.min(chosen ?? last, last);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const xOf = (i: number) => SIDE + (i / last) * (width - SIDE * 2);
  const points = timeline.map((p, i) => ({ x: xOf(i), y: yOf(p.communicationScore) }));
  // The hill runs on level to both edges.
  const line = `M0 ${points[0].y}L${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}L${width} ${points[last].y}`;
  const here = points[at];
  const day = timeline[at];
  const said = `${dayName(day.date)}: ${day.communicationScore}`;

  return (
    <div ref={ref} className="pf-climb" style={{ height: HEIGHT, "--w": width } as CSSProperties}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden="true" className="absolute inset-0 overflow-visible">
          <g className="pf-hill"><path d={`${line}V${HEIGHT}H0Z`} fill="#FFC72C" /></g>
          {[50, 100].map((mark) => (
            <g key={mark}><line x2={width} y1={yOf(mark)} y2={yOf(mark)} className="pf-grid" /><text x="16" y={yOf(mark) - 7} className="pf-axis">{mark}</text></g>
          ))}
          <line x1={here.x} x2={here.x} y1={here.y} y2={HEIGHT - 36} className="pf-now" />
          {points.map((p, i) => <circle key={timeline[i].date} cx={p.x} cy={p.y} r={i === at ? 7 : 4} className="pf-day" />)}
          <text x={SIDE} y={HEIGHT - 14} className="pf-date" textAnchor="middle">{dayName(timeline[0].date)}</text>
          <text x={width - SIDE} y={HEIGHT - 14} className="pf-date" textAnchor="middle">{dayName(timeline[last].date)}</text>
        </svg>
      )}
      {width > 0 && (
        <div className="pf-walker" style={{ transform: `translate(${here.x}px, ${here.y}px)` }} aria-hidden="true">
          <div className="pf-tip" style={{ "--lean": `${-50 + (here.x < 90 ? 28 : here.x > width - 90 ? -28 : 0)}%` } as CSSProperties}>
            <b>{day.communicationScore}</b> {dayName(day.date)}
          </div>
          <Person bust color="#FF4D2E" index={1} emotion={ownFace(day.communicationScore)} className="pf-hiker" />
        </div>
      )}
      <input
        type="range" min={0} max={last} value={at} aria-label="Overall score by day" aria-valuetext={said} className="pf-scrub"
        onChange={(e) => setChosen(Number(e.target.value))}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - box.left - SIDE) / (box.width - SIDE * 2)) * last);
          setChosen(Math.max(0, Math.min(last, i)));
        }}
        onPointerLeave={() => setChosen(null)}
      />
    </div>
  );
}
