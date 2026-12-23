import { cn } from "@/lib/utils";

/** The brand's circular motif, drawn in the current text colour. */
export function Rings({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true" className={cn("pointer-events-none", className)}>
      {[40, 80, 120, 160, 198].map((r) => (
        <circle key={r} cx="200" cy="200" r={r} strokeWidth="1.5" />
      ))}
    </svg>
  );
}
