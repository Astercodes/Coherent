import { useRef, type CSSProperties } from "react";
import { ListChecks, MessagesSquare, Plus, RotateCcw, X } from "lucide-react";
import { PitchTime } from "../pitch/time";
import type { PlannedItem } from "./types";
import type { MeetingPlan } from "./use-plan";

const MAX_ITEMS = 6;

const WAYS = [
  { agenda: true, label: "Run the agenda", about: "You're in the chair, with a clock and decisions to reach.", icon: ListChecks },
  { agenda: false, label: "Just talk", about: "An open conversation. No agenda, no clock.", icon: MessagesSquare },
];

const KINDS = [{ id: "decide", label: "Decide" }, { id: "discuss", label: "Discuss" }] as const;

const TIMES = [
  { minutes: 5, label: "5 min" }, { minutes: 10, label: "10 min" }, { minutes: 15, label: "15 min" }, { minutes: null, label: "No limit" },
];

/** Whether to run the meeting to an agenda, what is on it, and how long you've booked. */
export function MeetingSetupPanel({ plan, scene }: { plan: MeetingPlan; scene: string }) {
  const { agenda, minutes } = plan.planFor(scene);
  const items = useRef<HTMLOListElement>(null);

  const set = (next: PlannedItem[]) => plan.change(scene, { agenda: next });
  const edit = (at: number, next: Partial<PlannedItem>) => set(agenda.map((item, i) => (i === at ? { ...item, ...next } : item)));
  const add = () => {
    set([...agenda, { title: "", kind: "decide" }]);
    requestAnimationFrame(() => items.current?.querySelector<HTMLTextAreaElement>("li:last-child textarea")?.focus());
  };

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How do you want to meet?</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {WAYS.map(({ agenda: on, label, about, icon: Icon }) => (
            <label key={label} className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
              <input type="radio" name="meeting-agenda" className="sr-only" checked={plan.withAgenda === on} onChange={() => plan.choose(on)} />
              <Icon className="mt-0.5 hidden h-6 w-6 shrink-0 sm:block" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-base font-bold leading-tight">{label}</span>
                <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{about}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {plan.withAgenda && (
        <>
          <section aria-label="Agenda">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h2 className="text-xl font-bold tracking-tight">What's on the agenda?</h2>
              {!plan.isSuggested(scene) && (
                <button type="button" onClick={() => plan.reset(scene)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over
                </button>
              )}
            </div>
            <ol ref={items} className="mt-2 space-y-2">
              {agenda.map((item, i) => (
                <li key={i} className="rounded-[1.25rem] bg-card p-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--hue)] font-bold text-[#0D0D0D]" aria-hidden="true">{i + 1}</span>
                    <textarea
                      rows={1} value={item.title} maxLength={120} onChange={(e) => edit(i, { title: e.target.value.replace(/\n/g, " ") })}
                      onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                      aria-label={`Agenda item ${i + 1}`} placeholder="What has to be settled?"
                      className="field-sizing-content min-h-11 min-w-0 flex-1 resize-none rounded-xl bg-transparent px-2 py-2.5 font-semibold leading-snug outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:bg-muted"
                    />
                    <button type="button" onClick={() => set(agenda.filter((_, at) => at !== i))} disabled={agenda.length === 1} aria-label={`Remove item ${i + 1}`} title="Remove" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors enabled:hover:bg-muted disabled:opacity-30">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="ml-10 mt-1 inline-grid grid-cols-2 gap-1 rounded-full bg-background p-1" role="radiogroup" aria-label={`Item ${i + 1} is to`}>
                    {KINDS.map(({ id, label }) => (
                      <button key={id} type="button" role="radio" aria-checked={item.kind === id} onClick={() => edit(i, { kind: id })} className="min-h-9 rounded-full px-4 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground aria-checked:bg-white aria-checked:text-[#0D0D0D]">{label}</button>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
            {agenda.length < MAX_ITEMS && (
              <button type="button" onClick={add} className="mt-2 inline-flex min-h-12 items-center gap-2 rounded-full bg-card px-5 font-bold transition-colors hover:bg-muted">
                <Plus className="h-5 w-5" aria-hidden="true" /> Add an item
              </button>
            )}
            <p className="mt-3 text-sm text-muted-foreground">Nothing is decided until you say it. Give each decision an owner and a date.</p>
          </section>

          <PitchTime
            key={scene} legend="How long is it booked for?" times={TIMES} minutes={minutes} onChange={(time) => plan.change(scene, { minutes: time })}
            hint="The clock stops while they think. When time is up, you get a last word."
          />
        </>
      )}
    </div>
  );
}
