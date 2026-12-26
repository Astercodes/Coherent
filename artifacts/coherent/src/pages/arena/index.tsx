import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import "./arena.css";
import type { ArenaCategory, Participant, SubScenario } from "./data";
import { CustomScenarioBuilder } from "./custom";
import { ArenaLibrary, RecentSessions } from "./library";
import { BriefingScreen, SubScenarioPanel } from "./scenes";
import { ScorePanel } from "./score";
import { ArenaSession } from "./session";
import type { Opening, PastSession, Phase, ScoreBreakdown, SessionConfig } from "./types";
import { unlockAudio } from "./voice/context";
import { closeMic, openMic } from "./voice/mic";
import { saveChoices, savedChoices, type Choices } from "./voice/modes";

export default function Arena() {
  const [phase, setPhase] = useState<Phase>("library");
  const [selectedCategory, setSelectedCategory] = useState<ArenaCategory | null>(null);
  const [selectedSub, setSelectedSub] = useState<SubScenario | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionConfig, setSessionConfig] = useState<SessionConfig | null>(null);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [maxExchanges, setMaxExchanges] = useState(12);
  const [choices, setChoices] = useState<Choices>(savedChoices);
  const [scores, setScores] = useState<ScoreBreakdown | null>(null);
  const [starting, setStarting] = useState(false);
  const qc = useQueryClient();

  const { data: pastSessions = [] } = useQuery<PastSession[]>({
    queryKey: ["arena-sessions"],
    queryFn: async () => { const r = await apiFetch("/api/arena/sessions"); return r.json() as Promise<PastSession[]>; },
  });

  const choose = (next: Choices) => { setChoices(next); saveChoices(next); };

  const startSession = async (scene: Omit<SessionConfig, keyof Choices>) => {
    const config: SessionConfig = { ...scene, ...choices };
    // Sound and the microphone need the tap that brought you here. A refusal is handled inside.
    unlockAudio();
    if (choices.talk === "live") openMic().catch(() => {});
    setStarting(true);
    let entered = false;
    try {
      const body: Record<string, unknown> = {
        arenaType: config.arenaType,
        subScenario: config.subScenario,
        scenarioContext: config.scenarioContext,
        scene: config.scene,
        participants: config.participants,
        pressure: config.pressure,
      };
      if (config.customPrompt) body.customPrompt = config.customPrompt;

      const r = await apiFetch("/api/arena/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        const data = await r.json() as { sessionId: number; opening: Opening; maxExchanges: number; scene?: string; participants?: Participant[] };
        setSessionId(data.sessionId);
        const finalConfig: SessionConfig = {
          ...config,
          scene: data.scene ?? config.scene,
          participants: data.participants ?? config.participants,
        };
        setSessionConfig(finalConfig);
        setOpening(data.opening);
        setMaxExchanges(data.maxExchanges);
        entered = true;
        setPhase("session");
        void qc.invalidateQueries({ queryKey: ["arena-sessions"] });
      }
    } finally {
      setStarting(false);
      if (!entered) closeMic();
    }
  };

  const reset = () => {
    setPhase("library");
    setSelectedCategory(null);
    setSelectedSub(null);
    setSessionId(null);
    setSessionConfig(null);
    setOpening(null);
    setScores(null);
  };

  const openScene = useCallback((cat: ArenaCategory, sub: SubScenario) => {
    setSelectedCategory(cat);
    setSelectedSub(sub);
    setPhase("briefing");
  }, []);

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
    if (phase === "session" && sessionId && sessionConfig && opening) {
      return (
        <>
          <header className="mb-3 flex items-center justify-between gap-4 md:mb-4">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold leading-tight tracking-tight md:text-3xl">{sessionConfig.subScenario || sessionConfig.arenaType}</h1>
              <p className="truncate text-sm first-letter:uppercase text-muted-foreground md:text-[15px]">{sessionConfig.arenaType} · Stay in character. You are being evaluated.</p>
            </div>
            <button type="button" onClick={reset} aria-label="Exit Arena" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-card px-3.5 font-semibold transition-colors duration-200 hover:bg-muted md:px-5">
              <X className="h-5 w-5" /> <span className="hidden md:inline">Exit Arena</span>
            </button>
          </header>
          <ArenaSession
            sessionId={sessionId}
            config={sessionConfig}
            opening={opening}
            maxExchanges={maxExchanges}
            onComplete={s => { setScores(s); setPhase("score"); }}
          />
        </>
      );
    }

    if (phase === "score" && scores && sessionConfig) {
      return <ScorePanel scores={scores} config={sessionConfig} onRestart={reset} />;
    }

    if (phase === "briefing" && selectedSub && selectedCategory) {
      return (
        <BriefingScreen
          sub={selectedSub}
          category={selectedCategory}
          starting={starting}
          choices={choices}
          onChoose={choose}
          onBack={() => setPhase("subscenario")}
          onStart={() => void startSession({
            arenaType: selectedCategory.label,
            subScenario: selectedSub.label,
            scenarioContext: selectedSub.systemPromptHint,
            scene: selectedSub.scene,
            participants: selectedSub.participants,
          })}
        />
      );
    }

    if (phase === "subscenario" && selectedCategory) {
      return (
        <SubScenarioPanel
          category={selectedCategory}
          onBack={() => { setPhase("library"); setSelectedCategory(null); }}
          onSelect={sub => { setSelectedSub(sub); setPhase("briefing"); }}
        />
      );
    }

    if (phase === "custom") {
      return (
        <CustomScenarioBuilder
          starting={starting}
          choices={choices}
          onChoose={choose}
          onBack={() => setPhase("library")}
          onStart={cfg => void startSession({
            arenaType: cfg.arenaType ?? "Custom",
            subScenario: cfg.subScenario ?? "Custom",
            scenarioContext: cfg.scenarioContext ?? "",
            scene: cfg.scene ?? "office",
            participants: cfg.participants ?? [],
            customPrompt: cfg.customPrompt,
          })}
        />
      );
    }

    return (
      <div className="space-y-14">
        <ArenaLibrary
          onSelectCategory={cat => { setSelectedCategory(cat); setPhase("subscenario"); }}
          onSelectScene={openScene}
          onCustom={() => setPhase("custom")}
        />
        {pastSessions.length > 0 && <RecentSessions sessions={pastSessions} />}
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
