import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useCompleteMission, useGetMission, type Mission, type MissionCompletionOutcome, type MissionResult } from "@workspace/api-client-react";
import { ArrowRight, Check, Clock, Loader2 } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { BackButton, DifficultyMeter, FaceChoice, useCountUp } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { LEVEL, OUTCOMES, missionHue } from "./look";
import { ScoreTarget, Target } from "./target";
import "./missions.css";

function Result({ mission, result }: { mission: Mission; result: MissionResult }) {
  const { score, feedback, patternsUsed } = result;
  const shown = useCountUp(score);
  const ref = useRef<HTMLDivElement>(null);

  // The form was long, so bring the score into view, with the keyboard on it.
  useEffect(() => {
    ref.current?.closest("main")?.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={ref} tabIndex={-1} className="space-y-4 pb-12 outline-none" style={{ "--hue": missionHue(mission.category) } as CSSProperties}>
      <header className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D]">
        <div className="grid gap-10 p-6 md:p-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-lg font-bold">Mission logged</p>
            <h1 className="mt-2 text-3xl font-bold leading-none tracking-tight text-balance md:text-5xl">{mission.title}</h1>
            <p className="mt-8 flex items-baseline gap-3 md:mt-12" aria-label={`Score: ${score} out of 100`}>
              <span className="text-[8rem] font-bold leading-[0.8] tracking-[-0.06em] tabular-nums md:text-[11rem]">{shown}</span>
              <span className="text-lg font-bold">out of 100</span>
            </p>
          </div>
          <ScoreTarget score={score} seed={mission.id} className="mx-auto w-full max-w-[26rem]" />
        </div>
      </header>

      <section className="rounded-[2rem] bg-card p-6 md:p-10">
        <h2 className="text-lg font-bold">Coach feedback</h2>
        <p className="mt-3 max-w-3xl text-xl font-semibold leading-snug text-pretty md:text-2xl">{feedback}</p>
        {patternsUsed.length > 0 && (
          <>
            <h2 className="mt-8 text-lg font-bold">Patterns you used</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {patternsUsed.map((p) => <li key={p} className="rounded-full bg-secondary px-4 py-2 text-sm font-bold text-[#0D0D0D]">{p}</li>)}
            </ul>
          </>
        )}
      </section>

      <Link href="/missions" className="ar-enter group px-8 sm:w-fit!">
        Pick another mission <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
      </Link>
    </div>
  );
}

export default function MissionDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const missionId = id ? parseInt(id, 10) : 0;
  const { data: mission, isLoading } = useGetMission(missionId);
  const completeMission = useCompleteMission();

  const [outcome, setOutcome] = useState<MissionCompletionOutcome>("successful");
  const [whatHappened, setWhatHappened] = useState("");
  const [whatYouSaid, setWhatYouSaid] = useState("");
  const [reflection, setReflection] = useState("");

  const handleSubmit = () => {
    if (!missionId) return;
    completeMission.mutate({ id: missionId, data: { outcome, whatHappened, whatYouSaid, reflection } });
  };

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-96 rounded-[2rem] bg-card" />
        <Skeleton className="h-64 rounded-[2rem] bg-card" />
      </div>
    );
  }

  if (!mission) return null;
  if (completeMission.data) return <Result mission={mission} result={completeMission.data} />;

  const scoring = completeMission.isPending;

  return (
    <div className="space-y-4 pb-12" style={{ "--hue": missionHue(mission.category) } as CSSProperties}>
      <header className="ms-poster ar-flood relative overflow-hidden rounded-[2rem] text-[#0D0D0D]">
        <Target
          level={LEVEL[mission.difficulty] ?? 1}
          done={Boolean(mission.completedAt)}
          className="absolute -bottom-24 -right-20 h-72 w-72 md:-bottom-20 md:-right-10 md:h-[27rem] md:w-[27rem]"
        />
        <div className="relative p-6 pb-44 md:p-10">
          <BackButton onClick={() => setLocation("/missions")}>All missions</BackButton>
          <h1 className="mt-8 max-w-2xl text-[2.75rem] font-bold leading-[0.92] tracking-tight text-balance md:mt-14 md:text-7xl">{mission.title.replace(/-/g, "\u2060-\u2060")}</h1>
          <p className="mt-5 max-w-md text-lg font-semibold leading-snug text-pretty">{mission.description}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
            <span className="capitalize">{mission.category}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{mission.estimatedMinutes} min</span>
            <DifficultyMeter level={mission.difficulty} steps={3} plain />
            {mission.completedAt && <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />Done</span>}
          </p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-lg font-bold">Objectives</h2>
          <ul className="mt-4 divide-y divide-border">
            {mission.objectives.map((objective, i) => (
              <li key={objective} className="ar-rise flex items-center gap-4 py-4 text-xl font-bold leading-tight tracking-tight md:text-2xl" style={{ "--i": i + 5 } as CSSProperties}>
                <Target level={1} className="h-9 w-9 shrink-0" />
                {objective}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-lg font-bold">Patterns to try</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {mission.recommendedPatterns.map((pattern) => (
              <li key={pattern} className="rounded-full bg-secondary px-5 py-2.5 font-bold text-[#0D0D0D]">{pattern}</li>
            ))}
          </ul>
        </section>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        className="grid gap-8 rounded-[2rem] bg-card p-6 md:p-8 lg:grid-cols-[5fr_7fr] lg:gap-12 lg:p-10"
      >
        <div className="flex flex-col">
          <h2 className="text-4xl font-bold leading-[0.95] tracking-tight md:text-5xl">How did it go?</h2>
          <p className="mt-4 text-lg leading-snug text-muted-foreground text-pretty">
            Once you have done it for real, write down what happened. You get a score and one thing to change.
          </p>
          <FaceChoice<MissionCompletionOutcome>
            legend="Outcome"
            name="outcome"
            value={outcome}
            onChange={setOutcome}
            color={missionHue(mission.category)}
            index={missionId}
            options={[...OUTCOMES]}
            className="mt-8"
          />
        </div>

        <div className="space-y-6">
          <div>
            <label htmlFor="happened" className="text-lg font-bold">What happened?</label>
            <textarea id="happened" required className="ms-field mt-3" placeholder="Describe the context and how the situation unfolded" value={whatHappened} onChange={(e) => setWhatHappened(e.target.value)} />
          </div>
          <div>
            <label htmlFor="said" className="text-lg font-bold">What did you say?</label>
            <textarea id="said" required className="ms-field ms-said mt-3" placeholder="Try to remember your exact phrasing" value={whatYouSaid} onChange={(e) => setWhatYouSaid(e.target.value)} />
          </div>
          <div>
            <label htmlFor="reflection" className="text-lg font-bold">Reflection <span className="font-medium text-muted-foreground">(optional)</span></label>
            <textarea id="reflection" className="ms-field mt-3" placeholder="What worked well? What would you do differently next time?" value={reflection} onChange={(e) => setReflection(e.target.value)} />
          </div>
          <button type="submit" className="ar-enter" disabled={scoring || !whatHappened || !whatYouSaid}>
            {scoring ? <><Loader2 className="h-5 w-5 animate-spin" /> Scoring…</> : "Submit report"}
          </button>
        </div>
      </form>
    </div>
  );
}
