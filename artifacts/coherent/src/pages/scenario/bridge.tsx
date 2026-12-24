import type { CSSProperties } from "react";
import { Person, type EmotionState } from "@/components/practice/person";
import { cn } from "@/lib/utils";

/* An arch of five stones between two cliffs, as seen from the side. */
export const STONES = 5;
const CX = 500;
const LEFT = 330;
const RIGHT = 670;
const DECK = 200;
const RISE = 42;
const THICK = 52;
const HALF = (RIGHT - LEFT) / 2;
const R = (HALF ** 2 + RISE ** 2) / (2 * RISE);
const CY = DECK - RISE + R;
const SPREAD = Math.asin(HALF / R);
const HOME = 262;
const AWAY = 738;
const ROCK = "#12376F";

const at = (radius: number, angle: number) => `${(CX + radius * Math.sin(angle)).toFixed(1)} ${(CY - radius * Math.cos(angle)).toFixed(1)}`;
const edge = (i: number) => -SPREAD + (i / STONES) * 2 * SPREAD;

function stone(i: number) {
  const [a, b] = [edge(i), edge(i + 1)];
  return `M${at(R, a)} A${R} ${R} 0 0 1 ${at(R, b)} L${at(R - THICK, b)} A${R - THICK} ${R - THICK} 0 0 0 ${at(R - THICK, a)} Z`;
}

const WALK = `M${HOME} ${DECK} L${LEFT} ${DECK} A${R} ${R} 0 0 1 ${RIGHT} ${DECK} L${AWAY} ${DECK}`;
const APPROACH = LEFT - HOME;
const ARC = 2 * SPREAD * R;
/** How far along the walk each step is. 0 is where you start. */
const distance = (step: number) => (step === 0 ? 0 : (APPROACH + ((step - 0.5) / STONES) * ARC) / (2 * APPROACH + ARC));

const COLORS = ["#FFC72C", "#FF4D2E", "#FFFFFF", "#FF4D2E", "#FFC72C"];
export const stoneColor = (i: number) => COLORS[i % COLORS.length];

/** The gap between you and them. Each step of the plan is a stone, and you walk across on it. */
export function Bridge({ laid, step = 0, theirs, yours = "neutral", talking = false, building = false, numbered = false, onPick, className }: {
  laid: number; step?: number; theirs: EmotionState; yours?: EmotionState; talking?: boolean; building?: boolean; numbered?: boolean; onPick?: (step: number) => void; className?: string;
}) {
  return (
    <svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" className={cn("sc-scene block w-full", building && "sc-building", className)} aria-hidden="true">
      <path d={`M0 ${DECK} H${LEFT} L${at(R - THICK, -SPREAD)} V300 H0 Z`} fill={ROCK} />
      <path d={`M1000 ${DECK} H${RIGHT} L${at(R - THICK, SPREAD)} V300 H1000 Z`} fill={ROCK} />
      {COLORS.map((color, i) => {
        const angle = (edge(i) + edge(i + 1)) / 2;
        const [x, y] = at(R - THICK / 2, angle).split(" ").map(Number);
        const down = building || i < laid;
        return (
          <g key={i} style={{ "--i": i } as CSSProperties} onClick={onPick && (() => onPick(i + 1))} onPointerEnter={onPick && ((e) => { if (e.pointerType === "mouse") onPick(i + 1); })} className={onPick && "cursor-pointer"}>
            <path d={stone(i)} fill="none" stroke="#0D0D0D" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 6" />
            {down && (
              <g className="sc-stone">
                <path d={stone(i)} fill={color} stroke="#5AA2FF" strokeWidth="4" strokeLinejoin="round" />
                {numbered && <text x={x} y={y + 9} textAnchor="middle" fontSize="26" fontWeight="800" fill="#0D0D0D" transform={`rotate(${((angle * 180) / Math.PI).toFixed(1)} ${x} ${y})`}>{i + 1}</text>}
              </g>
            )}
          </g>
        );
      })}
      <svg x={AWAY - 50} y={DECK - 127} width="100" height="128" viewBox="0 0 100 128" overflow="hidden" style={{ "--gx": -0.9, "--gy": 0 } as CSSProperties}>
        <Person bust color="#FFC72C" index={3} emotion={theirs} />
      </svg>
      <g className="sc-walker" style={{ offsetPath: `path("${WALK}")`, offsetDistance: `${(distance(step) * 100).toFixed(2)}%`, "--gx": 0.9, "--gy": 0 } as CSSProperties}>
        <g key={step} className={step ? "sc-hop" : undefined}>
          <svg x="-50" y="-127" width="100" height="128" viewBox="0 0 100 128" overflow="hidden">
            <Person bust color="#FF4D2E" index={1} emotion={yours} speaking={talking} />
          </svg>
        </g>
      </g>
    </svg>
  );
}
