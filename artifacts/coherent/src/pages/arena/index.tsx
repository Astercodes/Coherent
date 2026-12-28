import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/api";
import "./arena.css";
import { ARENA_CATEGORIES, type ArenaCategory, type SubScenario } from "./data";
import { CustomScenarioBuilder } from "./custom";
import { SUBJECT_ROOM } from "./more-rooms";
import { ArenaLibrary } from "./library";
import { PastSessions, PastSessionScreen, useSavedSessions } from "./past";
import { repliesIn, SAVED_SESSIONS, saveSession, type SavedSession } from "./saved";
import { MixScreen } from "./mix/screen";
import type { MixItem } from "./mix/plan";
import { mixScene, mixSession, useMix } from "./mix/use-mix";
import { NewsScreen } from "./news/screen";
import type { EventRef } from "./news/types";
import { newsScene, useNews } from "./news/use-news";
import { MeetingSetupPanel } from "./meeting/setup";
import { agendaMissing, useMeetingPlan } from "./meeting/use-plan";
import { PitchSetupPanel } from "./pitch/setup";
import { notReady, pitchSetup, useMaterial } from "./pitch/use-material";
import { BriefingScreen, SubScenarioPanel } from "./scenes";
import { ScorePanel } from "./score";
import { sceneRequest, ServerSession } from "./server-session";
import { ArenaSession, type SessionProgress } from "./session";
import { subjectScene, useSubject } from "./subject/use-subject";
import { Transcript } from "./transcript";
import type { Opening, Phase, ScoreBreakdown, SessionConfig, SessionMessage } from "./types";
import { unlockAudio } from "./voice/context";
import { closeMic, openMic } from "./voice/mic";
import { saveChoices, savedChoices, type Choices } from "./voice/modes";

/** What a conversation needs while it is running, on top of what is saved. */
type Live = { server: ServerSession; opening: Opening | null; from: { messages: SessionMessage[]; elapsed: number; draft: string } };

const NEWS_ROOM = ARENA_CATEGORIES.find((c) => c.id === "news")!;

/** The scenario you describe yourself has its own agenda, under this name. */
const OWN = "own";

const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export default function Arena() {
  const [phase, setPhase] = useState<Phase>("library");
  const [selectedCategory, setSelectedCategory] = useState<ArenaCategory | null>(null);
  const [selectedSub, setSelectedSub] = useState<SubScenario | null>(null);
  /** The conversation you're in, or the last one you had. */
  const [current, setCurrent] = useState<SavedSession | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [choices, setChoices] = useState<Choices>(savedChoices);
  const [starting, setStarting] = useState(false);
  const material = useMaterial();
  const plan = useMeetingPlan();
  const subject = useSubject();
  /** The past session you're looking at, and the step you opened it from. */
  const [opened, setOpened] = useState<{ key: string; from: Phase } | null>(null);
  const saved = useSavedSessions();
  const mix = useMix(saved);
  /** The topic from the daily mix that you're on. */
  const [mixItem, setMixItem] = useState<MixItem | null>(null);
  const news = useNews();
  /** The event from the news that you're about to argue out, and what you've read about it. */
  const [event, setEvent] = useState<{ about: EventRef; briefing: string } | null>(null);
  const reviewed = saved.find((s) => s.key === opened?.key);
  const qc = useQueryClient();

  const choose = (next: Choices) => { setChoices(next); saveChoices(next); };

  const warned = useRef(false);
  const keep = useCallback(async (session: SavedSession) => {
    try {
      await saveSession(session);
      await qc.invalidateQueries({ queryKey: SAVED_SESSIONS });
    } catch {
      if (warned.current) return;
      warned.current = true;
      toast({ variant: "destructive", title: "This session won't be saved", description: "Your browser isn't letting Coherent keep anything. Private windows often don't." });
    }
  }, [qc]);

  // Sound and the microphone need the tap that brought you here. A refusal is handled inside.
  const openSound = () => {
    unlockAudio();
    if (choices.talk === "live") openMic().catch(() => {});
  };

  const startSession = async (arenaId: string, scene: Omit<SessionConfig, keyof Choices>, pressure = choices.pressure) => {
    openSound();
    setStarting(true);
    let entered = false;
    try {
      const config: SessionConfig = { ...scene, talk: choices.talk, ending: choices.ending, pressure };
      const response = await postJson("/api/arena/start", sceneRequest(config));
      const { sessionId, opening, maxExchanges, ...made } = await response.json() as
        Pick<SessionConfig, "arenaType" | "subScenario" | "scenarioContext" | "scene" | "participants"> & { sessionId: number; opening: Opening; maxExchanges: number };
      // The AI names its own kind of arena. A scenario you wrote inside one stays there.
      const played = { ...config, ...made, ...(arenaId !== "custom" && { arenaType: config.arenaType }) };
      const now = Date.now();
      setCurrent({ key: newKey(), arenaId, config: played, messages: [], maxExchanges, elapsed: 0, ended: false, scores: null, startedAt: now, updatedAt: now });
      setLive({ server: new ServerSession(sessionId, played), opening, from: { messages: [], elapsed: 0, draft: "" } });
      entered = true;
      setPhase("session");
    } catch { /* Already in a toast. */ } finally {
      setStarting(false);
      if (!entered) closeMic();
    }
  };

  const continueSession = (session: SavedSession) => {
    openSound();
    const config = { ...session.config, talk: choices.talk, ending: choices.ending };
    // If you left before they answered, what you said goes back in the box.
    const last = session.messages.at(-1);
    // Nobody answers while you present, so that part stays as it is.
    const unanswered = last?.role === "user" && (last.phase !== "pitch" || last.answering);
    setCurrent({ ...session, config });
    setLive({
      server: new ServerSession(null, config),
      opening: null,
      from: { messages: unanswered ? session.messages.slice(0, -1) : session.messages, elapsed: session.elapsed, draft: last && unanswered ? last.content : "" },
    });
    setPhase("session");
  };

  const latest = useRef(current);
  latest.current = current;
  const onProgress = useCallback(({ messages, elapsed, ended }: SessionProgress) => {
    const before = latest.current;
    // Nothing is worth keeping until you've said something.
    if (!before || !repliesIn(messages) || (messages.length <= before.messages.length && ended === before.ended)) return;
    const next = { ...before, messages, elapsed, ended, updatedAt: Date.now() };
    latest.current = next;
    setCurrent(next);
    void keep(next);
  }, [keep]);

  const finishWith = (session: SavedSession, scores: ScoreBreakdown) => {
    const next = { ...session, scores };
    void keep(next);
    return next;
  };

  const scoreSaved = async (session: SavedSession) => {
    const response = await new ServerSession(null, session.config).post("score", session.messages);
    const { scores } = await response.json() as { scores: ScoreBreakdown };
    finishWith(session, scores);
  };

  const reset = () => {
    // From the mix, you go back to what's left of it.
    // From the mix or the news, too: you go back to where you came from.
    const from = opened && opened.from !== phase ? opened.from : null;
    setPhase(mixItem || from === "mix" ? "mix" : event || from === "news" ? "news" : "library");
    setMixItem(null);
    setEvent(null);
    setSelectedCategory(null);
    setSelectedSub(null);
    setCurrent(null);
    setLive(null);
    setOpened(null);
  };

  const exit = () => {
    if (current?.messages.length) toast({ title: "Session saved", description: "Find it under Recent sessions, or in its arena, to carry on." });
    reset();
  };

  const openSaved = (session: SavedSession) => {
    setOpened({ key: session.key, from: phase });
    setPhase("review");
  };

  const { setFormat } = news;
  const openScene = useCallback((cat: ArenaCategory, sub: SubScenario) => {
    // The news needs a story before it needs a room.
    if (cat.id === "news") { setFormat(sub); setPhase("news"); return; }
    setSelectedCategory(cat);
    setSelectedSub(sub);
    setPhase("briefing");
  }, [setFormat]);

  // Every step starts at the top, with the keyboard inside it.
  const stepRef = useRef<HTMLDivElement>(null);
  const shownPhase = useRef(phase);
  useEffect(() => {
    if (shownPhase.current === phase) return;
    shownPhase.current = phase;
    stepRef.current?.closest("main")?.scrollTo(0, 0);
    stepRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const step = () => {
    if (phase === "session" && current && live) {
      const { config } = current;
      return (
        <>
          <header className="mb-3 flex items-center justify-between gap-4 md:mb-4">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold leading-tight tracking-tight md:text-3xl">{config.subScenario || config.arenaType}</h1>
              <p className="truncate text-sm first-letter:uppercase text-muted-foreground md:text-[15px]">{config.arenaType} · Stay in character. You are being evaluated.</p>
            </div>
            <button type="button" onClick={exit} aria-label="Exit Arena" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-card px-3.5 font-semibold transition-colors duration-200 hover:bg-muted md:px-5">
              <X className="h-5 w-5" /> <span className="hidden md:inline">Exit Arena</span>
            </button>
          </header>
          <ArenaSession
            {...live}
            config={config}
            maxExchanges={current.maxExchanges}
            onProgress={onProgress}
            onComplete={(scores) => { setCurrent(finishWith(latest.current ?? current, scores)); setPhase("score"); }}
          />
        </>
      );
    }

    if (phase === "score" && current?.scores) {
      return (
        <div className="space-y-4">
          <ScorePanel scores={current.scores} config={current.config} again={mixItem || opened?.from === "mix" ? "Back to Today's Mix" : event || opened?.from === "news" ? "Back to the news" : undefined} onRestart={reset} />
          <Transcript messages={current.messages} config={current.config} />
        </div>
      );
    }

    if (phase === "review" && reviewed && opened) {
      return (
        <PastSessionScreen
          key={reviewed.key}
          session={reviewed}
          backTo={opened.from === "subscenario" && selectedCategory ? selectedCategory.label : opened.from === "custom" ? (selectedCategory ? "Your own scenario" : "Design your scenario") : opened.from === "mix" ? "Today's Mix" : opened.from === "news" ? "World News" : "All rooms"}
          starting={starting}
          onBack={() => { setPhase(opened.from); setOpened(null); }}
          onContinue={() => continueSession(reviewed)}
          onScore={() => scoreSaved(reviewed)}
          onAgain={() => void startSession(reviewed.arenaId, reviewed.config, reviewed.config.pressure)}
        />
      );
    }

    if (phase === "briefing" && selectedSub && selectedCategory) {
      return (
        <BriefingScreen
          sub={selectedSub}
          category={selectedCategory}
          starting={starting}
          choices={choices}
          onChoose={choose}
          material={selectedCategory.id === "pitch" ? material : undefined}
          plan={selectedCategory.id === "meeting" ? plan : undefined}
          subject={selectedCategory.id === "subject" && !mixItem ? subject : undefined}
          event={event?.about.title}
          back={mixItem ? "Today's Mix" : event ? "Back to the event" : undefined}
          onBack={() => { setPhase(mixItem ? "mix" : event ? "news" : "subscenario"); setMixItem(null); setEvent(null); }}
          onStart={() => void startSession(mixItem ? "mix" : selectedCategory.id, {
            arenaType: selectedCategory.label,
            subScenario: selectedSub.label,
            scenarioContext: selectedSub.systemPromptHint,
            scene: selectedSub.scene,
            participants: selectedSub.participants,
            ...(selectedCategory.id === "pitch" && { pitch: pitchSetup(material.material) }),
            ...(selectedCategory.id === "meeting" && { meeting: plan.setupFor(selectedSub.id) }),
            ...(event && newsScene(selectedSub, event.about, event.briefing)),
            ...(selectedCategory.id === "subject" && (mixItem ? mixSession(mixItem) : subjectScene(subject, selectedSub))),
          })}
        />
      );
    }

    if (phase === "mix") {
      return (
        <MixScreen
          mix={mix}
          onBack={reset}
          onOwn={() => { subject.change({ topic: "", level: "new" }); setSelectedCategory(SUBJECT_ROOM); setSelectedSub(SUBJECT_ROOM.subScenarios[0]); setPhase("briefing"); }}
          onOpen={(item) => {
            const past = item.open ?? (item.done && saved.find((s) => s.scores && s.config.subject?.topic.toLowerCase() === item.topic.toLowerCase()));
            if (past) { openSaved(past); return; }
            setMixItem(item);
            setSelectedCategory(SUBJECT_ROOM);
            setSelectedSub(mixScene(item));
            setPhase("briefing");
          }}
        >
          <PastSessions title="Previous sessions" sessions={saved.filter((s) => s.arenaId === "mix")} onOpen={openSaved} />
        </MixScreen>
      );
    }

    if (phase === "news") {
      return (
        <NewsScreen
          news={news}
          room={NEWS_ROOM}
          onBack={() => { news.setFormat(null); reset(); setPhase("library"); }}
          onArgue={(format, about, briefing) => { news.setFormat(null); setEvent({ about, briefing }); setSelectedCategory(NEWS_ROOM); setSelectedSub(format); setPhase("briefing"); }}
          onOwn={(about, briefing) => { news.setFormat(null); setEvent({ about, briefing }); setSelectedCategory(NEWS_ROOM); setPhase("custom"); }}
        >
          <div className="pt-8 empty:hidden"><PastSessions title="What you've argued out" sessions={saved.filter((s) => s.arenaId === "news")} onOpen={openSaved} /></div>
        </NewsScreen>
      );
    }

    if (phase === "subscenario" && selectedCategory) {
      return (
        <SubScenarioPanel
          category={selectedCategory}
          saved={saved.filter((s) => s.arenaId === selectedCategory.id)}
          onOpenSaved={openSaved}
          onBack={() => { setPhase("library"); setSelectedCategory(null); }}
          onSelect={sub => { setSelectedSub(sub); setPhase("briefing"); }}
          onOwn={() => setPhase("custom")}
        />
      );
    }

    if (phase === "custom") {
      const room = selectedCategory ?? undefined;
      const pitching = room?.id === "pitch";
      const meeting = room?.id === "meeting";
      return (
        <CustomScenarioBuilder
          room={room}
          setup={pitching ? <PitchSetupPanel {...material} /> : meeting ? <MeetingSetupPanel plan={plan} scene={OWN} /> : undefined}
          waiting={pitching ? notReady(material.material) : meeting ? agendaMissing(plan.setupFor(OWN)) : null}
          saved={saved.filter((s) => s.arenaId === (room?.id ?? "custom"))}
          onOpenSaved={openSaved}
          starting={starting}
          choices={choices}
          onChoose={choose}
          onBack={() => { setPhase(event ? "news" : room ? "subscenario" : "library"); setEvent(null); }}
          onStart={cfg => void startSession(room?.id ?? "custom", {
            arenaType: room?.label ?? cfg.arenaType ?? "Custom",
            subScenario: event?.about.title ?? cfg.subScenario ?? "Custom",
            scenarioContext: cfg.scenarioContext ?? "",
            scene: cfg.scene ?? "office",
            participants: cfg.participants ?? [],
            customPrompt: room ? `${cfg.customPrompt} (This is practice for: ${room.label}.)` : cfg.customPrompt,
            ...(pitching && { pitch: pitchSetup(material.material) }),
            ...(meeting && { meeting: plan.setupFor(OWN) }),
            ...(event && { news: { title: event.about.title, day: event.about.day, briefing: event.briefing } }),
          })}
        />
      );
    }

    return (
      <div className="space-y-14">
        <ArenaLibrary
          saved={saved}
          onSelectCategory={cat => { if (cat.id === "news") { setPhase("news"); return; } setSelectedCategory(cat); setPhase("subscenario"); }}
          onSelectScene={openScene}
          onCustom={() => { setSelectedCategory(null); setPhase("custom"); }}
          mix={mix}
          onMix={() => setPhase("mix")}
          onSubject={(topic) => { subject.change({ topic }); setSelectedCategory(SUBJECT_ROOM); setPhase("subscenario"); }}
        />
        <PastSessions title="Recent sessions" sessions={saved} onOpen={openSaved} />
      </div>
    );
  };

  return (
    <div
      ref={stepRef}
      tabIndex={-1}
      className={phase === "session" ? "flex h-full min-h-[640px] flex-col outline-none" : "pb-12 outline-none"}
    >
      {step()}
    </div>
  );
}
