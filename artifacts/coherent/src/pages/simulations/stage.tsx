import { useRef, type CSSProperties, type ReactNode } from "react";
import { Person, type EmotionState } from "@/components/practice/person";
import { useWatchPointer } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import "./simulations.css";

/** The harder they are, the closer they lean in. */
const LEAN: Record<string, number> = { beginner: 0.9, intermediate: 1, advanced: 1.18 };

/** The person you're about to talk to, or are talking to. `gaze` overrides where they look. */
export function Stage({ hue, color, index, emotion, difficulty, speaking = false, gaze, className, children }: {
  hue: string; color: string; index: number; emotion: EmotionState; difficulty: string;
  speaking?: boolean; gaze?: [number, number]; className?: string; children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useWatchPointer(ref);
  return (
    <div ref={ref} className={cn("sm-stage", className)} style={{ "--hue": hue } as CSSProperties}>
      <div className="sm-who" style={{ "--lean": LEAN[difficulty] ?? 1, ...(gaze && { "--px": gaze[0], "--py": gaze[1] }) } as CSSProperties}>
        {speaking && <><i className="sm-sound" /><i className="sm-sound" /><i className="sm-sound" /></>}
        {/* A new person comes up from below. */}
        <Person key={`${color}${index}`} bust color={color} index={index} emotion={emotion} speaking={speaking} className="sm-enter" />
      </div>
      {children}
    </div>
  );
}
