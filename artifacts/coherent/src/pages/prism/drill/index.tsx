import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FAMILIES, findLens, type FamilyId } from "@workspace/lenses";
import { X } from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { postJson } from "@/lib/api";
import { unlockAudio } from "@/pages/arena/voice/context";
import { TALK_MODES } from "@/pages/arena/voice/modes";
import { Care } from "../care";
import { FAMILY_HUES, hueOf } from "../look";
import { Go, Moment } from "../parts";
import { GOT, keepSetup, KINDS, lastSetup, MOST_ROUNDS, PLACES, plan, planFor, remember, ROUNDS, useKnown, wordFor, type Outcome, type Scene, type Setup, type Turn } from "./data";
import { Round } from "./round";

function Pick({ legend, children }: { legend: string; children: ReactNode }) {
  return <fieldset className="pr-pick"><legend>{legend}</legend><div>{children}</div></fieldset>;
}
function Chip({ on, onClick, children, hue }: { on: boolean; onClick: () => void; children: ReactNode; hue?: string }) {
  return <button type="button" className="pr-chip" aria-pressed={on} style={hue ? { "--hue": hue } as CSSProperties : undefined} onClick={onClick}>{children}</button>;
}

function Choose({ setup, model, change, onStart, onLeave }: { setup: Setup; model?: string; change: (part: Partial<Setup>) => void; onStart: () => void; onLeave: () => void }) {
  const known = useKnown();
  const [own, setOwn] = useState(setup.place !== "" && !PLACES.includes(setup.place));
  const { areas, place, kind, rounds, talk } = setup;
  const toggle = (id: FamilyId) => change({ areas: areas.includes(id) ? areas.filter((a) => a !== id) : [...areas, id] });
  return (
    <Moment className="pr-choose">
      <header className="flex items-start justify-between gap-6">
        <div><h1 className="pr-title">{model ? <>Drill yourself on <span style={{ color: hueOf(findLens(model)) }}>{findLens(model)!.name}</span></> : "What should we drill?"}</h1><p className="pr-body mt-5 max-w-xl">{model ? "Three scenes. Explain it, use it, then catch it out." : "Two people act out a scene, then turn to you. Answer out loud."}</p></div>
        <button type="button" className="pr-x" aria-label="Back to Prism" onClick={onLeave}><X className="h-5 w-5" /></button>
      </header>
      {!model && (
        <div className="pr-areas" role="group" aria-label="Area">
          <button type="button" aria-pressed={!areas.length} onClick={() => change({ areas: [] })}><b>Everything</b><small>All {FAMILIES.length} areas, mixed</small></button>
          {FAMILIES.map((f) => {
            const ids = Object.keys(known).filter((id) => known[id].got && findLens(id)?.family === f.id).length;
            return <button key={f.id} type="button" aria-pressed={areas.includes(f.id)} style={{ "--hue": FAMILY_HUES[f.id] } as CSSProperties} onClick={() => toggle(f.id)}><b>{f.name}</b><small>{ids ? `${ids} known` : f.about}</small></button>;
          })}
        </div>
      )}
      <Pick legend="Where it happens">
        <Chip on={!place && !own} onClick={() => { setOwn(false); change({ place: "" }); }}>Anywhere</Chip>
        {PLACES.map((p) => <Chip key={p} on={place === p && !own} onClick={() => { setOwn(false); change({ place: p }); }}>{p}</Chip>)}
        {own ? <input autoFocus className="pr-own" aria-label="Your own place" maxLength={120} placeholder="A hospital ward, a rap battle…" value={place} onChange={(e) => change({ place: e.target.value })} /> : <Chip on={false} onClick={() => { setOwn(true); change({ place: "" }); }}>Somewhere else</Chip>}
      </Pick>
      {!model && (
        <>
          <Pick legend="What you do">
            <Chip on={kind === "mix"} onClick={() => change({ kind: "mix" })}>A mix</Chip>
            {KINDS.map((k) => <Chip key={k.id} on={kind === k.id} onClick={() => change({ kind: k.id })}>{k.name}<span className="hidden text-white/60 sm:inline">{k.about}</span></Chip>)}
          </Pick>
          <Pick legend="How many scenes">
            {ROUNDS.map((n) => <Chip key={n} on={rounds === n} onClick={() => change({ rounds: n })}>{n}</Chip>)}
            <label className="pr-chip" data-on={!ROUNDS.includes(rounds) || undefined}>Other<input type="number" inputMode="numeric" min={1} max={MOST_ROUNDS} aria-label={`Another number, up to ${MOST_ROUNDS}`} className="w-10 bg-transparent text-center outline-none" value={ROUNDS.includes(rounds) ? "" : rounds} placeholder="–" onChange={(e) => { const n = Math.round(Number(e.target.value)); if (n) change({ rounds: Math.min(MOST_ROUNDS, Math.max(1, n)) }); }} /></label>
          </Pick>
        </>
      )}
      <Pick legend="How you talk">
        {TALK_MODES.map((m) => <Chip key={m.id} on={talk === m.id} onClick={() => change({ talk: m.id })}><m.icon className="h-[18px] w-[18px]" aria-hidden="true" />{m.label}</Chip>)}
        <p className="pr-body w-full pt-1 text-base!">{talk === "live" ? "The mic opens on your turn. Nothing is sent until you tap Done." : TALK_MODES.find((m) => m.id === talk)!.about}</p>
      </Pick>
      <div className="pr-start"><Go onClick={onStart}>Start the drill</Go></div>
    </Moment>
  );
}

function End({ outcomes, onAgain, onMissed, onLeave }: { outcomes: Outcome[]; onAgain: () => void; onMissed: () => void; onLeave: () => void }) {
  const got = outcomes.filter((o) => o.score >= GOT).length;
  const missed = outcomes.length - got;
  return (
    <Moment className="pr-choose">
      <header className="flex items-start justify-between gap-6">
        <div><h1 className="pr-title">{got === outcomes.length ? "You got every one." : got ? `You got ${got} of ${outcomes.length}.` : "Not yet."}</h1><p className="pr-body mt-5 max-w-xl">{missed ? "The ones you missed will come back first next time." : "Try a different area, or meet them in a place you don't know."}</p></div>
        <button type="button" className="pr-x" aria-label="Back to Prism" onClick={onLeave}><X className="h-5 w-5" /></button>
      </header>
      <ul className="mt-4">
        {outcomes.map((o, i) => {
          const lens = findLens(o.lensId)!;
          return (
            <li key={i} className="pr-marked" style={{ "--hue": hueOf(lens) } as CSSProperties}>
              <details>
                <summary><span className="min-w-0 flex-1"><b>{lens.name}</b><small>{KINDS.find((k) => k.id === o.kind)!.name}. {wordFor(o.score)}</small></span><span className="pr-mark">{o.score}</span></summary>
                <div className="space-y-4 pb-7 text-lg leading-relaxed">
                  <p className="font-semibold">{o.ask}</p>
                  <p className="whitespace-pre-wrap break-words">{o.said}</p>
                  {o.missing && <p className="text-white/70">{o.missing}</p>}
                  {o.best && <p className="text-white/70">A good answer: “{o.best}”</p>}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3 pt-6">
        {missed > 0 && <Go onClick={onMissed}>Drill the ones I missed</Go>}
        <button type="button" className={missed ? "pr-quiet" : "pr-go"} onClick={onAgain}>New drill</button>
        <button type="button" className="pr-quiet" onClick={onLeave}>Back to Prism</button>
      </div>
    </Moment>
  );
}

export function Drill() {
  const [, navigate] = useLocation();
  const asked = findLens(new URLSearchParams(useSearch()).get("model"))?.id;
  const [setup, setSetup] = useState(lastSetup);
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [at, setAt] = useState(0);
  const [scene, setScene] = useState<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [care, setCare] = useState("");
  /** The scenes on their way, by their place in this drill. The next is written while you read about the last. */
  const coming = useRef(new Map<number, Promise<Scene & { care?: string }>>());
  const settings = useRef<string[]>([]);
  const drill = useRef(0);
  const leave = () => navigate("/prism");

  const fetchScene = (list: Turn[], i: number) => {
    const has = coming.current.get(i);
    if (has) return has;
    const made = postJson("/api/prism/drill/scene", { ...list[i], place: setup.place.trim(), before: settings.current }, { quiet: true }).then(async (r) => await r.json() as Scene & { care?: string });
    coming.current.set(i, made);
    made.catch(() => coming.current.delete(i));
    return made;
  };
  const show = async (list: Turn[], i: number) => {
    const mine = drill.current;
    setAt(i);
    setScene(null);
    setFailed(false);
    try {
      const next = await fetchScene(list, i);
      if (mine !== drill.current) return;
      if (next.care) { setCare(next.care); return; }
      settings.current = [...settings.current, next.setting];
      setScene(next);
    } catch { if (mine === drill.current) setFailed(true); }
  };
  const start = (list: Turn[]) => {
    // Browsers only allow sound after a tap, and this is one.
    unlockAudio();
    drill.current++;
    coming.current.clear();
    setOutcomes([]);
    setTurns(list);
    void show(list, 0);
  };
  useEffect(() => () => { drill.current++; }, []);
  const again = () => { drill.current++; setTurns(null); setAt(0); };

  if (!turns) return <div className="pr-room"><Choose setup={setup} model={asked} change={(part) => { const next = { ...setup, ...part }; setSetup(next); keepSetup(next); }} onStart={() => start(asked ? planFor(asked) : plan(setup))} onLeave={leave} /></div>;
  if (at >= turns.length) return <div className="pr-room"><End outcomes={outcomes} onAgain={() => { if (asked) navigate("/prism/drill"); again(); }} onMissed={() => start(outcomes.filter((o) => o.score < GOT).map(({ lensId, kind }) => ({ lensId, kind })))} onLeave={leave} /></div>;
  return (
    <div className="pr-room">
      <section className="pr-stage">
        <header className="pr-bar">
          <ol aria-label={`Scene ${at + 1} of ${turns.length}`}>{turns.map((_, i) => <li key={i} data-on={i <= at || undefined} data-at={i === at || undefined} style={{ "--hue": outcomes[i] ? hueOf(findLens(turns[i].lensId)) : "#FFFFFF" } as CSSProperties} />)}</ol>
          <button type="button" className="pr-x" aria-label="Leave the drill" onClick={leave}><X className="h-5 w-5" /></button>
        </header>
        {scene ? (
          <Round key={`${drill.current}-${at}`} turn={turns[at]} scene={scene} talk={setup.talk} last={at + 1 === turns.length} onCare={setCare}
            onDone={(o) => { setOutcomes((all) => [...all, o]); remember(o.lensId, o.score >= GOT); if (at + 1 < turns.length) void fetchScene(turns, at + 1).catch(() => {}); }}
            onNext={() => { if (at + 1 < turns.length) void show(turns, at + 1); else setAt(at + 1); }} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center" role="status">
            {failed ? <><p className="pr-body">The scene didn't come through.</p><Go onClick={() => void show(turns, at)}>Try again</Go></> : <><span className="pr-waiting" aria-hidden="true"><i /><i /></span><p className="pr-body pr-breathe">Two people are walking in</p></>}
          </div>
        )}
      </section>
      {care && <Care message={care} onClose={() => { setCare(""); leave(); }} />}
    </div>
  );
}
