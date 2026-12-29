import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type TextareaHTMLAttributes } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { firstWord, sureWord, type Stop } from "./look";

/** What you write goes straight on the dark, and grows as you write. */
export function Write({ label, onSend, className, ...props }: { label: string; onSend?: () => void } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = ref.current!;
    const fit = () => { field.style.height = "0"; field.style.height = `${field.scrollHeight}px`; };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [props.value]);
  return (
    <textarea ref={ref} aria-label={label} rows={1} className={cn("pr-write", className)} {...props}
      onKeyDown={(e) => {
        // On a keyboard, Enter sends and Shift and Enter starts a new line. Touch keyboards have no Shift and Enter.
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && onSend && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); onSend(); }
      }} />
  );
}

export function Go({ busy, disabled, onClick, children, quiet = false, type = "button" }: { busy?: string | false; disabled?: boolean; onClick?: () => void; children: ReactNode; quiet?: boolean; type?: "button" | "submit" }) {
  return (
    <button type={type} className={quiet ? "pr-quiet" : "pr-go"} onClick={onClick} disabled={disabled || !!busy} data-busy={!!busy || undefined}>
      {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {busy}</> : <>{children}{!quiet && <ArrowRight className="h-5 w-5" aria-hidden="true" />}</>}
    </button>
  );
}

/** How sure you are of your first answer. `start` marks where you were before, and without it this is the first time you say. */
export function Certainty({ value, onChange, label, start }: { value: number; onChange: (value: number) => void; label: string; start?: number }) {
  const first = start === undefined;
  const word = (first ? firstWord : sureWord)(value);
  return (
    <div className="pr-sure" style={{ "--at": value, "--was": start ?? value } as CSSProperties}>
      <p className="pr-sure-label">{label}</p>
      <output className="pr-sure-word">{word}<span>{value}</span></output>
      <div className="relative mt-5">
        {!first && <span className="pr-was" aria-hidden="true" />}
        <input type="range" min={0} max={100} value={value} aria-label={label} aria-valuetext={`${word}, ${value} out of 100`} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
      <p className="pr-sure-ends" aria-hidden="true"><span>{first ? "Only guessing" : "Changed my mind"}</span><span>Certain</span></p>
    </div>
  );
}

/** Your certainty from the first answer to the last, in the colour of whatever moved it. */
export function Curve({ stops, small = false, className }: { stops: Stop[]; small?: boolean; className?: string }) {
  const id = useId();
  const lit = stops.filter((s) => s.sure !== undefined);
  const edge = small ? 1 : 7;
  const x = (i: number) => edge + (i / Math.max(1, stops.length - 1)) * (100 - edge * 2);
  const y = (s: Stop) => 16 + (1 - s.sure! / 100) * 64;
  const path = lit.map((s, i) => (i ? `C${(x(i - 1) + x(i)) / 2} ${y(lit[i - 1])} ${(x(i - 1) + x(i)) / 2} ${y(s)} ${x(i)} ${y(s)}` : `M${x(0)} ${y(s)}`)).join("");
  const last = lit.length - 1;
  return (
    <div className={cn("pr-curve", small && "pr-curve-small", className)} role="img" aria-label={`How sure you were. ${lit.map((s) => `${s.name}: ${s.sure}`).join(", ")}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1={x(0)} x2={x(Math.max(1, last))} y1="0" y2="0">
            {lit.map((s, i) => <stop key={s.key} offset={last ? i / last : 0} stopColor={s.hue} />)}
          </linearGradient>
        </defs>
        {last > 0 && (
          <>
            {!small && <path d={`${path}L${x(last)} 100L${x(0)} 100Z`} fill={`url(#${id}l)`} className="pr-under" />}
            {!small && <path d={path} stroke={`url(#${id}l)`} className="pr-glow" vectorEffect="non-scaling-stroke" />}
            <path d={path} stroke={`url(#${id}l)`} className="pr-line" vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      {!small && lit.map((s, i) => (
        <span key={s.key} className="pr-point" style={{ left: `${x(i)}%`, top: `${y(s)}%`, "--hue": s.hue, "--i": i } as CSSProperties} aria-hidden="true">
          <b>{s.sure}</b><i>{s.name}</i>
        </span>
      ))}
    </div>
  );
}

/** A panel over the dark. */
export function Panel({ title, hue = "#FFFFFF", onClose, children }: { title: string; hue?: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="pr-veil" />
        <Dialog.Content className="pr-panel" aria-describedby={undefined} style={{ "--hue": hue } as CSSProperties}>
          <div className="flex items-start justify-between gap-6">
            <Dialog.Title className="pr-panel-title">{title}</Dialog.Title>
            <Dialog.Close className="pr-x" aria-label="Close"><X className="h-5 w-5" /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** One moment at a time. Goes to its top and tells screen readers about it. */
export function Moment({ children, className, focus = true }: { children: ReactNode; className?: string; focus?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus) return;
    // A keyboard can start typing at once. On a phone, that would cover the question.
    const field = window.matchMedia("(pointer: fine)").matches ? ref.current?.querySelector<HTMLElement>("textarea") : null;
    (field ?? ref.current)?.focus({ preventScroll: true });
    ref.current?.closest("main")?.scrollTo({ top: 0 });
  }, []);
  return <div ref={ref} tabIndex={-1} className={cn("pr-moment", className)}>{children}</div>;
}
