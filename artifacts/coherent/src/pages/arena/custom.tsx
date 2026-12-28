import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { ArenaCategory, EmotionState } from "./data";
import { Person } from "@/components/practice/person";
import { BackButton } from "@/components/practice/ui";
import { ModePicker } from "./modes-picker";
import { PastSessions } from "./past";
import type { SavedSession } from "./saved";
import type { SessionConfig } from "./types";
import { roomLook } from "./look";
import type { Choices } from "./voice/modes";

const EXAMPLES = [
  "I want to practice a keynote speech at a major tech conference",
  "I need to prepare for a board meeting with frustrated investors",
  "Simulate a media interview where I'm defending a controversial decision",
  "I want to practice negotiating a partnership deal with a reluctant partner",
  "Help me prepare for a difficult conversation telling my team about layoffs",
  "Simulate a panel discussion on AI ethics where I'm challenged by experts",
];

const PROMISES = [
  { color: "#FFC72C", emotion: "engaged", label: "AI-matched environment", desc: "Scene, setting, and participants chosen for your scenario" },
  { color: "#FF4D2E", emotion: "skeptical", label: "Realistic characters", desc: "Named participants with distinct personalities and agendas" },
  { color: "#3DDC9F", emotion: "impressed", label: "Full scoring", desc: "6-dimension performance analysis after the session" },
] as const;

/** Faces trying on expressions while the AI casts the room. */
function Casting() {
  const cast: [string, EmotionState][] = [["#FF4D2E", "hostile"], ["#FFC72C", "skeptical"], ["#FFFFFF", "engaged"], ["#8B5CF6", "confused"], ["#3DDC9F", "impressed"]];
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0D0D0D]/95 p-6 text-center" role="status">
      <div className="flex gap-2 md:gap-4" aria-hidden="true">
        {cast.map(([color, emotion], i) => (
          <span key={color} className="ar-casting" style={{ "--i": i } as CSSProperties}>
            <Person color={color} index={i} emotion={emotion} className="h-14 w-14 md:h-24 md:w-24" />
          </span>
        ))}
      </div>
      <p className="mt-10 text-3xl font-bold tracking-tight md:text-5xl">Generating your scenario…</p>
      <p className="mt-3 text-lg text-muted-foreground">Creating environment, participants, and pressure</p>
    </div>
  );
}

export function CustomScenarioBuilder({ room, setup, waiting, saved, onOpenSaved, onStart, onBack, starting, choices, onChoose }: {
  /** The arena it belongs to. Without one, it can be about anything. */
  room?: ArenaCategory;
  /** What this arena lets you bring, such as slides or an agenda. */
  setup?: ReactNode;
  /** Why you can't walk in yet. */
  waiting?: string | null;
  saved: SavedSession[];
  onOpenSaved: (session: SavedSession) => void;
  onStart: (config: Partial<SessionConfig> & { customPrompt: string }) => void;
  onBack: () => void;
  starting: boolean;
  choices: Choices;
  onChoose: (choices: Choices) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const examples = room ? room.subScenarios.slice(-6).map((s) => `${s.label}. ${s.description}`) : EXAMPLES;

  return (
    <div className="space-y-4" style={{ "--hue": room ? roomLook(room.id).hue : "#FFC72C" } as CSSProperties}>
      <section className="ar-flood rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <BackButton onClick={onBack}>{room?.label ?? "All rooms"}</BackButton>
        <div className="mt-8 grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
          <div>
            <h1 className="text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{room ? "Describe your own scenario" : "Design your scenario"}</h1>
            <p className="mt-4 text-lg font-semibold leading-snug text-pretty">
              {room ? `Anything that belongs in ${room.label}: who you'll face, what they want and what makes it hard.` : "Describe any communication challenge."} The Arena generates a matching environment, participants, and pressure.
            </p>
          </div>
          <div>
            <textarea
              aria-label="Your scenario"
              placeholder={room ? "Who are you talking to? What do you want from them, and what might go wrong?" : "Describe your scenario in detail… e.g. 'I want to practice pitching my startup to skeptical investors at a Demo Day event. There are 5 VCs in the room, one of whom is known for being brutally direct.'"}
              className="block min-h-48 w-full resize-none rounded-3xl bg-white p-5 text-lg font-medium leading-snug outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[#0D0D0D] md:p-6"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <button
              type="button"
              className="group mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#0D0D0D] px-6 text-lg font-bold text-white transition-opacity disabled:opacity-45"
              disabled={!prompt.trim() || starting || Boolean(waiting)}
              onClick={() => onStart({ customPrompt: prompt, arenaType: "custom", subScenario: "Custom", scenarioContext: "", scene: "office", participants: [] })}
            >
              {waiting || "Generate & enter Arena"} <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
            </button>
          </div>
        </div>
      </section>

      {setup && <section className="max-w-3xl px-1 py-4">{setup}</section>}

      <section className="rounded-3xl bg-card p-5 md:p-8">
        <ModePicker value={choices} onChange={onChoose} className="lg:grid lg:grid-cols-2 lg:gap-10 lg:space-y-0" />
      </section>

      <section className="rounded-3xl bg-card p-5 md:p-8">
        <h2 className="text-xl font-bold tracking-tight">Try an example</h2>
        <div className="mt-3 grid gap-x-10 md:grid-cols-2">
          {examples.map((ex) => (
            <button
              type="button"
              key={ex}
              onClick={() => { setPrompt(ex); }}
              aria-pressed={prompt === ex}
              className="group flex min-h-14 items-center justify-between gap-4 border-t border-border py-3 text-left font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground aria-pressed:text-secondary"
            >
              {ex}
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <ul className="grid gap-6 px-1 pt-4 md:grid-cols-3">
        {PROMISES.map(({ color, emotion, label, desc }, i) => (
          <li key={label} className="flex items-start gap-4">
            <Person color={color} index={i} emotion={emotion} className="h-14 w-14" />
            <div>
              <p className="font-bold">{label}</p>
              <p className="mt-0.5 text-[15px] text-muted-foreground text-pretty">{desc}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="pt-8 empty:hidden"><PastSessions title={room ? `Previous sessions in ${room.label}` : "Previous sessions"} sessions={saved} onOpen={onOpenSaved} /></div>

      {starting && <Casting />}
    </div>
  );
}
