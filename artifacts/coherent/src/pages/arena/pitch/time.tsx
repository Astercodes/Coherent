import { useId, useRef, useState, type FocusEvent } from "react";

type Time = { minutes: number | null; label: string };

const TIMES: Time[] = [
  { minutes: 3, label: "3 min" }, { minutes: 5, label: "5 min" }, { minutes: 10, label: "10 min" }, { minutes: null, label: "No limit" },
];

/** In seconds. The server allows up to the same. */
const SHORTEST = 15;
const LONGEST = 120 * 60;

const parts = (minutes: number) => {
  const all = Math.round(minutes * 60);
  return { min: String(Math.floor(all / 60)), sec: String(all % 60) };
};

/** "7 min 30 s" */
export function timeInWords(minutes: number) {
  const { min, sec } = parts(minutes);
  return [min !== "0" && `${min} min`, sec !== "0" && `${sec} s`].filter(Boolean).join(" ");
}

/** How long you get: one of the usual times, or your own. */
export function PitchTime({ minutes, onChange, times = TIMES, legend = "How long do you get?", hint: about = "You present first and they may cut in. Then they ask questions." }: {
  minutes: number | null; onChange: (minutes: number | null) => void; times?: Time[]; legend?: string; hint?: string;
}) {
  const [custom, setCustom] = useState(() => !times.some((t) => t.minutes === minutes));
  const [typed, setTyped] = useState(() => parts(minutes ?? 15));
  const first = useRef<HTMLInputElement>(null);
  const hint = useId();

  const seconds = Number(typed.min) * 60 + Number(typed.sec);
  const allowed = Math.min(LONGEST, Math.max(SHORTEST, seconds));

  const type = (field: "min" | "sec", value: string) => {
    const next = { ...typed, [field]: value.replace(/\D/g, "").slice(0, field === "min" ? 3 : 2) };
    setTyped(next);
    onChange(Math.min(LONGEST, Math.max(SHORTEST, Number(next.min) * 60 + Number(next.sec))) / 60);
  };
  /** Leaving the fields shows the time you'll really get. */
  const settle = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setTyped(parts(allowed / 60));
  };

  return (
    <fieldset>
      <legend className="text-xl font-bold tracking-tight">{legend}</legend>
      <div className="ar-modes ar-times mt-3 !bg-card">
        {times.map(({ minutes: time, label }) => (
          <button key={label} type="button" role="radio" aria-checked={!custom && minutes === time} onClick={() => { setCustom(false); onChange(time); }}>{label}</button>
        ))}
        <button
          type="button" role="radio" aria-checked={custom}
          onClick={() => {
            if (custom) return;
            const start = minutes ?? 15;
            setCustom(true);
            setTyped(parts(start));
            onChange(start);
            requestAnimationFrame(() => first.current?.select());
          }}
        >
          Custom
        </button>
      </div>
      {custom && (
        <div className="mt-2 rounded-[1.25rem] bg-card p-4" onBlur={settle}>
          <div className="flex items-center gap-5">
            {([["min", "min", "Minutes"], ["sec", "sec", "Seconds"]] as const).map(([field, unit, name]) => (
              <label key={field} className="flex items-center gap-2 font-bold">
                <input
                  ref={field === "min" ? first : undefined} inputMode="numeric" autoComplete="off" aria-label={name} aria-describedby={hint}
                  value={typed[field]} onChange={(e) => type(field, e.target.value)} onFocus={(e) => e.target.select()}
                  className="h-14 w-20 rounded-2xl bg-muted text-center text-2xl font-bold tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-secondary"
                />
                {unit}
              </label>
            ))}
          </div>
          <p id={hint} className={allowed === seconds ? "mt-3 text-sm text-muted-foreground" : "mt-3 text-sm font-semibold text-secondary"}>From {SHORTEST} seconds to {LONGEST / 60} minutes.</p>
        </div>
      )}
      <p className="mt-2 text-sm text-muted-foreground">{about}</p>
    </fieldset>
  );
}
