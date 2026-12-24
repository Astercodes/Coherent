import type { CSSProperties } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { Goal } from "./data";
import { CogCheck } from "./gears";
import { typeLook } from "./look";

export function GoalCard({ goal, index, onToggle, onDelete, onProgress }: {
  goal: Goal; index: number; onToggle: () => void; onDelete: () => void; onProgress: (value: number) => void;
}) {
  const { label, hue } = typeLook(goal.type);
  const { targetValue: target, currentValue: current, isCompleted: done } = goal;
  const counted = target > 1 && !done;
  return (
    <li className="ge-card ar-rise" data-done={done || undefined} style={{ "--hue": hue, "--i": index } as CSSProperties}>
      <div className="flex items-start gap-4">
        <CogCheck done={done} onClick={onToggle} label={`${goal.title}: ${done ? "done" : "mark as done"}`} />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="ge-type">{label}</p>
          <h3 className="mt-0.5 break-words text-xl font-bold leading-[1.12] tracking-tight text-balance">{goal.title}</h3>
          {goal.description && <p className="mt-2 text-[15px] leading-snug opacity-80 text-pretty">{goal.description}</p>}
        </div>
        <button type="button" onClick={onDelete} className="ge-round -mr-2 -mt-1" aria-label={`Delete ${goal.title}`}><Trash2 className="h-[18px] w-[18px]" /></button>
      </div>
      {counted && (
        <div className="mt-auto flex items-center gap-2 pt-6">
          <p className="min-w-[5.25rem] font-bold tabular-nums"><span className="text-3xl tracking-tight">{current}</span> of {target}</p>
          {target <= 12 ? (
            <span className="flex h-4 flex-1 gap-1" aria-hidden="true">
              {Array.from({ length: target }, (_, i) => <i key={i} className="ge-cell" data-on={i < current || undefined} />)}
            </span>
          ) : (
            <span className="h-4 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <i className="ge-bar" style={{ width: `${Math.min(100, (current / target) * 100)}%` }} />
            </span>
          )}
          <button type="button" className="ge-round bg-muted" onClick={() => onProgress(Math.max(0, current - 1))} disabled={current <= 0} aria-label="One less"><Minus className="h-5 w-5" /></button>
          <button type="button" className="ge-round ge-plus" onClick={() => onProgress(Math.min(target, current + 1))} disabled={current >= target} aria-label="One more"><Plus className="h-5 w-5" /></button>
        </div>
      )}
    </li>
  );
}
