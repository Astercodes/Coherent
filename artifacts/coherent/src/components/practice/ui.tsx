import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { Person, type EmotionState } from "./person";

/** 80 and up is strong, 60 and up is fair. */
export const scoreColor = (score: number) => (score >= 80 ? "#22C55E" : score >= 60 ? "#FFC72C" : "#FF4D2E");

const LEVELS = ["beginner", "intermediate", "advanced", "expert"];
const LEVEL_COLORS = ["#5AA2FF", "#4ADE80", "#FF8A3D", "#FF4D2E"];

/** Simulations and missions stop at advanced, so they show three `steps`. `plain` keeps to the text colour, for bright panels. */
export function DifficultyMeter({ level, steps = 4, plain = false, className }: { level: string; steps?: number; plain?: boolean; className?: string }) {
  const at = LEVELS.indexOf(level);
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2 text-sm font-semibold capitalize", className)}>
      <span className="flex items-end gap-[3px]" aria-hidden="true">
        {LEVELS.slice(0, steps).map((l, i) => (
          <span key={l} className="w-1 rounded-full" style={{ height: 6 + i * 3, background: i <= at ? (plain ? "currentColor" : LEVEL_COLORS[at]) : "color-mix(in srgb, currentColor 22%, transparent)" }} />
        ))}
      </span>
      {level}
    </span>
  );
}

export function BackButton({ onClick, children, className }: { onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("ar-back group inline-flex min-h-11 items-center gap-2 rounded-full pr-4 text-[15px] font-semibold", className)}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 12H4M10 6l-6 6 6 6" />
      </svg>
      {children}
    </button>
  );
}

/** Counts up to a score while its picture fills. */
export function useCountUp(target: number, ms = 1600) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(target); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / ms);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

export type FaceOption<T extends string> = { value: T; label: string; hint?: string; face: EmotionState };

/** A radio group whose options are faces, so the choice shows what it feels like. */
export function FaceChoice<T extends string>({ legend, name, options, value, onChange, color, index = 0, className }: {
  legend: string; name: string; options: FaceOption<T>[]; value: T; onChange: (value: T) => void; color: string; index?: number; className?: string;
}) {
  return (
    <fieldset className={className}>
      <legend className="text-lg font-bold">{legend}</legend>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <label key={option.value} className="ar-choice">
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            <Person color={color} index={index} emotion={option.face} className="h-14 w-14" />
            <span className="mt-2 text-[15px] font-bold leading-tight">{option.label}</span>
            {option.hint && <span className="mt-0.5 text-[13px] font-medium leading-tight opacity-75">{option.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Makes the people inside `ref` watch the pointer, wherever it is on the page. */
export function useWatchPointer(ref: RefObject<HTMLElement | SVGElement | null>) {
  useEffect(() => {
    const look = (e: PointerEvent) => {
      const el = ref.current;
      if (!el || e.pointerType === "touch") return;
      const box = el.getBoundingClientRect();
      const clamp = (n: number) => String(Math.max(-1, Math.min(1, n)));
      el.style.setProperty("--px", clamp((e.clientX - box.left - box.width / 2) / (box.width * 0.6)));
      el.style.setProperty("--py", clamp((e.clientY - box.top - box.height / 2) / (box.height * 0.6)));
    };
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, [ref]);
}
