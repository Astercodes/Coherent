import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUp, Mic, Play, Square, Trash2 } from "lucide-react";
import { Person } from "@/components/practice/person";
import { BackButton } from "@/components/practice/ui";
import { Do, Field, Point, Score, useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { hush, speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { Stage } from "@/pages/simulations/stage";
import type { FullModel } from "../data";
import { portrait, roomHue, toneFace } from "../look";
import { SCENES, canListen, usePartner, useVoice, type Partner } from "./partner";

type Comparison = { similarityScore?: number; strengths?: string[]; gaps?: string[]; topMatchingTrait?: string; topImprovementArea?: string; advice?: string };

/** Your own writing next to how they would do it. */
function Compare({ model }: { model: FullModel }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);
  const [busy, run] = useBusy();
  const compare = () => run(async () => { setResult(null); setResult(await (await postJson(`/api/models/${model.slug}/compare`, { userText: text })).json() as Comparison); });
  return (
    <section className="grid gap-6 overflow-hidden rounded-[2rem] bg-[var(--hue)] p-5 text-[#0D0D0D] md:p-8 lg:grid-cols-2 lg:gap-8">
      <div className="flex flex-col">
        <h2 className="text-4xl font-bold leading-none tracking-tight">How close are you?</h2>
        <p className="mt-3 text-lg font-semibold leading-snug">Paste something you wrote. See how much of {model.name} is in it, and what to borrow next.</p>
        <Field label="Something you wrote" rows={7} className="mt-5 flex-1 text-lg!" placeholder="An email, an opening, an answer you gave" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3"><Do busy={busy} busyLabel="Comparing…" disabled={!text.trim()} onClick={compare}>Compare it</Do></div>
      </div>
      {result ? (
        <Score value={result.similarityScore}>
          {result.topMatchingTrait && <Point title="Most like them">{result.topMatchingTrait}</Point>}
          {!!result.strengths?.length && <Point title="What you share"><ul className="list-disc space-y-1 pl-5">{result.strengths.map((s) => <li key={s}>{s}</li>)}</ul></Point>}
          {!!result.gaps?.length && <Point title="What's missing"><ul className="list-disc space-y-1 pl-5">{result.gaps.map((s) => <li key={s}>{s}</li>)}</ul></Point>}
          {result.topImprovementArea && <Point title="Work on">{result.topImprovementArea}</Point>}
          {result.advice && <p className="rounded-2xl bg-[var(--hue)] p-4 font-bold">{result.advice}</p>}
        </Score>
      ) : (
        <div className="hidden items-end justify-center gap-[6%] lg:-mb-8 lg:flex" aria-hidden="true">
          <Person bust color="#FFFFFF" index={2} emotion={busy ? "skeptical" : "engaged"} className="w-[36%]" style={{ "--gx": 0.9 } as CSSProperties} />
          <Person bust {...portrait(model)} emotion={toneFace(model.toneProfile?.primary, "engaged")} className="w-[36%]" style={{ "--gx": -0.9 } as CSSProperties} />
        </div>
      )}
    </section>
  );
}

function Bars() {
  return <span className="md-bars" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span>;
}

function Talk({ model, partner }: { model: FullModel; partner: Partner }) {
  const { scene, lines, thinking, speaking, listening, heard, failed } = partner;
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }); }, [lines, thinking, heard]);
  const who = portrait(model);
  const send = () => { if (!draft.trim() || thinking) return; partner.say(draft); setDraft(""); };
  const mine = "ar-say-me ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-primary px-5 py-3 text-[17px] font-semibold leading-snug text-[#0D0D0D]";
  const turns = lines.filter((l) => l.role === "user").length;

  return (
    <div className="grid gap-3 lg:h-[min(44rem,calc(100dvh-10rem))] lg:grid-cols-[5fr_7fr] lg:gap-4">
      <Stage
        hue={roomHue(model.category)} {...who} difficulty="intermediate" speaking={speaking} gaze={thinking ? [0.2, -1] : undefined}
        emotion={listening ? "nodding" : thinking ? "skeptical" : toneFace(model.toneProfile?.primary, "engaged")}
        className="ar-open h-56 rounded-[2rem] [--at:74%] lg:h-auto lg:[--at:50%] lg:[--clear:190px]"
      >
        <div className="relative flex h-full flex-col p-5 lg:p-7">
          <BackButton onClick={partner.end} className="-mt-2 w-fit">End</BackButton>
          <h2 className="mt-1 max-w-[48%] text-2xl font-bold leading-none tracking-tight text-balance lg:max-w-none lg:text-4xl">{scene?.label}</h2>
          <p className="mt-2 max-w-[45%] font-semibold leading-snug lg:max-w-none">With {model.name}{turns > 0 && `, turn ${turns}`}</p>
        </div>
      </Stage>
      <div className="flex min-h-[28rem] flex-col overflow-hidden rounded-[2rem] bg-card lg:min-h-0">
        <div ref={scroller} className="flex-1 space-y-5 overflow-y-auto p-4 max-lg:max-h-[55dvh] md:p-6" aria-live="polite">
          {lines.map((l) => l.role === "user" ? <p key={l.id} className={mine}>{l.text}</p> : (
            <div key={l.id} className="ar-say flex items-end gap-3 pr-[8%]"><Person {...who} emotion="engaged" className="h-10 w-10" /><p className="w-fit whitespace-pre-wrap break-words rounded-3xl rounded-bl-md bg-muted px-5 py-3 text-[17px] leading-relaxed">{l.text}</p></div>
          ))}
          {heard && <p className={mine}>{heard}</p>}
          {thinking && <div className="flex items-end gap-3" role="status"><Person {...who} emotion="skeptical" className="h-10 w-10" /><div className="sm-think flex min-h-12 items-center gap-1.5 rounded-3xl rounded-bl-md bg-muted px-5">{[0, 1, 2].map((i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}<span className="sr-only">Thinking</span></div></div>}
          {failed && !thinking && <button type="button" onClick={partner.retry} className="md-room bg-white! text-[#0D0D0D]">Ask for a reply again</button>}
        </div>
        <div className="flex items-end gap-3 border-t border-border p-3 md:p-4">
          {canListen() && (
            <button type="button" disabled={thinking} onClick={listening ? partner.stopListening : speaking ? partner.stopSpeaking : partner.listen} aria-label={listening ? "Stop and send" : speaking ? "Stop them talking" : "Speak your turn"} className={cn("ar-mic h-16! w-16!", listening && "ar-mic-on animate-pulse")} style={{ "--level": 0.4 } as CSSProperties}>
              {listening ? <Bars /> : speaking ? <Square className="h-6 w-6" fill="currentColor" /> : <Mic className="h-7 w-7" />}
            </button>
          )}
          <div className="flex min-h-16 min-w-0 flex-1 items-center rounded-[2rem] bg-background p-2 ring-1 ring-border focus-within:ring-2 focus-within:ring-secondary">
            <textarea
              aria-label="Your turn" rows={1} disabled={listening} value={draft} onChange={(e) => setDraft(e.target.value)}
              placeholder={listening ? "Listening…" : canListen() ? "Tap the mic, or type" : "Type your turn"}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-4 py-2.5 text-base leading-6 outline-none placeholder:text-white/70"
            />
            <button type="button" onClick={send} disabled={!draft.trim() || thinking} aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-[#0D0D0D] transition-colors disabled:bg-muted disabled:text-white/60"><ArrowUp className="h-5 w-5" strokeWidth={2.5} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Practice({ model }: { model: FullModel }) {
  const { voices, name, choose, voice } = useVoice(model);
  const partner = usePartner(model, voice);
  const hue = { "--hue": roomHue(model.category) } as CSSProperties;
  useEffect(() => hush, []);
  if (partner.scene) return <div style={hue}><Talk model={model} partner={partner} /></div>;

  return (
    <div className="space-y-3 lg:space-y-4" style={hue}>
      <section>
        <div className="px-2 pb-5 pt-3">
          <h2 className="text-4xl font-bold leading-none tracking-tight">Talk to them</h2>
          <p className="mt-3 max-w-2xl text-lg font-medium leading-snug text-white/85">An AI partner speaks in the style of {model.name}. They open, you answer out loud or by typing.</p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 lg:gap-3">
          {SCENES.map((s, i) => (
            <li key={s.id} className="ar-rise grid" style={{ "--i": i } as CSSProperties}>
              <button type="button" className="md-say lg:min-h-48 lg:flex-col lg:justify-between" onClick={() => partner.start(s)}>
                <s.icon className="h-8 w-8 lg:h-11 lg:w-11" strokeWidth={1.75} aria-hidden="true" />
                <span><span className="block text-xl font-bold leading-tight tracking-tight">{s.label}</span><span className="mt-1 block font-medium leading-snug">{s.teaser}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className={cn("grid gap-3 lg:gap-4", partner.sessions.length > 0 && "lg:grid-cols-2")}>
        {partner.sessions.length > 0 && (
          <section className="rounded-[2rem] bg-card p-6">
            <h3 className="text-xl font-bold tracking-tight">Carry on with</h3>
            <ul className="mt-2 divide-y divide-white/10">
              {partner.sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-2 py-1.5">
                  <button type="button" onClick={() => partner.resume(s)} className="min-h-12 min-w-0 flex-1 rounded-xl text-left hover:underline"><span className="block font-bold">{s.scenarioLabel}</span><span className="block text-[15px] font-medium text-white/75">{s.messages.length} {s.messages.length === 1 ? "line" : "lines"}, {new Date(s.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span></button>
                  <button type="button" onClick={() => partner.forget(s.id)} aria-label={`Delete the ${s.scenarioLabel} session`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-muted"><Trash2 className="h-5 w-5" /></button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {voices.length > 0 && (
          <section className="self-start rounded-[2rem] bg-card p-6">
            <h3 className="text-xl font-bold tracking-tight">Their voice</h3>
            <div className="mt-3 flex gap-2">
              <select aria-label="Voice" value={name} onChange={(e) => choose(e.target.value)} className="min-h-12 min-w-0 flex-1 rounded-full border-r-[1rem] border-transparent bg-muted pl-5 font-bold">
                <option value="">Pick one for me</option>
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name}, {v.lang}</option>)}
              </select>
              <button type="button" onClick={() => speak("Hello, I'm ready to practice with you.", { rate: 0.95, voice })} className="md-room min-h-12 bg-white! text-[#0D0D0D] hover:bg-secondary!"><Play className="h-4 w-4" fill="currentColor" aria-hidden="true" /> Hear it</button>
            </div>
          </section>
        )}
      </div>
      <Compare model={model} />
    </div>
  );
}
