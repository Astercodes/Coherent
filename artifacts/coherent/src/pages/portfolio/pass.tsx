import { useRef } from "react";
import type { Portfolio } from "@workspace/api-client-react";
import { formatScore } from "@/components/layout/states";
import { Person, type EmotionState } from "@/components/practice/person";
import { useCountUp, useWatchPointer } from "@/components/practice/ui";

/** Matches the face to the score, the way someone who earned it would look. */
export const ownFace = (score: number): EmotionState => (!score ? "neutral" : score >= 80 ? "impressed" : score >= 60 ? "nodding" : "engaged");

/** Your pass, on a lanyard. It swings in, then leans away from the pointer. */
export function Pass({ portfolio }: { portfolio: Portfolio }) {
  const ref = useRef<HTMLDivElement>(null);
  useWatchPointer(ref);
  const score = useCountUp(portfolio.communicationScore);
  return (
    <div ref={ref} className="pf-hang">
      <div className="pf-swing">
        <svg viewBox="0 0 200 260" className="pf-lanyard" aria-hidden="true">
          <g className="pf-long"><path d="M20 0L94 226" /><path d="M180 0L106 226" className="pf-over" /></g>
          {/* On a narrow screen it hangs from a peg, below the words. */}
          <g className="pf-short"><path d="M76 108L94 226" /><path d="M76 109A24 24 0 0 1 124 109L106 226" className="pf-over" /><circle cx="100" cy="106" r="15" /></g>
          <rect x="84" y="216" width="32" height="26" rx="7" /><rect x="92" y="236" width="16" height="24" rx="8" className="pf-clip" />
        </svg>
        <div className="pf-pass">
          <span className="pf-slot" />
          <div className="pf-photo"><Person bust color="#FF4D2E" index={1} emotion={ownFace(portfolio.communicationScore)} className="pf-me" /></div>
          <div className="flex items-end justify-between gap-3 px-1 pb-1 pt-4">
            <p className="text-lg font-bold leading-[1.05]">Overall<br />score</p>
            <p className="text-7xl font-bold leading-[0.76] tracking-[-0.06em] tabular-nums">{formatScore(score)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
