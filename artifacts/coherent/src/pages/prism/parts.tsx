import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Lens } from "@workspace/lenses";
import { Flag, Swords } from "lucide-react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";
import { iconOf } from "./icons";
import { firstFace, firstWord, hueOf, sureFace, sureWord, type Stop } from "./look";

export function LensDisc({ lens, className }: { lens: Lens; className?: string }) {
  const Icon = iconOf(lens.id);
  return <span className={cn("pr-disc", className)} style={{ "--hue": hueOf(lens) } as CSSProperties} aria-hidden="true"><Icon /></span>;
}

/** How sure you are of your first answer. `start` marks where you were before, and without it this is the first time you say. */
export function Needle({ value, onChange, label, start }: { value: number; onChange: (value: number) => void; label: string; start?: number }) {
  const first = start === undefined;
  const word = (first ? firstWord : sureWord)(value);
  return (
    <div className="pr-needle" style={{ "--at": value } as CSSProperties}>
      <label className="flex items-end justify-between gap-4">
        <span className="font-bold leading-tight">{label}</span>
        <output className="shrink-0 text-right text-2xl font-bold leading-none tracking-tight">{word}</output>
      </label>
      <div className="relative mt-3">
        <input type="range" min={0} max={100} step={1} value={value} aria-label={label} aria-valuetext={`${word}, ${value} out of 100`} onChange={(e) => onChange(Number(e.target.value))} />
        {!first && <span className="pr-was" style={{ "--was": start } as CSSProperties} aria-hidden="true" />}
        <span className="pr-thumb" aria-hidden="true"><Person color="#FFC72C" index={1} emotion={(first ? firstFace : sureFace)(value)} /></span>
      </div>
      <p className="mt-2 flex justify-between text-[15px] font-semibold" aria-hidden="true"><span>{first ? "Only guessing" : "Changed my mind"}</span><span>Certain</span></p>
    </div>
  );
}

const TOP = 20;
const TALL = 60;
const heightOf = (sure: number) => TOP + (1 - sure / 100) * TALL;

/** Your certainty as a beam of light. Each lens it goes through colours it, and may bend it. */
export function Beam({ stops, at, small = false, className }: { stops: Stop[]; at?: number; small?: boolean; className?: string }) {
  const lit = stops.filter((s) => s.sure !== undefined);
  const x = (i: number) => (small ? 3 : 9) + (i / (stops.length - 1)) * (small ? 94 : 82);
  const last = lit.length - 1;
  const here = lit[last];
  return (
    <div className={cn("pr-beam", small && "pr-beam-small", className)} role="img" aria-label={lit.map((s) => `${s.name}: ${s.sure} out of 100`).join(". ")}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {!small && <path d="M0 50H100" className="pr-middle" vectorEffect="non-scaling-stroke" />}
        {lit.slice(1).map((s, i) => (
          <path key={s.key} d={`M${x(i)} ${heightOf(lit[i].sure!)}L${x(i + 1)} ${heightOf(s.sure!)}`} stroke={lit[i].hue} className="pr-ray" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {!small && (
        <>
          <span className="pr-axis" style={{ top: "0.75rem" }}>Certain</span>
          <span className="pr-axis" style={{ bottom: "0.75rem" }}>Changed my mind</span>
          {stops.map((s, i) => {
            const Icon = s.lens ? iconOf(s.lens.id) : s.key === "clash" ? Swords : s.key === "end" ? Flag : null;
            return (
              <span key={s.key} className="pr-stop" title={s.name} data-lit={s.sure !== undefined || undefined} data-at={i === at || undefined}
                style={{ left: `${x(i)}%`, top: `${heightOf(s.sure ?? here.sure!)}%`, "--hue": s.hue } as CSSProperties} aria-hidden="true">
                {i !== last && Icon && <Icon />}
              </span>
            );
          })}
          <span className="pr-you" style={{ left: `${x(last)}%`, top: `${heightOf(here.sure!)}%` }} aria-hidden="true"><Person color="#FFC72C" index={1} emotion={(last ? sureFace : firstFace)(here.sure!)} /></span>
        </>
      )}
    </div>
  );
}

/** Goes to the top of each new step, and tells screen readers about it. */
export function Step({ hue, children, className }: { hue: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.closest("main")?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  return <section ref={ref} tabIndex={-1} className={cn("ar-flood rounded-[2rem] p-6 text-[#0D0D0D] outline-none md:p-10", className)} style={{ "--hue": hue } as CSSProperties}>{children}</section>;
}
