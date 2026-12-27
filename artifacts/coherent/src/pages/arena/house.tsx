import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Seat = { key: string; fill: string; className?: string; onHover?: () => void; onPick?: () => void };

const WIDTH = 600;
const HEIGHT = 306;
const INNER = 136;
const OUTER = 284;

/**
 * A half-circle of seats around the person speaking. Seats are listed block by block
 * from the left, front row first.
 */
export function House({ seats, rows, className, children }: { seats: Seat[]; rows: number; className?: string; children?: ReactNode }) {
  const columns = Math.ceil(seats.length / rows);
  return (
    <div className={cn("ar-house relative", className)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full overflow-visible" aria-hidden="true">
        {seats.map(({ key, fill, className: seatClass, onHover, onPick }, i) => {
          const column = Math.floor(i / rows);
          const row = i % rows;
          const radius = INNER + ((OUTER - INNER) * row) / (rows - 1);
          const angle = Math.PI * (1 - (column + 0.5) / columns);
          const x = WIDTH / 2 + Math.cos(angle) * radius;
          const y = HEIGHT - 8 - Math.sin(angle) * radius;
          return (
            <g key={key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} onPointerEnter={onHover} onClick={onPick} className={onPick && "cursor-pointer"}>
              {onPick && <circle r={Math.max(9, ((Math.PI * radius) / columns) * 0.6)} fill="transparent" />}
              <circle
                r={((Math.PI * radius) / columns) * 0.36}
                fill={fill}
                className={cn("ar-dot", seatClass)}
                style={{ "--row": row, "--col": column, "--off": Math.abs(column - (columns - 1) / 2) } as CSSProperties}
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-x-[29%] bottom-0 flex h-[38%] flex-col items-center justify-end text-center">{children}</div>
    </div>
  );
}
