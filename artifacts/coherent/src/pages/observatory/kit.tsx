import { useState, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Check, Loader2, X } from "lucide-react";
import { useCountUp } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/api";
import { labLook, type LabId } from "./look";

export type LabProps = { sessionId: number; context?: string; onClearContext: () => void };

export async function postLab<T>(sessionId: number, lab: string, body: object): Promise<T> {
  const r = await apiFetch(`/api/observatory/sessions/${sessionId}/labs/${lab}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.json() as Promise<T>;
}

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

/** A lab's name, what it is for, and the passage it is working on. */
export function Lab({ id, context, onClear, children }: { id: LabId; context?: string; onClear?: () => void; children: ReactNode }) {
  const { name, intro } = labLook(id);
  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-3xl font-bold leading-none tracking-tight">{name}</h2>
        <p className="mt-2.5 font-semibold leading-snug text-pretty">{intro}</p>
      </header>
      {context && onClear && <Passage text={context} onClear={onClear} />}
      {children}
    </div>
  );
}

export function Passage({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="ar-rise flex items-start gap-2 rounded-2xl bg-black/10 py-2 pl-4 pr-1">
      <p className="min-w-0 flex-1 py-1.5 text-[15px] leading-snug"><b>Working on</b> <span className="line-clamp-3 font-medium">“{text}”</span></p>
      <button type="button" onClick={onClear} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10" aria-label="Use the whole text instead"><X className="h-5 w-5" /></button>
    </div>
  );
}

export function Field({ label, className, ...props }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea aria-label={label} className={cn("ob-field", className)} {...props} />;
}

export function Do({ busy, busyLabel, disabled, onClick, children }: { busy?: boolean; busyLabel?: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="ob-do" onClick={onClick} disabled={busy || disabled} data-busy={busy || undefined}>
      {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}

export function Less({ onClick, disabled, children, className }: { onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return <button type="button" className={cn("ob-less", className)} onClick={onClick} disabled={disabled}>{children}</button>;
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
