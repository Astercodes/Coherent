import { useEffect, useState, type CSSProperties } from "react";
import type { Goal, Horizon } from "./data";
import { horizonLook } from "./look";

const PITCH = 10;
const rad = (deg: number) => (deg * Math.PI) / 180;
const radius = (teeth: number) => (teeth * PITCH) / 2;

/** The outline of a gear with this many teeth, centred on 0,0 with a tooth pointing right. */
export function cog(teeth: number, tooth = 8) {
  const r = radius(teeth);
  const step = 360 / teeth;
  const at = (deg: number, length: number) => `${(Math.cos(rad(deg)) * length).toFixed(2)} ${(Math.sin(rad(deg)) * length).toFixed(2)}`;
  const points = Array.from({ length: teeth }, (_, k) => {
    const a = k * step;
    return [at(a - step * 0.24, r - tooth), at(a - step * 0.1, r + tooth * 0.7), at(a + step * 0.1, r + tooth * 0.7), at(a + step * 0.24, r - tooth)];
  });
  return `M${points.flat().join("L")}Z`;
}

type Gear = { id: Horizon; teeth: number; x: number; y: number; phase: number; ratio: number };

/** Each gear sits on the last one at `from` degrees, turned so that its teeth fall between the other's. */
const TRAIN: Gear[] = (() => {
  const plan: [Horizon, number, number][] = [["yearly", 20, 0], ["quarterly", 16, 187], ["monthly", 13, 280], ["weekly", 11, -6], ["daily", 10, -8]];
  const gears: Gear[] = [];
  for (const [id, teeth, from] of plan) {
    const last = gears.at(-1);
    if (!last) { gears.push({ id, teeth, x: 292, y: 262, phase: 0, ratio: 1 }); continue; }
    const step = 360 / last.teeth;
    const gap = radius(last.teeth) + radius(teeth);
    // How far the nearest tooth of the last gear is from the point where the two touch.
    const off = ((((from - last.phase) % step) + step) % step);
    const nearest = -rad(off) * radius(last.teeth);
    const half = (Math.PI * PITCH) / 2;
    gears.push({
      id, teeth,
      x: last.x + Math.cos(rad(from)) * gap,
      y: last.y + Math.sin(rad(from)) * gap,
      phase: from + 180 - ((nearest + half) / radius(teeth)) * (180 / Math.PI),
      ratio: -Math.sign(last.ratio) * (20 / teeth),
    });
  }
  return gears;
})();

/**
 * The engine. Every timeframe is a gear, and they mesh: finish something small today, and the year turns too.
 * `turn` is how far the biggest one has gone, in degrees.
 */
export function Engine({ goals, value, onChange, turn }: { goals: Goal[]; value: Horizon; onChange: (h: Horizon) => void; turn: number }) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const angle = started ? turn : turn - 90;

  return (
    <svg viewBox="46 -6 356 376" className="ge-engine" role="group" aria-label="Timeframes">
      {TRAIN.map((gear, i) => {
        const mine = goals.filter((g) => g.horizon === gear.id);
        const done = mine.filter((g) => g.isCompleted).length;
        const on = gear.id === value;
        const { short, label } = horizonLook(gear.id);
        const r = radius(gear.teeth);
        const ring = r - 16;
        return (
          <g
            key={gear.id}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${label}: ${done} of ${mine.length} done`}
            className="ge-gear"
            transform={`translate(${gear.x.toFixed(2)} ${gear.y.toFixed(2)})`}
            onClick={() => onChange(gear.id)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onChange(gear.id); } }}
          >
            <g className="ge-in" style={{ "--i": i } as CSSProperties}>
              <path d={cog(gear.teeth)} className="ge-cog" style={{ transform: `rotate(${(gear.phase + angle * gear.ratio).toFixed(2)}deg)` }} />
              <circle r={ring} className="ge-track" />
              <circle r={ring} className="ge-done" pathLength="100" strokeDasharray={`${mine.length ? (done / mine.length) * 100 : 0} 100`} transform="rotate(-90)" opacity={done ? 1 : 0} />
              <text y={r * 0.04} className="ge-count" style={{ fontSize: r * 0.5 }}>{done}/{mine.length}</text>
              <text y={r * 0.04 + 15} className="ge-name" style={{ fontSize: gear.teeth > 13 ? 15 : 12.5 }}>{short}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** A gear to press. It turns and fills when the goal is done. */
export function CogCheck({ done, onClick, label }: { done: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className="ge-check" aria-pressed={done} aria-label={label} onClick={onClick}>
      <svg viewBox="-62 -62 124 124" className="h-12 w-12" aria-hidden="true">
        <path d={cog(10, 8)} />
        <path d="M-19 1L-5 15L20 -13" className="ge-tick" pathLength="1" />
      </svg>
    </button>
  );
}

