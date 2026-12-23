import type { ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export const DURATIONS: { label: string; min?: number; max?: number }[] = [
  { label: "Up to 8 min", max: 8 },
  { label: "10 to 12 min", min: 10, max: 12 },
  { label: "15 min or more", min: 15 },
];

export type FilterState = { difficulty: string | null; duration: number | null; tag: string | null };
export const NO_FILTERS: FilterState = { difficulty: null, duration: null, tag: null };

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-h-10 rounded-full px-4 text-sm font-semibold transition-[background-color,color,scale] duration-200 first-letter:uppercase active:scale-95",
        on ? "bg-secondary text-[#0D0D0D]" : "bg-muted hover:bg-white hover:text-[#0D0D0D]",
      )}
    >
      {children}
    </button>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="grid gap-2.5 md:grid-cols-[7rem_1fr] md:gap-4">
      <p className="font-bold md:pt-2">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Chip({ onRemove, children }: { onRemove: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onRemove} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-secondary pl-4 pr-3 text-sm font-semibold capitalize text-[#0D0D0D]">
      {children} <X className="h-4 w-4" aria-label="Remove" />
    </button>
  );
}

/** The bar under the hero: filters behind one button, and what is applied beside it. */
export function Filters({ filters, onChange, tags, open, onToggle, results, onClear }: {
  filters: FilterState; onChange: (filters: FilterState) => void; tags: string[];
  open: boolean; onToggle: () => void;
  /** How many match, or null while nothing is applied. */
  results: number | null; onClear: () => void;
}) {
  const { difficulty, duration, tag } = filters;
  const toggle = <K extends keyof FilterState>(key: K, value: FilterState[K]) =>
    onChange({ ...filters, [key]: filters[key] === value ? null : value });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-semibold transition-colors duration-200", open ? "bg-white text-[#0D0D0D]" : "bg-card hover:bg-muted")}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters
        </button>
        {difficulty && <Chip onRemove={() => toggle("difficulty", difficulty)}>{difficulty}</Chip>}
        {duration !== null && <Chip onRemove={() => toggle("duration", duration)}>{DURATIONS[duration].label}</Chip>}
        {tag && <Chip onRemove={() => toggle("tag", tag)}>{tag}</Chip>}
        {results !== null && (
          <>
            <p className="px-2 font-semibold" role="status">{results} result{results !== 1 && "s"}</p>
            <button type="button" onClick={onClear} className="min-h-11 rounded-full px-2 font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground">Clear all</button>
          </>
        )}
      </div>

      {open && (
        <div className="ar-rise mt-3 space-y-5 rounded-3xl bg-card p-5 md:p-7">
          <Row title="Difficulty">
            {DIFFICULTIES.map((d) => <Pill key={d} on={difficulty === d} onClick={() => toggle("difficulty", d)}>{d}</Pill>)}
          </Row>
          <Row title="Duration">
            {DURATIONS.map((d, i) => <Pill key={d.label} on={duration === i} onClick={() => toggle("duration", i)}>{d.label}</Pill>)}
          </Row>
          <Row title="Skill">
            {tags.map((t) => <Pill key={t} on={tag === t} onClick={() => toggle("tag", t)}>{t}</Pill>)}
          </Row>
        </div>
      )}
    </div>
  );
}
