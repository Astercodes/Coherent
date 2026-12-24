import { useState, type CSSProperties, type FormEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import type { GoalType, Horizon, NewGoal } from "./data";
import { HORIZONS, HUE, TYPES } from "./look";

const IDEAS = [
  "Complete 3 conflict simulations",
  "Learn 5 new communication patterns",
  "Practice storytelling in 2 conversations",
  "Reach Communication Score of 80",
  "Finish the Negotiation learning module",
  "Record and review 1 conversation",
];
const clampTarget = (n: number) => Math.max(1, Math.min(100, Math.round(n) || 1));

export function AddGoal({ horizon: first, onAdd, onClose }: { horizon: Horizon; onAdd: (goal: NewGoal) => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [horizon, setHorizon] = useState(first);
  const [type, setType] = useState<GoalType>("domain");
  const [target, setTarget] = useState("1");
  const step = (by: number) => setTarget((t) => String(clampTarget(Number(t) + by)));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({ title: title.trim(), horizon, type, category: "general", description: "", targetValue: clampTarget(Number(target)) });
  };

  return (
    <Modal open onClose={onClose} title="New goal" hue={HUE} paper wide>
      <form onSubmit={submit} className="space-y-7 p-6 md:p-8">
        <div>
          <Labelled label="What do you want to do?">
            <input className="ar-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Complete 5 conflict simulations" autoFocus />
          </Labelled>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {IDEAS.map((idea) => <button key={idea} type="button" className="ge-idea" onClick={() => setTitle(idea)}>{idea}</button>)}
          </div>
        </div>
        <fieldset>
          <legend className="font-bold">By when?</legend>
          <div className="mt-2 grid grid-cols-5 gap-1 rounded-3xl bg-[#0D0D0D]/[0.07] p-1">
            {HORIZONS.map((h) => (
              <label key={h.id} className="ar-mode min-h-12! text-[13px]! sm:text-[15px]!">
                <input type="radio" name="horizon" checked={horizon === h.id} onChange={() => setHorizon(h.id)} className="sr-only" />{h.short}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-bold">What kind?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {TYPES.map((t) => (
              <label key={t.id} className="ge-kind" style={{ "--hue": t.hue } as CSSProperties}>
                <input type="radio" name="type" checked={type === t.id} onChange={() => setType(t.id)} className="sr-only" />
                <span className="text-lg font-bold leading-tight">{t.label}</span>
                <span className="mt-1 text-sm font-semibold leading-snug">{t.about}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="target" className="font-bold">How many times?<span className="block text-[15px] font-semibold text-black/65">Leave it at 1 for something you do once.</span></label>
          <div className="flex items-center gap-1 rounded-full bg-[#0D0D0D]/[0.07] p-1">
            <button type="button" className="ge-round" onClick={() => step(-1)} aria-label="One less"><Minus className="h-5 w-5" /></button>
            <input id="target" type="number" min={1} max={100} value={target} onChange={(e) => setTarget(e.target.value)} onBlur={() => step(0)} className="ge-target" />
            <button type="button" className="ge-round" onClick={() => step(1)} aria-label="One more"><Plus className="h-5 w-5" /></button>
          </div>
        </div>
        <button type="submit" className="ar-enter bg-[#0D0D0D]! text-white! enabled:hover:bg-[#FF8A3D]! enabled:hover:text-[#0D0D0D]! disabled:opacity-40" disabled={!title.trim()}>Add goal</button>
      </form>
    </Modal>
  );
}
