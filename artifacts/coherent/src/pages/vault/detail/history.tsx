import { useMemo, useState } from "react";
import { ChevronDown, Mic } from "lucide-react";
import { scoreColor } from "@/components/practice/ui";
import { useAttempts, type Attempt } from "../data";
import { naturalness } from "../look";
import { PlayButton, Retries } from "./practice";
import type { Drill } from "./use-drill";

const RANGES = [["All", 0, 100], ["80+", 80, 100], ["55 to 79", 55, 79], ["Under 55", 0, 54]] as const;

/** Every try, with how it compares to your first go at the same scene. */
export function History({ itemId, drill, onRetry }: { itemId: number; drill: Drill; onRetry: () => void }) {
  const { data: attempts = [], isLoading } = useAttempts(itemId);
  const [range, setRange] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const { player } = drill;

  const scenes = useMemo(() => {
    const groups = new Map<string, Attempt[]>();
    for (const a of [...attempts].sort((x, y) => x.createdAt.localeCompare(y.createdAt))) groups.set(a.scenario.trim(), [...(groups.get(a.scenario.trim()) ?? []), a]);
    return groups;
  }, [attempts]);
  const progress = (a: Attempt) => {
    const tries = scenes.get(a.scenario.trim()) ?? [];
    const at = tries.findIndex((t) => t.id === a.id);
    if (tries.length < 2) return null;
    const change = a.score - tries[0].score;
    return `Try ${at + 1} of ${tries.length}${at > 0 && change ? `, ${change > 0 ? "up" : "down"} ${Math.abs(change)}` : ""}`;
  };

  if (isLoading) return <div className="h-40 animate-pulse rounded-3xl bg-black/10" aria-label="Loading" />;
  if (!attempts.length) return (
    <div className="py-6 text-center">
      <p className="text-2xl font-bold tracking-tight">No tries yet</p>
      <p className="mt-2 font-semibold">Drill it once and it shows up here, with your recording.</p>
    </div>
  );
  const [, low, high] = RANGES[range];
  const shown = attempts.filter((a) => a.score >= low && a.score <= high);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1 rounded-full bg-[#0D0D0D]/[0.07] p-1" role="group" aria-label="Score">
        {RANGES.map(([label], i) => <button key={label} type="button" className="vt-range" aria-pressed={range === i} onClick={() => setRange(i)}>{label}</button>)}
      </div>
      {!shown.length && <p className="py-6 text-center font-bold">No tries with that score.</p>}
      <ul className="space-y-2">
        {shown.map((a) => (
          <li key={a.id} className="overflow-hidden rounded-3xl bg-[#0D0D0D]/[0.07]">
            <button type="button" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)} className="vt-try">
              <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full text-xl font-bold tabular-nums" style={{ background: scoreColor(a.score) }}>{a.score}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-bold leading-snug">{a.scenario}</span>
                <span className="block text-[15px] font-semibold">{[new Date(a.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), progress(a)].filter(Boolean).join(". ")}</span>
              </span>
              <ChevronDown className="h-5 w-5 shrink-0 transition-transform" aria-hidden="true" />
            </button>
            {open === a.id && (
              <div className="ar-rise space-y-5 px-4 pb-5 pt-1">
                <section><h4 className="font-bold">The scene</h4><p className="mt-0.5 font-medium leading-snug">{a.scenario}</p></section>
                <section>
                  <h4 className="font-bold">What you said</h4>
                  <p className="mt-0.5 whitespace-pre-wrap font-medium leading-snug">“{a.response}”</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <PlayButton player={player} id={`voice-${a.id}`} onPlay={() => player.say(`voice-${a.id}`, a.response, a.voiceStyle)}>Read aloud</PlayButton>
                    {a.audioData && <PlayButton player={player} id={`mine-${a.id}`} icon={Mic} onPlay={() => player.play(`mine-${a.id}`, a.audioData!)}>Your voice</PlayButton>}
                  </div>
                </section>
                <section>
                  <h4 className="font-bold">{naturalness(a.naturalness)}. Mastery went to {a.masteryScoreAfter}%</h4>
                  <p className="mt-0.5 font-medium leading-snug">{a.feedback}</p>
                  <p className="mt-1 font-bold leading-snug">{a.encouragement}</p>
                </section>
                <Retries onPick={(mode) => { drill.replay(a, mode); onRetry(); }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
