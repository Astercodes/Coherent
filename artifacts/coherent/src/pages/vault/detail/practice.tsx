import { useState, type CSSProperties, type ReactNode } from "react";
import { Ear, Lightbulb, Loader2, Mic, RotateCcw, Square, Volume2, X, type LucideIcon } from "lucide-react";
import { Do, Less, Score, clock } from "@/components/practice/workbench";
import { VOICE_STYLES } from "@/lib/speech";
import type { Item } from "../data";
import { lastDrilled, mastery, naturalness } from "../look";
import type { Drill, Player, RetryMode } from "./use-drill";

const RETRIES: { mode: RetryMode; label: string; hint: string; icon: LucideIcon }[] = [
  { mode: "fresh", label: "Fresh", hint: "No help", icon: RotateCcw },
  { mode: "guided", label: "Guided", hint: "With your feedback", icon: Lightbulb },
  { mode: "shadow", label: "Shadow", hint: "Hear yourself first", icon: Ear },
];

export function Retries({ onPick }: { onPick: (mode: RetryMode) => void }) {
  return (
    <section>
      <h4 className="font-bold">Try this scene again</h4>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {RETRIES.map(({ mode, label, hint, icon: Icon }) => (
          <button key={mode} type="button" className="vt-retry" onClick={() => onPick(mode)}>
            <Icon className="h-6 w-6" aria-hidden="true" />
            <span className="mt-2 text-lg font-bold leading-none">{label}</span>
            <span className="mt-1 text-sm font-semibold leading-tight">{hint}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function PlayButton({ player, id, onPlay, icon: Icon = Volume2, children }: { player: Player; id: string; onPlay: () => void; icon?: LucideIcon; children: ReactNode }) {
  const on = player.playing === id;
  return (
    <button type="button" className="wb-less" data-on={on || undefined} onClick={onPlay}>
      {on ? <><span className="vt-bars" aria-hidden="true"><i /><i /><i /></span> Stop</> : <><Icon className="h-4 w-4" aria-hidden="true" /> {children}</>}
    </button>
  );
}

function Recorder({ drill }: { drill: Drill }) {
  const { mic, player } = drill;
  if (mic.recording) return (
    <div className="flex items-center gap-4 rounded-3xl bg-[#0D0D0D] py-3 pl-5 pr-3 text-white" role="status">
      <span className="vt-wave" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span>
      <span className="font-bold tabular-nums">{clock(mic.seconds)}</span>
      <button type="button" className="ar-mic" onClick={mic.stop} aria-label="Stop recording"><Square className="h-5 w-5 fill-current" aria-hidden="true" /></button>
    </div>
  );
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="wb-less" onClick={() => { player.stop(); void mic.start(); }}><Mic className="h-4 w-4" aria-hidden="true" /> {mic.take ? "Record again" : "Record yourself"}</button>
        {mic.take && (
          <>
            <PlayButton player={player} id="take" onPlay={() => player.play("take", mic.take!.url)}>Your voice, {clock(mic.seconds)}</PlayButton>
            <button type="button" className="wb-less px-3!" onClick={() => { player.stop(); mic.clear(); }} aria-label="Delete the recording"><X className="h-4 w-4" aria-hidden="true" /></button>
          </>
        )}
      </div>
      {mic.refused && <p role="alert" className="font-semibold">Your browser blocked the microphone. Allow it for this site, then try again.</p>}
    </div>
  );
}

function Scene({ drill }: { drill: Drill }) {
  const [tip, setTip] = useState(false);
  const { scene, before, player } = drill;
  if (!scene) return null;
  return (
    <div className="space-y-5">
      <p className="ar-open rounded-3xl bg-[#0D0D0D] p-5 text-xl font-bold leading-snug text-white">{scene.scenario}</p>
      <div>
        <p className="text-lg font-semibold leading-snug">{scene.instruction}</p>
        {scene.tip && (tip
          ? <p className="ar-rise mt-3 rounded-2xl bg-[var(--hue)] p-4 font-bold leading-snug">{scene.tip}</p>
          : <button type="button" className="mt-1 min-h-11 font-bold underline decoration-2 underline-offset-4 hover:decoration-4" onClick={() => setTip(true)}>Show a tip</button>)}
      </div>

      {before && (
        <section className="ar-rise rounded-3xl bg-[var(--hue)] p-5">
          <div className="flex items-start justify-between gap-3">
            <h4 className="text-lg font-bold leading-tight">Last time you got {before.score}</h4>
            <button type="button" onClick={drill.dropCoach} aria-label="Hide the coaching" className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>
          </div>
          <p className="mt-1 font-semibold leading-snug">{before.feedback}</p>
          {before.mode === "shadow" && <><p className="mt-3 border-t-2 border-black/15 pt-3 font-semibold leading-snug">“{before.response}”</p><div className="mt-3"><PlayButton player={player} id="before" onPlay={() => player.say("before", before.response, drill.voice)}>Hear it again</PlayButton></div></>}
        </section>
      )}

      <div>
        <textarea aria-label="Your answer" rows={4} placeholder="What do you say?" className="ar-field" value={drill.answer} onChange={(e) => drill.setAnswer(e.target.value)} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {drill.answer.trim() && <PlayButton player={player} id="answer" onPlay={() => player.say("answer", drill.answer, drill.voice)}>Hear it</PlayButton>}
          <label className="wb-less gap-1! pr-2!">
            <span className="sr-only">Voice that reads it</span>
            <select className="min-h-11 bg-transparent font-bold outline-none" value={drill.voice} onChange={(e) => drill.setVoice(e.target.value as typeof drill.voice)}>
              {VOICE_STYLES.map((v) => <option key={v.id} value={v.id}>{v.label} voice</option>)}
            </select>
          </label>
        </div>
      </div>
      <Recorder drill={drill} />
      <div className="space-y-2">
        <Do busy={drill.judging} busyLabel="Listening to it…" disabled={!drill.answer.trim() || drill.mic.recording} onClick={drill.evaluate}>Score my answer</Do>
        <Less className="w-full" disabled={drill.setting || drill.judging} onClick={drill.generate}>{drill.setting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} A different scene</Less>
      </div>
    </div>
  );
}

export function Practice({ item, drill }: { item: Item; drill: Drill }) {
  const { result, player, mic } = drill;
  if (result) return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#0D0D0D]/[0.07]">
        <Score value={result.score}>
          <p className="text-xl font-bold">{naturalness(result.naturalness)}. Mastery is now {result.newMasteryScore}%.</p>
          <p>{result.feedback}</p>
          <p className="font-bold">{result.encouragement}</p>
        </Score>
      </div>
      <section>
        <h4 className="font-bold">What you said</h4>
        <p className="mt-1 whitespace-pre-wrap font-semibold leading-snug">“{drill.answer}”</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <PlayButton player={player} id="answer" onPlay={() => player.say("answer", drill.answer, drill.voice)}>Read aloud</PlayButton>
          {mic.take && <PlayButton player={player} id="take" icon={Mic} onPlay={() => player.play("take", mic.take!.url)}>Your voice</PlayButton>}
        </div>
      </section>
      <Retries onPick={drill.again} />
      <Do busy={drill.setting} busyLabel="Setting the scene…" onClick={drill.generate}>New scene</Do>
    </div>
  );
  if (drill.scene) return <Scene key={drill.scene.scenario} drill={drill} />;
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <p className="text-7xl font-bold leading-[0.8] tracking-[-0.05em] tabular-nums">{item.masteryScore}<span className="ml-1 text-3xl">%</span></p>
        <p className="text-right font-bold leading-snug">{mastery(item.masteryScore)}<span className="block">{item.usageCount === 1 ? "1 drill" : `${item.usageCount} drills`}</span></p>
      </div>
      <span className="block h-3 overflow-hidden rounded-full bg-black/10" aria-hidden="true"><span className="ar-fill block h-full rounded-full bg-[var(--hue)]" style={{ width: `${item.masteryScore}%` }} /></span>
      <p className="font-semibold">Last drilled: {lastDrilled(item.lastReviewedAt).toLowerCase()}. You're developing at 50% and have mastered it at 80%.</p>
      {item.practicePrompt && <section><h4 className="font-bold">Practice on your own</h4><p className="mt-1 text-lg font-semibold leading-snug">{item.practicePrompt}</p></section>}
      <Do busy={drill.setting} busyLabel="Setting the scene…" onClick={drill.generate}>Drill it</Do>
    </div>
  );
}
