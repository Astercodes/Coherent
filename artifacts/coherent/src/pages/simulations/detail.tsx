import { useState, type CSSProperties } from "react";
import {
  useCreateSimulationSession, useGetSimulation,
  type NewSimulationSessionDifficulty, type NewSimulationSessionTone,
} from "@workspace/api-client-react";
import { ArrowRight, Clock, Loader2 } from "lucide-react";
import { useLocation, useParams } from "wouter";
import { BackButton, DifficultyMeter, FaceChoice } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryLook, counterpart, moodFor } from "./look";
import { Stage } from "./stage";

const TONES: { value: NewSimulationSessionTone; label: string; hint: string }[] = [
  { value: "casual", label: "Casual", hint: "Relaxed" },
  { value: "neutral", label: "Neutral", hint: "Professional" },
  { value: "formal", label: "Formal", hint: "Strict" },
];
const LEVELS: { value: NewSimulationSessionDifficulty; label: string; hint: string }[] = [
  { value: "beginner", label: "Beginner", hint: "Forgiving" },
  { value: "intermediate", label: "Intermediate", hint: "Standard" },
  { value: "advanced", label: "Advanced", hint: "Challenging" },
];

export default function SimulationDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const simId = id ? parseInt(id, 10) : 0;
  const { data: sim, isLoading } = useGetSimulation(simId);
  const createSession = useCreateSimulationSession();

  const [tone, setTone] = useState<NewSimulationSessionTone>("neutral");
  const [chosenDifficulty, setDifficulty] = useState<NewSimulationSessionDifficulty>();
  const difficulty = chosenDifficulty ?? sim?.difficulty ?? "intermediate";

  const handleStart = () => {
    createSession.mutate(
      { data: { simulationId: simId, tone, difficulty } },
      { onSuccess: (session) => setLocation(`/simulations/session/${session.id}`) },
    );
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-[7fr_5fr]" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-[640px] rounded-[2rem] bg-card" />
        <Skeleton className="h-[640px] rounded-[2rem] bg-card" />
      </div>
    );
  }

  if (!sim) return null;

  const { hue, label } = categoryLook(sim.category);
  const person = counterpart(sim.id, sim.category);
  const starting = createSession.isPending;

  return (
    <div className="grid gap-4 pb-8 lg:h-full lg:min-h-[640px] lg:grid-cols-[7fr_5fr] lg:pb-0" style={{ "--hue": hue } as CSSProperties}>
      <Stage hue={hue} {...person} emotion={moodFor(difficulty, tone)} difficulty={difficulty} gaze={starting ? [0, -1] : undefined} className="ar-flood h-[600px] [--clear:250px] rounded-[2rem] lg:h-auto">
        <div className="relative p-6 md:p-8">
          <BackButton onClick={() => setLocation("/simulations")}>All simulations</BackButton>
          <h1 className="mt-4 max-w-xl text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-5xl">{sim.title}</h1>
          <p className="mt-3 max-w-md text-lg font-semibold leading-snug text-pretty">{sim.description}</p>
        </div>
      </Stage>

      <section className="flex flex-col rounded-[2rem] bg-card p-5 md:p-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          <span>{label}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{sim.estimatedMinutes} min</span>
          <DifficultyMeter level={sim.difficulty} steps={3} />
        </div>
        <p className="mt-2 text-muted-foreground">Practises {sim.tags.join(", ")}</p>

        <div className="my-8 space-y-7 lg:my-auto lg:py-6">
          <FaceChoice<NewSimulationSessionTone> legend="Their tone" name="tone" value={tone} onChange={setTone} {...person} options={TONES.map((t) => ({ ...t, face: moodFor(difficulty, t.value) }))} />
          <FaceChoice<NewSimulationSessionDifficulty> legend="Difficulty" name="difficulty" value={difficulty} onChange={setDifficulty} {...person} options={LEVELS.map((l) => ({ ...l, face: moodFor(l.value, tone) }))} />
        </div>

        <button type="button" onClick={handleStart} disabled={starting} className="ar-enter group shrink-0">
          {starting
            ? <><Loader2 className="h-5 w-5 animate-spin" /> Starting…</>
            : <>Start the conversation <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></>}
        </button>
      </section>
    </div>
  );
}
