import type { CSSProperties } from "react";
import { Person } from "@/components/practice/person";
import { FAMILY_HUES, firstFace } from "./look";

const RAYS = Object.values(FAMILY_HUES);

/** Your answer goes in as white light, and comes out as every way of looking at it. */
export function PrismScene({ asked, answered, sure, sending, className }: { asked: boolean; answered: boolean; sure: number; sending: boolean; className?: string }) {
  return (
    <div className={className}>
      <svg viewBox="0 0 460 300" preserveAspectRatio="xMidYMax slice" className="pr-scene" data-sending={sending || undefined} aria-hidden="true">
        <path d="M118 208 228 170" className="pr-in" data-on={asked || undefined} />
        {RAYS.map((hue, i) => {
          const y = -150 + i * 62;
          return <path key={hue} d={`M262 ${158 + i * 3.2}L640 ${y}V${y + 62.5}L262 ${161.4 + i * 3.2}Z`} fill={hue} className="pr-out" data-on={answered || undefined} style={{ "--i": i } as CSSProperties} />;
        })}
        <path d="M246 74 322 232H170Z" fill="#4ADE80" stroke="#4ADE80" strokeWidth="18" strokeLinejoin="round" />
        <path d="M219 173 279 159V189Z" fill="#fff" className="pr-inside" data-on={answered || undefined} />
        <svg x="14" y="146" width="121" height="155" viewBox="0 0 100 128" overflow="hidden" style={{ "--gx": 0.9, "--gy": 0 } as CSSProperties}>
          <Person bust color="#FFC72C" index={1} emotion={sending ? "impressed" : answered ? firstFace(sure) : asked ? "engaged" : "neutral"} />
        </svg>
      </svg>
    </div>
  );
}
