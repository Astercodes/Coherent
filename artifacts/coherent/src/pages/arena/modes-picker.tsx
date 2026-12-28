import type { CSSProperties } from "react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";
import { ENDINGS, PRESSURES, TALK_MODES, type Choices } from "./voice/modes";

/** How you'll talk, and how hard they push. Chosen before walking in. */
export function ModePicker({ value, onChange, className }: { value: Choices; onChange: (value: Choices) => void; className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How do you want to talk?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {TALK_MODES.map(({ id, label, about, icon: Icon }) => (
            <label key={id} className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
              <input type="radio" name="arena-talk" className="sr-only" checked={value.talk === id} onChange={() => onChange({ ...value, talk: id })} />
              <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-base font-bold leading-tight">{label}</span>
                <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{about}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {value.talk === "live" && (
        <fieldset>
          <legend className="text-xl font-bold tracking-tight">When should they answer?</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {ENDINGS.map(({ id, label, about, icon: Icon }) => (
              <label key={id} className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
                <input type="radio" name="arena-ending" className="sr-only" checked={value.ending === id} onChange={() => onChange({ ...value, ending: id })} />
                <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-base font-bold leading-tight">{label}</span>
                  <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{about}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How hard should they push?</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {PRESSURES.map(({ id, label, about, face, color }, i) => (
            <label key={id} className="ar-choice">
              <input type="radio" name="arena-pressure" className="sr-only" checked={value.pressure === id} onChange={() => onChange({ ...value, pressure: id })} />
              <Person color={color} index={i} emotion={face} className="h-14 w-14" />
              <span className="mt-2 text-base font-bold leading-tight">{label}</span>
              <span className="mt-1 text-[13px] font-medium leading-snug opacity-75 text-balance">{about}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
