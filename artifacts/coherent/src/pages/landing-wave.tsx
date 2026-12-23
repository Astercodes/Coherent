import { useId, useMemo } from "react";
import { cn } from "@/lib/utils";

const WIDTH = 1200;
const HEIGHT = 240;
const LINES = 13;
const STEPS = 150;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** The same seed always draws the same picture. */
function random(seed: number) {
  let state = (seed + 1) * 7919;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Lines that begin out of step with each other and end moving as one. */
function wavePaths(seed: number): string[] {
  const next = random(seed);
  return Array.from({ length: LINES }, (_, line) => {
    const frequency = 5 + next() * 16;
    const second = 14 + next() * 22;
    const phase = next() * Math.PI * 2;
    const amplitude = 34 + next() * 50;
    const offset = (line - (LINES - 1) / 2) * 8;

    const points = Array.from({ length: STEPS + 1 }, (_, step) => {
      const x = step / STEPS;
      const order = smooth(Math.min(1, Math.max(0, (x - 0.22) / 0.46)));
      const noise = Math.sin(x * frequency + phase) * amplitude + Math.sin(x * second + phase * 3) * amplitude * 0.35;
      const signal = Math.sin(x * 19 - 1.2) * 38 + offset;
      const y = HEIGHT / 2 + noise * (1 - order) + signal * order;
      return `${(x * WIDTH).toFixed(1)} ${y.toFixed(1)}`;
    });
    return `M${points.join("L")}`;
  });
}

export function CoherenceWave({ seed, className }: { seed: number; className?: string }) {
  const id = useId();
  const paths = useMemo(() => wavePaths(seed), [seed]);
  return (
    <svg
      key={seed}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      fill="none"
      stroke={`url(#${id})`}
      strokeWidth="2"
      aria-hidden="true"
      className={cn("wave", className)}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2={WIDTH}>
          <stop offset="0" stopColor="#5c5c5c" />
          <stop offset="0.3" stopColor="#a5452f" />
          <stop offset="0.55" stopColor="#FF4D2E" />
          <stop offset="1" stopColor="#FFC72C" />
        </linearGradient>
      </defs>
      {paths.map((d, i) => (
        <path key={i} d={d} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
