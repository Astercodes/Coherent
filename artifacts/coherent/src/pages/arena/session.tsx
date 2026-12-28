import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUp, Check, Flag, Hand, Loader2, Mic, MicOff, RotateCcw, SkipForward, Trophy, Volume2, VolumeX } from "lucide-react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";
import { createAmbientSound, type AmbientHandle } from "./audio";
import { EMOTION_CONFIG, type EmotionState } from "./data";
import { Room, sceneConfig } from "./room";
import type { ServerSession } from "./server-session";
import type { Opening, ScoreBreakdown, SessionConfig, SessionMessage } from "./types";
import { AgendaBoard, boardOf } from "./meeting/board";
import { AskedAbout, askerOf, DeckStage, PitchClock } from "./pitch/stage";
import { Said } from "./transcript";
import { audioContext } from "./voice/context";
import { ENDINGS, saveChoices, TALK_MODES, type Ending, type TalkMode } from "./voice/modes";
import { useConversation, type Floor, type Stage } from "./voice/use-conversation";

const REACTIONS: EmotionState[] = ["engaged", "nodding", "skeptical", "confused", "impressed", "hostile"];

const NEWS_TIPS = [
  "Ask why now, and who gains",
  "Say what's fact and what's your view",
  "Give the other side its best case",
  "Ask what it's tied to",
  "Not covered? They'll look it up",
];

const TIPS = [
  "Be specific, not vague",
  "Acknowledge before rebutting",
  "Use data to persuade",
  "Stay composed under fire",
  "Mirror their energy level",
];

const LEARNING_TIPS = [
  "Say it back in your own words",
  "Guess before you give up",
  "Lost? Ask for an example",
  "Ask why, as often as you like",
  "Link it to something you know",
];

const SUBJECT_TIPS = [
  "Give an example for every idea",
  "Say why, not only what",
  "Not sure? Say which part",
  "Put terms into plain words",
  "Ask them things too",
];

const PITCH_TIPS = [
  "Say what you do in the first line",
  "One idea to a slide, one breath to an idea",
  "Answer first, then explain",
  "Not sure? Say so, and say how you'd find out",
  "End on what you're asking for",
];

// ─── Pressure bar ─────────────────────────────────────────────────────────────

function PressureBar({ elapsed, exchangeCount, maxExchanges }: {
  elapsed: number; exchangeCount: number; maxExchanges: number;
}) {
  const progress = Math.min(100, (exchangeCount / maxExchanges) * 100);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const color = progress < 40 ? "#22C55E" : progress < 70 ? "#FFC72C" : "#FF4D2E";
  const label = progress < 40 ? "Low pressure" : progress < 70 ? "Building pressure" : "High pressure";

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-card px-4 py-2 md:py-3 text-sm font-semibold md:px-5">
      <span className="w-10 shrink-0 text-base font-bold tabular-nums">{mins}:{String(secs).padStart(2, "0")}</span>
      <span className="flex flex-1 gap-1" aria-hidden="true">
        {Array.from({ length: maxExchanges }, (_, i) => (
          <span key={i} className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span className="block h-full origin-left rounded-full transition-[transform,background-color] duration-700" style={{ background: color, transform: `scaleX(${i < exchangeCount ? 1 : 0})` }} />
          </span>
        ))}
      </span>
      <span className="shrink-0">{label} <span className="ml-1 tabular-nums text-muted-foreground">{Math.min(exchangeCount, maxExchanges)}/{maxExchanges}</span></span>
    </div>
  );
}

// ─── Audio waveform bars ──────────────────────────────────────────────────────

function WaveformBars({ color }: { color: string }) {
  return (
    <span className="flex h-5 items-center gap-[3px]" aria-hidden="true">
      {[8, 14, 20, 11, 18, 13, 9].map((h, i) => (
        <span key={i} className="w-[3px] rounded-full" style={{ height: h, background: color, animation: "soundWave 0.5s ease-in-out infinite alternate", animationDelay: `${i * 0.07}s` }} />
      ))}
    </span>
  );
}

/** How far each bar of your voice rises, tallest in the middle. */
const LIFTS = [0.5, 0.8, 1.15, 0.9, 1.5, 1.9, 1.4, 2, 1.5, 1.8, 1.2, 1, 1.3, 0.8, 0.5];

function VoiceBars({ className }: { className?: string }) {
  return (
    <span className={cn("ar-voice", className)} aria-hidden="true">
      {LIFTS.map((lift, i) => <i key={i} style={{ "--lift": lift } as CSSProperties} />)}
    </span>
  );
}

function TalkModes({ value, onChange }: { value: TalkMode; onChange: (mode: TalkMode) => void }) {
  return (
    <div className="ar-modes" role="radiogroup" aria-label="How you talk">
      {TALK_MODES.map(({ id, label, short, icon: Icon }) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} aria-label={label} title={label} onClick={() => onChange(id)}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> {short}
        </button>
      ))}
    </div>
  );
}

/** Who decides that you've finished: you or a pause. */
function Endings({ value, onChange }: { value: Ending; onChange: (ending: Ending) => void }) {
  return (
    <div className="mt-2 flex items-center gap-3 pl-2">
      <span id="ar-ending" className="shrink-0 text-sm font-semibold text-muted-foreground">They answer</span>
      <div className="ar-modes ar-endings flex-1" role="radiogroup" aria-labelledby="ar-ending">
        {ENDINGS.map(({ id, label, about }) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} title={about} onClick={() => onChange(id)}>{label.replace("When", "when")}</button>
        ))}
      </div>
    </div>
  );
}

/** How long you've been talking, to show that nothing is cutting you short. */
function Talked({ paused }: { paused: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);
  return <span className="tabular-nums opacity-70">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>;
}

function statusText({ stage, talk, ending, muted, micOn, name, floor, kept, hand, room }: {
  stage: Stage; talk: TalkMode; ending: Ending; muted: boolean; micOn: boolean; name?: string; floor: Floor | null;
  kept: boolean; hand?: string; room: "thinking" | "following" | null;
}) {
  if (stage === "hearing") {
    if (kept) return "That didn't get through, but it's kept. Tap Done to try again.";
    if (hand) return `${hand} has a question, and will wait until you're done.`;
    if (talk === "live" && muted) return "Muted. What you've said is kept.";
    if (talk === "live" && ending === "pause") return floor === "yours" ? "You have the floor. Keep going, they're listening." : "Hearing you. A few seconds of silence sends it.";
    return "Take your time. Pause as long as you like.";
  }
  if (hand && stage === "waiting") return `${hand} has a question.`;
  if (floor === "yours" && stage === "waiting" && room) return room === "thinking" ? "They're taking that in. Go on when you like." : talk === "tap" ? "They're following. Tap the mic to go on, or take questions." : "They're following. Go on, or take questions.";
  if (floor === "yours" && stage === "waiting") {
    if (talk === "live") return muted ? "You're muted. Tap the mic to go on presenting." : micOn ? "You have the floor. Keep going, they're listening." : "Waiting for your microphone…";
    if (talk === "tap") return "You have the floor. Tap the mic and present.";
    return "You have the floor. Type what you'd say.";
  }
  if (stage === "transcribing") return "Got it…";
  if (stage === "thinking") return "They're taking that in…";
  if (stage === "speaking" && !name) return "About to speak…";
  if (talk === "live") {
    if (stage === "speaking") return muted ? `${name} is speaking` : `${name} is speaking. Talk to cut in.`;
    if (muted) return "You're muted. Tap the mic when you're ready.";
    return micOn ? "Your turn. Just talk." : "Waiting for your microphone…";
  }
  if (stage === "speaking") return `${name} is speaking`;
  return talk === "tap" ? "Your turn. Tap the mic, or type." : "Your turn.";
}

// ─── Session view ─────────────────────────────────────────────────────────────

/** How far a conversation has got. */
export type SessionProgress = { messages: SessionMessage[]; elapsed: number; ended: boolean };

export function ArenaSession({ server, config, opening, from, maxExchanges, onProgress, onComplete }: {
  server: ServerSession;
  config: SessionConfig;
  /** Null when you carry on from where you left it. */
  opening: Opening | null;
  from: { messages: SessionMessage[]; elapsed: number; draft: string };
  maxExchanges: number;
  onProgress: (progress: SessionProgress) => void;
  onComplete: (scores: ScoreBreakdown) => void;
}) {
  const [ending, setEnding] = useState<Ending>(config.ending ?? "me");
  const chat = useConversation({ server, config, opening, past: from.messages, talk: config.talk, ending });
  const { talk, stage, messages, speaker, muted, done, ended, unsent, clearUnsent, floor, hand, finishTurn } = chat;
  const { pitch, meeting } = config;
  const deck = pitch?.deck;
  const [input, setInput] = useState(from.draft);
  const [scoring, setScoring] = useState(false);
  const [elapsed, setElapsed] = useState(from.elapsed);
  const [ambientOn, setAmbientOn] = useState(true);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const ambient = useRef<AmbientHandle | null>(null);

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [done]);

  // Room sound. Text only means silence.
  const ambientPlaying = ambientOn && talk !== "text";
  useEffect(() => {
    try {
      ambient.current = createAmbientSound(audioContext(), config.scene);
    } catch { /* No audio here. */ }
    return () => { ambient.current?.close(); ambient.current = null; };
  }, [config.scene]);
  useEffect(() => {
    if (ambientPlaying) ambient.current?.start();
    else ambient.current?.stop();
  }, [ambientPlaying, config.scene]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, stage]);

  // A reply that couldn't be sent goes back in the box.
  useEffect(() => {
    if (!unsent) return;
    setInput((typed) => [typed.trim(), unsent].filter(Boolean).join(" "));
    clearUnsent();
  }, [unsent, clearUnsent]);

  // Kept after every turn, so leaving at any point loses nothing.
  const seconds = useRef(elapsed);
  seconds.current = elapsed;
  useEffect(() => {
    onProgress({ messages, ended: ended && done, elapsed: seconds.current });
  }, [messages, ended, done, onProgress]);

  const sendTyped = () => {
    if (!input.trim()) return;
    chat.say(input);
    setInput("");
  };

  const changeTalk = useCallback((mode: TalkMode) => {
    chat.changeTalk(mode);
    saveChoices({ talk: mode, ending, pressure: config.pressure });
  }, [chat.changeTalk, config.pressure, ending]);
  const changeEnding = (next: Ending) => {
    setEnding(next);
    saveChoices({ talk, ending: next, pressure: config.pressure });
  };

  const handleScore = async () => {
    setScoring(true);
    try {
      const r = await server.post("score", messages);
      const data = (await r.json()) as { scores: ScoreBreakdown };
      onComplete(data.scores);
    } catch { /* Already in a toast. */ } finally { setScoring(false); }
  };

  // The arrow keys turn the slides, unless you're typing.
  const { goToSlide } = chat;
  const slideNow = useRef(chat.slide);
  slideNow.current = chat.slide;
  useEffect(() => {
    if (!deck) return undefined;
    const turn = (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (!step || (e.target instanceof HTMLTextAreaElement && e.target.value) || (e.target instanceof HTMLElement && e.target.closest('[role="radiogroup"]'))) return;
      e.preventDefault();
      goToSlide(slideNow.current + step);
    };
    window.addEventListener("keydown", turn);
    return () => window.removeEventListener("keydown", turn);
  }, [deck, goToSlide]);

  // Enter says that you've finished, unless something else has the keyboard.
  const hearing = stage === "hearing";
  useEffect(() => {
    if (!hearing) return undefined;
    const finish = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || (e.target instanceof HTMLElement && e.target.closest("button, a, textarea, input"))) return;
      e.preventDefault();
      finishTurn();
    };
    window.addEventListener("keydown", finish);
    return () => window.removeEventListener("keydown", finish);
  }, [hearing, finishTurn]);

  const asker = deck && floor !== "yours" ? askerOf(messages, chat.slide) : null;
  const replies = messages.filter((m) => m.role === "user").length;
  const busy = stage === "thinking" || stage === "transcribing";
  const speaking = config.participants.find((p) => p.id === speaker);
  const scene = sceneConfig(config.scene);
  const micLabel = talk === "live" ? (muted ? "Unmute" : "Mute") : "Speak your reply";
  const minutes = meeting?.minutes ?? pitch?.minutes;
  const timeUp = Boolean(minutes) && chat.presented >= Math.round(minutes! * 60);
  const asking = hand?.lines[0]?.name.split(" ")[0];
  const status = chat.checking && stage === "thinking" ? "Checking the latest reports…"
    : timeUp && meeting && stage === "waiting" ? "Time's up. Wrap it up: what was decided, who does what?"
    : timeUp && floor === "yours" && hearing && !chat.kept ? "Time's up. Finish your point, then tap Done."
    : statusText({ stage, talk, ending, muted, micOn: chat.micOn, name: speaking?.name, floor, kept: chat.kept, hand: asking, room: chat.room });

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] xl:grid-rows-1 xl:gap-4">
      {/* ── The room ── */}
      <div className="flex min-h-0 flex-col gap-3">
        {deck && <DeckStage deck={deck} slide={chat.slide} onTurn={goToSlide} />}
        <Room
          scene={config.scene}
          participants={config.participants}
          emotions={chat.emotions}
          speakingId={stage === "speaking" ? speaker : null}
          pulsingId={speaker ?? hand?.lines[0]?.speakerId ?? chat.pulsingId}
          floating={chat.floating}
          thinking={stage === "thinking"}
          names
          className={cn("ar-open shrink-0 rounded-3xl", deck ? "ar-audience h-28 md:h-44 xl:h-auto xl:min-h-32 xl:flex-1" : meeting ? "h-36 md:h-64 xl:h-auto xl:min-h-56 xl:flex-1" : "h-48 md:h-72 xl:h-auto xl:min-h-64 xl:flex-1")}
        >
          <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
            {asker ? <AskedAbout asker={asker} participants={config.participants} /> : <p className={cn("items-center gap-2 rounded-full bg-[#0D0D0D]/70 px-3 text-sm font-semibold text-white min-h-9", deck ? "hidden sm:inline-flex" : "inline-flex")} title={scene.ambientLabel}>
              <span className="h-2 w-2 animate-pulse rounded-full bg-primary" /> {scene.label}
            </p>}
            {talk !== "text" && (
              <button
                type="button"
                onClick={() => setAmbientOn((v) => !v)}
                aria-pressed={ambientOn}
                className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors duration-200", ambientOn ? "bg-white text-[#0D0D0D]" : "bg-[#0D0D0D]/70 text-white/80")}
              >
                {ambientOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />} <span className={cn(deck && "sr-only sm:not-sr-only")}>Room sound</span>
              </button>
            )}
          </div>
        </Room>

        {pitch
          ? <PitchClock seconds={chat.presented} minutes={pitch.minutes} questions={floor === "open"} asked={messages.filter((m) => m.role === "user" && m.phase === "questions").length} />
          : meeting ? <PitchClock seconds={chat.presented} minutes={meeting.minutes} doing="In session" />
          : <PressureBar elapsed={elapsed} exchangeCount={replies} maxExchanges={maxExchanges} />}

        {meeting && <AgendaBoard board={boardOf(messages, meeting)} config={config} messages={messages} busy={busy || done || stage === "hearing"} onSay={chat.say} />}

        <div className={cn("hidden shrink-0 grid-cols-[auto_1fr] gap-8 rounded-2xl bg-card p-5", !deck && !meeting && "xl:grid")}>
          <div>
            <h2 className="font-bold">Read the room</h2>
            <ul className="mt-3 grid grid-cols-3 gap-x-4 gap-y-3">
              {REACTIONS.map((em) => (
                <li key={em} className="flex flex-col items-center gap-1 text-[13px] font-medium text-muted-foreground">
                  <Person color="#FFC72C" emotion={em} className="h-9 w-9" />
                  {EMOTION_CONFIG[em].label}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-bold">Tips</h2>
            <ul className="mt-3 space-y-1.5 text-[15px] leading-snug text-muted-foreground">
              {(pitch ? PITCH_TIPS : config.subject ? (["learn", "review"].includes(config.subject.way) ? LEARNING_TIPS : SUBJECT_TIPS) : config.news ? NEWS_TIPS : TIPS).map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* ── The conversation ── */}
      <div className="flex min-h-[360px] flex-col overflow-hidden rounded-3xl bg-card xl:min-h-0">
        {!done && (
          <div className="border-b border-border p-2.5 md:p-3">
            <TalkModes value={talk} onChange={changeTalk} />
            {talk === "live" && <Endings value={ending} onChange={changeEnding} />}
          </div>
        )}
        <div ref={transcriptRef} className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6" aria-live="polite">
          {messages.map((m, i) => (
            <Said key={i} message={m} config={config} speaking={m.role === "line" && speaker === m.line.speakerId && i === messages.length - 1} />
          ))}

          {stage === "thinking" && (
            <div className="flex items-center gap-1 pl-1" aria-hidden="true">
              {config.participants.slice(0, 5).map((p, j) => (
                <span key={p.id} className="ar-casting" style={{ "--i": j } as CSSProperties}>
                  <Person color={p.color} index={j} className="h-8 w-8" />
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── Input area ── */}
        <div className="border-t border-border p-3 md:p-4">
          {done ? (
            <>
              <p className="px-1 pb-3 font-semibold" role="status">That's the end of the scene. See how you did.</p>
              <button type="button" className="ar-enter" onClick={() => void handleScore()} disabled={scoring}>
                {scoring
                  ? <><Loader2 className="h-5 w-5 animate-spin" /> Scoring…</>
                  : <><Trophy className="h-5 w-5" /> Get score</>}
              </button>
            </>
          ) : (
            <>
              <div className="flex min-h-10 items-center justify-between gap-3 px-1 pb-2">
                <p className="flex min-w-0 items-center gap-3 text-sm font-semibold leading-snug md:text-[15px]" role="status">
                  {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-secondary" aria-hidden="true" /> : speaking && stage === "speaking" ? <WaveformBars color={speaking.color} /> : null}
                  {status}
                </p>
                {speaking && stage === "speaking" ? (
                  <button type="button" onClick={chat.skip} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-bold transition-colors hover:bg-[#343434]">
                    <SkipForward className="h-4 w-4" aria-hidden="true" /> Skip
                  </button>
                ) : hand && !hearing && !busy ? (
                  <button type="button" onClick={chat.letThemAsk} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-white">
                    <Hand className="h-4 w-4" aria-hidden="true" /> Let {asking} ask
                  </button>
                ) : floor === "yours" && (replies > 0 || hearing) && !busy ? (
                  <button type="button" onClick={() => void chat.openFloor()} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-white">
                    <Hand className="h-4 w-4" aria-hidden="true" /> Take questions
                  </button>
                ) : replies > 0 && !busy && stage !== "hearing" ? (
                  <button type="button" onClick={chat.finish} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-bold transition-colors hover:bg-[#343434]">
                    <Flag className="h-4 w-4" aria-hidden="true" /> Finish
                  </button>
                ) : null}
              </div>

              <div ref={(el) => { chat.meter.current = el; }} className="ar-voice-area">
                {(talk === "live" || (talk === "tap" && stage === "hearing")) && (
                  <VoiceBars className={cn("mb-3 transition-colors", stage === "hearing" ? "text-primary" : "text-muted-foreground/50")} />
                )}
                {hearing && (
                  <div className={cn("ar-talk", input.trim() && "mb-3")}>
                    {talk === "live" && (
                      <button type="button" onClick={() => void chat.tapMic()} aria-label={micLabel} title={micLabel} className={cn("ar-mic", muted ? "ar-mic-off" : "ar-mic-on")}>
                        {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                      </button>
                    )}
                    <button type="button" onClick={chat.startOver} aria-label="Start over" title="Forget what you just said and start over" className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-bold transition-colors hover:bg-[#343434] sm:px-5">
                      <RotateCcw className="h-5 w-5" aria-hidden="true" /> <span className="hidden sm:inline">Start over</span>
                    </button>
                    <button type="button" onClick={() => { finishTurn(input.trim()); setInput(""); }} className="ar-done">
                      <Check className="h-6 w-6 shrink-0" strokeWidth={3} aria-hidden="true" />
                      <span className="truncate">{hand ? `Let ${asking} ask` : "Done"}</span>
                      {!hand && <Talked paused={(talk === "live" && muted) || chat.kept} />}
                    </button>
                  </div>
                )}
                {(!hearing || input.trim()) && <div className="flex items-end gap-3">
                  {(talk === "live" || talk === "tap") && !hearing && (
                    <button
                      type="button"
                      onClick={() => void chat.tapMic()}
                      disabled={busy || (talk === "live" && !chat.micOn)}
                      aria-label={micLabel}
                      title={micLabel}
                      className={cn("ar-mic", talk === "live" && !muted && "ar-mic-on", talk === "live" && muted && "ar-mic-off")}
                    >
                      {talk === "live" && muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                    </button>
                  )}
                  <div className="flex min-w-0 flex-1 items-end rounded-[1.75rem] bg-background p-1.5 ring-1 ring-border transition-shadow focus-within:ring-2 focus-within:ring-secondary">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) sendTyped(); }
                      }}
                      aria-label="Your reply"
                      placeholder={talk === "live" || talk === "tap" ? "Or type your reply…" : "Type your reply…"}
                      className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-4 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
                      rows={1}
                    />
                    <button
                      type="button"
                      onClick={sendTyped}
                      disabled={!input.trim() || busy}
                      aria-label="Send"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-[#0D0D0D] transition-[background-color,color,transform] duration-200 enabled:hover:scale-105 disabled:bg-muted disabled:text-muted-foreground"
                    >
                      <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
