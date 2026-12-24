import { useState, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Check, Loader2 } from "lucide-react";
import { useCountUp } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import "./workbench.css";

/** Seconds as minutes and seconds, like 3:07. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Runs one request at a time. A failed one has already shown its message, so it only stops the spinner. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await work(); } catch { /* shown in a toast */ } finally { setBusy(false); }
  };
  return [busy, run] as const;
}

export function Field({ label, className, ...props }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea aria-label={label} className={cn("wb-field", className)} {...props} />;
}

export function Do({ busy, busyLabel, disabled, onClick, children }: { busy?: boolean; busyLabel?: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="wb-do" onClick={onClick} disabled={busy || disabled} data-busy={busy || undefined}>
      {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}

export function Less({ onClick, disabled, children, className }: { onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return <button type="button" className={cn("wb-less", className)} onClick={onClick} disabled={disabled}>{children}</button>;
}

export function Saved({ children = "Saved" }: { children?: ReactNode }) {
  return (
    <p role="status" className="ar-rise flex min-h-13 items-center justify-center gap-2 text-lg font-bold">
      <Check className="h-6 w-6 rounded-full bg-[#0D0D0D] p-1 text-white" strokeWidth={4} aria-hidden="true" /> {children}
    </p>
  );
}

/** A score out of 100, with what it is based on underneath. */
export function Score({ value, children }: { value: number | undefined; children: ReactNode }) {
  const score = Math.max(0, Math.min(100, value ?? 0));
  const shown = useCountUp(score);
  return (
    <div className="ar-open overflow-hidden rounded-3xl bg-white">
      <div className="relative bg-[#0D0D0D] px-5 pb-4 pt-5 text-white">
        <p className="text-7xl font-bold leading-[0.85] tracking-[-0.05em] tabular-nums">{shown}<span className="ml-1.5 text-xl tracking-tight">out of 100</span></p>
        <span className="mt-4 block h-2.5 overflow-hidden rounded-full bg-white/20" aria-hidden="true"><span className="ar-fill block h-full rounded-full bg-[var(--hue)]" style={{ width: `${score}%` }} /></span>
      </div>
      <div className="space-y-3 p-5 font-medium leading-snug">{children}</div>
    </div>
  );
}

export function Point({ title, children }: { title: string; children: ReactNode }) {
  return <div><h3 className="font-bold">{title}</h3><div className="mt-0.5">{children}</div></div>;
}
