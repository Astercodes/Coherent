import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Splits "Empathy Bridge → Reframe" into its patterns. */
export const chainLinks = (sequence: string) => sequence.split(/\s*(?:→|->|⟶|➔)\s*/).filter(Boolean);

/** Patterns in the order they are used, each pointing at the next. */
export function Chain({ sequence, className }: { sequence: string; className?: string }) {
  const links = chainLinks(sequence);
  if (links.length < 2) return <p className={cn("text-lg font-bold", className)}>{sequence}</p>;
  return (
    <ol className={cn("flex flex-wrap gap-y-1.5", className)}>
      {links.map((link, i) => (
        <li key={i} className="ar-link ar-rise" style={{ "--i": i + 4 } as CSSProperties}>{link}</li>
      ))}
    </ol>
  );
}
