import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-bold text-xl tracking-tight", className)}>
      <svg viewBox="0 0 32 32" fill="none" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <path d="M22.4 10.2a8.6 8.6 0 1 0 0 11.6" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="3" className="fill-secondary" />
      </svg>
      Coherent
    </span>
  );
}
