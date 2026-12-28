import { useEffect, useState, type ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Source } from "./types";

/** Where something was reported. Each link opens the article. */
export function Sources({ sources, className }: { sources: Source[]; className?: string }) {
  if (!sources.length) return null;
  return (
    <span className={cn("flex flex-wrap gap-x-4 text-sm font-semibold text-muted-foreground", className)}>
      {sources.map(({ url, title, site }) => (
        <a key={url} href={url} target="_blank" rel="noopener noreferrer" title={title} className="relative z-10 inline-flex min-h-9 items-center underline decoration-1 underline-offset-4 transition-colors hover:text-[#59F0A7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{site}</a>
      ))}
    </span>
  );
}

const STEPS = ["Searching the world's newsrooms…", "Reading the reports…", "Checking them against each other…", "Writing it up…"];

/** For when too many people ask at once, and it tries again by itself. */
export const QUEUED = "It's busy right now. You're in the queue, which takes a minute at most…";

/** Holds the place of what is being written. */
export function Reading({ label, queued, lines = 4, className }: { label?: string; queued?: boolean; lines?: number; className?: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={cn("rounded-3xl bg-card p-5 md:p-8", className)} role="status">
      <p className="text-lg font-bold">{queued ? QUEUED : label ?? STEPS[step]}</p>
      <div className="mt-5 space-y-3" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => <span key={i} className="nw-line block h-4 rounded-full" style={{ width: `${[96, 88, 93, 62, 90, 74][i % 6]}%`, animationDelay: `${i * 0.12}s` }} />)}
      </div>
    </div>
  );
}

export function Failed({ error, onRetry, children }: { error?: unknown; onRetry: () => void; children?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-card p-5 md:p-8" role="alert">
      <p className="text-lg font-bold">{children ?? errorMessage(error)}</p>
      <button type="button" onClick={onRetry} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-bold text-[#0D0D0D] transition-colors hover:bg-[#59F0A7]"><RotateCw className="h-4 w-4" aria-hidden="true" /> Try again</button>
    </div>
  );
}
