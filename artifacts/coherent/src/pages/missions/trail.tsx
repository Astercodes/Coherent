import type { CSSProperties } from "react";
import type { Mission } from "@workspace/api-client-react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";

const WIDTH = 640;
const TOP = 104;
const ROW = 104;
const LEFT = 78;
const RIGHT = WIDTH - 78;
const TURN = ROW / 2;
const SPAN = RIGHT - LEFT;
const BEND = Math.PI * TURN;

/** The road: straight rows joined by half-circle bends, each row running the other way. */
function road(rows: number) {
  let d = `M${LEFT} ${TOP}`;
  for (let row = 0; row < rows; row++) {
    const y = TOP + row * ROW;
    const eastward = row % 2 === 0;
    d += ` L${eastward ? RIGHT : LEFT} ${y}`;
    if (row < rows - 1) d += ` A${TURN} ${TURN} 0 0 ${eastward ? 1 : 0} ${eastward ? RIGHT : LEFT} ${y + ROW}`;
  }
  return { d, length: rows * SPAN + (rows - 1) * BEND };
}

/** The point a given distance along the road. */
function pointAt(distance: number) {
  const lap = SPAN + BEND;
  const row = Math.floor(distance / lap);
  const along = distance - row * lap;
  const eastward = row % 2 === 0;
  const y = TOP + row * ROW;
  if (along <= SPAN) return { x: eastward ? LEFT + along : RIGHT - along, y };
  const angle = ((along - SPAN) / BEND) * Math.PI;
  const out = Math.sin(angle) * TURN;
  return { x: eastward ? RIGHT + out : LEFT - out, y: y + TURN - Math.cos(angle) * TURN };
}

/** Every mission is a stop on one road, and someone walks to whichever is in view. */
export function Trail({ missions, at, category, onHover, onLeave, onPick }: {
  missions: Mission[]; at: number; category: string; onHover: (index: number) => void; onLeave: () => void; onPick: (mission: Mission) => void;
}) {
  const rows = Math.max(1, Math.ceil(missions.length / 5.4));
  const { d, length } = road(rows);
  const height = TOP + (rows - 1) * ROW + 56;
  const stop = (i: number) => (missions.length > 1 ? (i / (missions.length - 1)) * length : 0);
  const here = missions[at];

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="ms-trail block w-full overflow-visible" aria-hidden="true" onPointerLeave={(e) => { if (e.pointerType === "mouse") onLeave(); }}>
      <path d={d} fill="none" stroke="#0D0D0D" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="ms-road" />
      {missions.map((mission, i) => {
        const { x, y } = pointAt(stop(i));
        const off = category !== "all" && mission.category !== category;
        return (
          <g
            key={mission.id}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            onPointerEnter={() => onHover(i)}
            // A tap first walks there. With a mouse, hovering already has.
            onClick={() => (i === at ? onPick(mission) : onHover(i))}
            className="cursor-pointer"
          >
            <circle r="27" fill="transparent" />
            <g className={cn("ms-stop", off && "ms-stop-off")} style={{ "--i": i } as CSSProperties}>
              <circle r="15" fill={mission.completedAt ? "#FFFFFF" : missionDot(mission, category)} />
              {mission.completedAt && <path d="M-6 0l4.5 4.5L6.5-4.5" fill="none" stroke="#0D0D0D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          </g>
        );
      })}
      {here && (
        <g className="ms-walker" style={{ offsetPath: `path("${d}")`, offsetDistance: `${(stop(at) / length) * 100}%` } as CSSProperties}>
          <g key={here.id} className="ms-hop">
            <svg x="-34" y="-86" width="68" height="87" viewBox="0 0 100 128" overflow="visible">
              <Person bust color="#FF4D2E" index={1} emotion={here.completedAt ? "impressed" : "engaged"} className="" />
            </svg>
          </g>
        </g>
      )}
    </svg>
  );
}

const missionDot = (mission: Mission, category: string) => (category === mission.category ? "#FF4D2E" : "#FFC72C");
