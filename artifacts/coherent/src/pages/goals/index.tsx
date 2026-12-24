import { useState, type CSSProperties } from "react";
import { BrainCog, Check, Plus, Target } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { Tabs, tabPanel, type TabItem } from "@/components/practice/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AddGoal } from "./add";
import { GoalCard } from "./card";
import { useAddGoal, useDeleteGoal, useGoals, useUpdateGoal, type Goal, type Horizon, type NewGoal } from "./data";
import { Diagnose } from "./diagnose";
import { Engine } from "./gears";
import { HUE, horizonLook } from "./look";
import "@/components/practice/practice.css";
import "./goals.css";

const TABS = [
  { id: "goals", label: "My goals", icon: Target },
  { id: "diagnose", label: "Diagnose and plan", icon: BrainCog },
] as const satisfies readonly TabItem[];
type Tab = (typeof TABS)[number]["id"];

export default function Goals() {
  const [tab, setTab] = useState<Tab>("goals");
  const [horizon, setHorizon] = useState<Horizon>("weekly");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const [turn, setTurn] = useState(0);
  const { data: goals } = useGoals();
  const add = useAddGoal();
  const update = useUpdateGoal();
  const remove = useDeleteGoal();

  const pick = (next: Horizon) => {
    if (next !== horizon) setTurn((t) => t + 36);
    setHorizon(next);
  };
  const toggle = (goal: Goal) => {
    setTurn((t) => t + (goal.isCompleted ? -72 : 72));
    update.mutate({ id: goal.id, isCompleted: !goal.isCompleted });
  };
  const progress = (goal: Goal, value: number) => {
    setTurn((t) => t + Math.sign(value - goal.currentValue) * 18);
    update.mutate({ id: goal.id, currentValue: value });
  };
  const addAll = (list: NewGoal[]) => {
    list.forEach((goal) => add.mutate(goal));
    if (list[0]) setHorizon(list[0].horizon);
    setAdding(false);
    setTab("goals");
  };

  const done = goals?.filter((g) => g.isCompleted).length ?? 0;
  const total = goals?.length ?? 0;
  const mine = goals?.filter((g) => g.horizon === horizon) ?? [];
  const active = mine.filter((g) => !g.isCompleted);
  const finished = mine.filter((g) => g.isCompleted);
  const { label, when } = horizonLook(horizon);
  const card = (goal: Goal, i: number) => (
    <GoalCard key={goal.id} goal={goal} index={i} onToggle={() => toggle(goal)} onDelete={() => setDeleting(goal)} onProgress={(value) => progress(goal, value)} />
  );

  return (
    <div className="space-y-4 pb-12">
      <Tabs label="Goal Engine" tabs={TABS} value={tab} onChange={setTab} hue={tab === "goals" ? HUE : "#B98CFF"} />
      <div {...tabPanel(tab)}>
        {tab === "diagnose" ? <Diagnose onAdd={addAll} /> : (
          <>
            <header className="ar-flood grid gap-6 overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:p-10 lg:grid-cols-[1fr_1fr] lg:gap-10" style={{ "--hue": HUE } as CSSProperties}>
              <div className="flex flex-col justify-between gap-6" style={{ containerType: "inline-size" } as CSSProperties}>
                <div>
                  <h1 className="ge-title font-bold">Goal Engine</h1>
                  <p className="mt-9 max-w-md text-lg font-semibold leading-snug text-pretty">Finish something small today, and it moves your week, your month and your year.</p>
                </div>
                <div>
                  <dl className="flex gap-8">
                    {[["Active", total - done], ["Done", done], ["Finished", `${total ? Math.round((done / total) * 100) : 0}%`]].map(([name, value]) => (
                      <div key={name} className="flex flex-col-reverse">
                        <dt className="font-semibold">{name}</dt>
                        <dd className="text-4xl font-bold leading-none tracking-[-0.04em] tabular-nums md:text-5xl">{goals ? value : "–"}</dd>
                      </div>
                    ))}
                  </dl>
                  <button type="button" className="ge-add mt-6" onClick={() => setAdding(true)}><Plus className="h-6 w-6" aria-hidden="true" /> Add goal</button>
                </div>
              </div>
              <Engine goals={goals ?? []} value={horizon} onChange={pick} turn={turn} />
            </header>

            <section className="pt-10">
              <div className="flex items-end justify-between gap-4 px-1">
                <h2 aria-live="polite" className="text-4xl font-bold leading-none tracking-[-0.035em] md:text-5xl">{label}</h2>
                {mine.length > 0 && <p className="text-lg font-bold tabular-nums">{finished.length} of {mine.length} done</p>}
              </div>
              {!goals ? (
                <div className="mt-5 grid gap-4 lg:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 rounded-[2rem] bg-card" />)}</div>
              ) : (
                <div key={horizon}>
                  <ul className="mt-5 grid gap-4 lg:grid-cols-2">
                    {active.map(card)}
                    <li className="flex">
                      <button type="button" className="ge-gap" onClick={() => setAdding(true)}>
                        <Plus className="h-7 w-7 shrink-0" aria-hidden="true" />
                        <span>{mine.length ? "Add another" : `Set your first goal for ${when}`}</span>
                      </button>
                    </li>
                    {!mine.length && (
                      <li className="flex">
                        <button type="button" className="ge-gap [--hue:#B98CFF]" onClick={() => setTab("diagnose")}>
                          <BrainCog className="h-7 w-7 shrink-0" aria-hidden="true" /><span>Get goals from a diagnosis</span>
                        </button>
                      </li>
                    )}
                  </ul>
                  {finished.length > 0 && (
                    <>
                      <h3 className="mt-10 flex items-center gap-2.5 px-1 text-2xl font-bold tracking-tight"><Check className="h-6 w-6" strokeWidth={3.5} aria-hidden="true" /> Done</h3>
                      <ul className="mt-4 grid gap-4 lg:grid-cols-2">{finished.map(card)}</ul>
                    </>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>
      {adding && <AddGoal horizon={horizon} onAdd={(goal) => addAll([goal])} onClose={() => setAdding(false)} />}
      {deleting && (
        <Confirm title="Delete this goal?" action="Delete" onConfirm={() => { remove.mutate(deleting.id); setDeleting(null); }} onClose={() => setDeleting(null)}>
          {deleting.title}
        </Confirm>
      )}
    </div>
  );
}
