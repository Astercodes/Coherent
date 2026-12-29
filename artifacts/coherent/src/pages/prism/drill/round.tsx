import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { findLens } from "@workspace/lenses";
import { Check, Keyboard, Mic, RotateCcw, SkipForward, Volume2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/api";
import type { Line } from "@/pages/arena/types";
import type { TalkMode } from "@/pages/arena/voice/modes";
import { hueOf } from "../look";
import { Go, Write } from "../parts";
import { GOT, wordFor, type Judged, type Outcome, type Scene, type Turn } from "./data";
import { useVoice } from "./use-voice";

const HUES = ["#45BFFF", "#FF8A3D"];
type Said = { line: Line } | { you: string };
type Stage = "scene" | "yours" | "writing" | "judging" | "replying" | "done";

/** A character is a light, which swells as they talk. */
function Light({ name, role, hue, on }: { name: string; role: string; hue: string; on: boolean }) {
  return (
    <div className="pr-light" data-on={on || undefined} style={{ "--hue": hue } as CSSProperties}>
      <span className="pr-orb" aria-hidden="true"><i /><i /></span>
      <span className="min-w-0"><b>{name}</b><small>{role}</small></span>
    </div>
  );
}

export function Round({ turn, scene, talk, last, onDone, onNext, onCare }: {
  turn: Turn; scene: Scene; talk: TalkMode; last: boolean;
  onDone: (outcome: Outcome) => void; onNext: () => void; onCare: (message: string) => void;
}) {
  const lens = findLens(turn.lensId)!;
  const voice = useVoice(scene.people);
  const { perform, hush, listen, finish } = voice;
  const [stage, setStage] = useState<Stage>("scene");
  const [log, setLog] = useState<Said[]>([]);
  const [typing, setTyping] = useState(talk === "listen" || talk === "text");
  const [typed, setTyped] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [kept, setKept] = useState(false);
  const [result, setResult] = useState<Outcome | null>(null);
  const tries = useRef<{ said: string; reply: string }[]>([]);
  const helped = useRef(false);
  const alive = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const ask = scene.lines.at(-1)!.text;
  const silent = talk === "text";

  const add = useCallback((said: Said) => setLog((all) => [...all, said]), []);
  const openMicNow = useCallback(async () => {
    try { await listen(); } catch {
      if (!alive.current) return;
      setTyping(true);
      toast({ variant: "destructive", title: "No microphone", description: "You can type your answer. To talk, allow the microphone in your browser." });
    }
  }, [listen]);
  const yourTurn = useCallback(() => {
    setStage("yours");
    if (talk === "live" && !typing) void openMicNow();
  }, [openMicNow, talk, typing]);

  // ── The scene ──
  useEffect(() => {
    alive.current = true;
    setLog([]);
    if (silent) { setLog(scene.lines.map((line) => ({ line }))); setStage("yours"); }
    else void perform(scene.lines, (line) => add({ line })).then((finished) => { if (finished) yourTurn(); });
    return () => { alive.current = false; };
    // Only once, when the scene opens.
  }, [scene]);
  const skip = () => {
    hush();
    setLog(scene.lines.map((line) => ({ line })));
    yourTurn();
  };
  const again = () => { voice.hangUp(); void perform(scene.lines, () => {}); };

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [log, stage, choosing, result, typing, kept, voice.hearing]);

  // ── Your answer ──
  const send = async (text: string, givingUp = false) => {
    const said = text.trim();
    if (!said) return;
    hush();
    voice.hangUp();
    setStage("judging");
    setChoosing(false);
    add({ you: said });
    try {
      const d = await (await postJson("/api/prism/drill/answer", {
        ...turn, setting: scene.setting, lines: scene.lines.map(({ name, text: words }) => ({ name, text: words })),
        said, earlier: tries.current, last: givingUp || tries.current.length > 0 || helped.current,
      })).json() as Judged & { care?: string };
      if (!alive.current) return;
      if (d.care) { onCare(d.care); return; }
      tries.current.push({ said, reply: d.reply.text });
      const who = scene.people.find((p) => p.name === d.reply.who) ?? scene.people[1];
      const line: Line = { speakerId: who.id, name: who.name, action: "", style: d.reply.style, text: d.reply.text };
      const settle = () => {
        if (d.again) { setTyped(""); yourTurn(); return; }
        // Picking from four isn't the same as knowing.
        const score = helped.current ? Math.min(d.score, 60) : d.score;
        const outcome: Outcome = { ...turn, score, helped: helped.current, said: tries.current.map((t) => t.said).join("\n"), ask, right: d.right, missing: d.missing, best: d.best };
        setResult(outcome);
        setStage("done");
        onDone(outcome);
      };
      if (silent) { add({ line }); settle(); return; }
      setStage("replying");
      if (await perform([line], (l) => add({ line: l }))) settle();
      else if (alive.current) settle();
    } catch {
      // The reason is already in a toast. What was said goes back in the box.
      if (!alive.current) return;
      setLog((all) => all.slice(0, -1));
      setTyped(said);
      setTyping(true);
      setStage("yours");
    }
  };

  const doneTalking = async () => {
    setStage("writing");
    setKept(false);
    try {
      const text = await finish();
      if (!alive.current) return;
      if (!/[a-z0-9]/i.test(text)) {
        toast({ title: "Nothing was heard", description: "Try again, a little closer to the microphone." });
        setStage("yours");
        return;
      }
      await send(text);
    } catch {
      if (!alive.current) return;
      setKept(true);
      setStage("yours");
    }
  };

  const names = Object.fromEntries(scene.people.map((p, i) => [p.id, HUES[i]]));
  let controls: ReactNode = null;
  if (stage === "scene") controls = <button type="button" className="pr-quiet flex items-center gap-2" onClick={skip}><SkipForward className="h-[18px] w-[18px]" aria-hidden="true" />Skip to the question</button>;
  else if (stage === "writing" || stage === "judging") controls = <p className="pr-body pr-breathe py-4" role="status">{stage === "writing" ? "Writing down what you said" : "Thinking about your answer"}</p>;
  else if (stage === "yours") controls = (
    <>
      {choosing && scene.choices && (
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Which model is it?">
          {scene.choices.map((id) => { const l = findLens(id)!; return <button key={id} type="button" className="pr-chip pr-chip-big" onClick={() => { helped.current = true; void send(l.name); }}>{l.name}</button>; })}
        </div>
      )}
      {typing ? (
        <form className="flex w-full flex-col items-center gap-4" onSubmit={(e) => { e.preventDefault(); void send(typed); }}>
          <div className="pr-ask-line"><Write label="Your answer" autoFocus maxLength={3000} placeholder="Your answer" value={typed} onChange={(e) => setTyped(e.target.value)} onSend={() => void send(typed)} /></div>
          <Go type="submit" disabled={!typed.trim()}>Answer</Go>
        </form>
      ) : (
        <button type="button" ref={(el) => { voice.meter.current = el; }} className="pr-mic" data-on={voice.hearing || undefined} onClick={() => { if (voice.hearing || kept) void doneTalking(); else void openMicNow(); }}>
          {voice.hearing ? <><Check className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />Done</> : <><Mic className="h-6 w-6" aria-hidden="true" />{kept ? "Send it again" : "Answer"}</>}
        </button>
      )}
      {kept && <p className="pr-body" role="alert">What you said is kept, but it couldn't be written down yet.</p>}
      <div className="flex flex-wrap items-center justify-center">
        {voice.hearing && <button type="button" className="pr-tool" onClick={voice.startOver}><RotateCcw aria-hidden="true" />Start over</button>}
        <button type="button" className="pr-tool" onClick={() => { voice.hangUp(); setTyping(!typing); if (typing) void openMicNow(); }}>{typing ? <><Mic aria-hidden="true" />Talk</> : <><Keyboard aria-hidden="true" />Type</>}</button>
        {!silent && <button type="button" className="pr-tool" onClick={again}><Volume2 aria-hidden="true" />Hear it again</button>}
        {scene.choices && !choosing && <button type="button" className="pr-tool" onClick={() => setChoosing(true)}>Show four options</button>}
        <button type="button" className="pr-tool" onClick={() => void send("I don't know.", true)}>I don't know</button>
      </div>
    </>
  );

  return (
    <div className="pr-drill" tabIndex={-1}>
      <h1 className="sr-only">{lens && stage === "done" ? lens.name : "Listen, then answer"}</h1>
      <p className="pr-setting">{scene.setting}</p>
      <div className="pr-lights">{scene.people.map((p, i) => <Light key={p.id} name={p.name} role={p.role} hue={HUES[i]} on={voice.speaking === p.id} />)}</div>
      <ol className="pr-lines pr-talk" aria-live="polite">
        {log.map((said, i) => "you" in said
          ? <li key={i} data-side="you"><span className="sr-only">You: </span>{said.you}</li>
          : <li key={i} data-side={said.line.speakerId === "p1" ? 1 : 0} data-ask={said.line.text === ask || undefined} style={{ "--hue": names[said.line.speakerId] } as CSSProperties}><span className="sr-only">{said.line.name}: </span>{said.line.text}</li>)}
      </ol>
      {result && (
        <section className="pr-answer" style={{ "--hue": hueOf(lens) } as CSSProperties}>
          <p className="pr-kicker">{wordFor(result.score)}{result.helped && result.score >= 50 ? ", with some help" : ""}</p>
          <h2 className="pr-mover"><span>{lens.name}</span><b>{result.score}</b></h2>
          <p className="mt-3 text-xl font-medium leading-snug text-pretty">{lens.idea}</p>
          <dl className="mt-7 grid gap-6 text-[17px] leading-relaxed md:grid-cols-2">
            {result.right && <div><dt className="font-semibold">What you got right</dt><dd className="text-white/75">{result.right}</dd></div>}
            {result.missing && result.score < 95 && <div><dt className="font-semibold">What was missing</dt><dd className="text-white/75">{result.missing}</dd></div>}
            {result.best && <div className="md:col-span-2"><dt className="font-semibold">{result.score >= GOT ? "Another good answer" : "A good answer"}</dt><dd className="text-white/75">“{result.best}”</dd></div>}
          </dl>
          <div className="mt-9"><Go onClick={onNext}>{last ? "See how you did" : "Next scene"}</Go></div>
        </section>
      )}
      {controls && <div className="pr-dock">{controls}</div>}
      <div ref={end} className="h-px" />
    </div>
  );
}
