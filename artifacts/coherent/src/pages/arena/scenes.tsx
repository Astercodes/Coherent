import { useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, Clock, Loader2, MapPin, BarChart3, PencilLine } from "lucide-react";
import { Person, restingFace } from "@/components/practice/person";
import { BackButton, DifficultyMeter } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { DIFFICULTY_CONFIG, type ArenaCategory, type SubScenario } from "./data";
import { MeetingSetupPanel } from "./meeting/setup";
import { agendaMissing, type MeetingPlan } from "./meeting/use-plan";
import { NewsSetupPanel } from "./news/setup";
import type { NewsChoice } from "./news/use-news";
import { ModePicker } from "./modes-picker";
import { roomLook } from "./look";
import { PitchSetupPanel } from "./pitch/setup";
import { notReady, type MaterialControls } from "./pitch/use-material";
import { PastSessions } from "./past";
import { Room, sceneConfig } from "./room";
import type { SavedSession } from "./saved";
import { SubjectSetupPanel } from "./subject/setup";
import { topicMissing, type SubjectChoice } from "./subject/use-subject";
import type { Choices } from "./voice/modes";
import { VoiceSample } from "./voice/sample";

// ─── Sub-scenario panel ───────────────────────────────────────────────────────

export function SubScenarioPanel({ category, saved, onOpenSaved, onSelect, onOwn, onBack }: {
  category: ArenaCategory;
  /** Your past sessions in this arena. */
  saved: SavedSession[];
  onOpenSaved: (session: SavedSession) => void;
  onSelect: (sub: SubScenario) => void;
  /** To describe a scenario of your own in this arena. */
  onOwn: () => void;
  onBack: () => void;
}) {
  const { hue, icon: Icon } = roomLook(category.id);
  const [level, setLevel] = useState("all");
  const all = category.subScenarios;
  const levels = Object.keys(DIFFICULTY_CONFIG).filter((id) => all.some((s) => s.difficulty === id));
  const shown = all.filter((s) => level === "all" || s.difficulty === level);
  return (
    <div className="space-y-4" style={{ "--hue": hue } as CSSProperties}>
      <header className="ar-flood relative overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <Icon className="absolute -bottom-10 -right-6 h-56 w-56 opacity-15 md:h-80 md:w-80" strokeWidth={1.4} aria-hidden="true" />
        <div className="relative">
          <BackButton onClick={onBack}>All rooms</BackButton>
          <h1 className="mt-8 max-w-3xl text-4xl font-bold leading-[0.95] tracking-tight text-balance md:mt-14 md:text-7xl">{category.label}</h1>
          <p className="mt-4 max-w-xl text-lg font-semibold leading-snug text-pretty">{category.description}</p>
          {saved.length > 0 && (
            <a href="#past-sessions" onClick={(e) => { e.preventDefault(); document.getElementById("past-sessions")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0D0D0D] px-6 font-bold text-white">
              {saved.length} previous {saved.length === 1 ? "session" : "sessions"} <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      <div className="ar-groups" role="radiogroup" aria-label="Difficulty">
        {["all", ...levels].map((id) => (
          <button key={id} type="button" role="radio" aria-checked={level === id} onClick={() => setLevel(id)}>
            {id === "all" ? "All scenarios" : DIFFICULTY_CONFIG[id].label} <span>{id === "all" ? all.length : all.filter((s) => s.difficulty === id).length}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((sub, i) => (
          <button
            type="button"
            key={sub.id}
            onClick={() => onSelect(sub)}
            className="ar-scene ar-rise group flex flex-col overflow-hidden rounded-3xl bg-card text-left"
            style={{ "--i": Math.min(i, 8) + 2 } as CSSProperties}
          >
            <Room scene={sub.scene} participants={sub.participants} className="aspect-[16/9] w-full" />
            <span className="flex w-full flex-1 flex-col p-5 md:p-6">
              <span className="flex items-start justify-between gap-4">
                <span className="text-2xl font-bold leading-tight tracking-tight">{sub.label}</span>
                <DifficultyMeter level={sub.difficulty} className="mt-1.5" />
              </span>
              <span className="mt-2 text-[15px] leading-snug text-muted-foreground text-pretty">{sub.description}</span>
              <span className="mt-auto flex items-center gap-x-5 pt-5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{sceneConfig(sub.scene).label}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{sub.duration}</span>
                <ArrowRight className="ar-go ml-auto h-10 w-10 rounded-full p-2.5" aria-hidden="true" />
              </span>
            </span>
          </button>
        ))}
        {/* A subject drill is already about whatever you name. */}
        {category.id !== "subject" && <button type="button" onClick={onOwn} className="ar-scene group flex min-h-56 flex-col rounded-3xl bg-[var(--hue)] p-5 text-left text-[#0D0D0D] hover:!bg-white md:p-6">
          <PencilLine className="h-10 w-10" strokeWidth={1.9} aria-hidden="true" />
          <span className="mt-auto block pt-8 text-2xl font-bold leading-tight tracking-tight">Something else? Describe your own</span>
          <span className="mt-2 block text-[15px] font-semibold leading-snug text-pretty">Say what you're facing, and the Arena builds the room and the people in it.</span>
        </button>}
      </div>

      <div className="pt-8 empty:hidden"><PastSessions id="past-sessions" title="Previous sessions" sessions={saved} onOpen={onOpenSaved} /></div>
    </div>
  );
}

// ─── Briefing screen ──────────────────────────────────────────────────────────

export function BriefingScreen({ sub, category, onStart, onBack, starting, choices, onChoose, material, plan, subject, news, back = category.label }: {
  sub: SubScenario; category: ArenaCategory;
  onStart: () => void; onBack: () => void; starting: boolean;
  choices: Choices; onChoose: (choices: Choices) => void;
  /** What you bring, in the arenas where you bring something. */
  material?: MaterialControls;
  /** Your agenda, in the meetings arena. */
  plan?: MeetingPlan;
  /** What you want to talk about, in subject drills. */
  subject?: SubjectChoice;
  /** The news it's about, in World News. */
  news?: NewsChoice;
  /** Where the back button goes, when it isn't the arena. */
  back?: string;
}) {
  const { hue } = roomLook(category.id);
  const waiting = material ? notReady(material.material) : plan ? agendaMissing(plan.setupFor(sub.id)) : subject ? topicMissing(subject) : news?.waiting;
  const scene = sceneConfig(sub.scene);
  return (
    <div style={{ "--hue": hue } as CSSProperties}>
      <BackButton onClick={onBack} className="mb-3 text-muted-foreground hover:text-foreground">{back}</BackButton>

      <Room
        scene={sub.scene}
        participants={sub.participants}
        thinking={starting}
        names
        className={cn("ar-open h-[240px] rounded-[2rem] md:h-[300px]", starting && "ar-starting")}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{sub.label}</h1>
          <p className="mt-4 text-lg text-muted-foreground text-pretty">{sub.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
            <DifficultyMeter level={sub.difficulty} />
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{sub.duration}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{scene.label}</span>
            <span className="inline-flex items-center gap-1.5"><BarChart3 className="h-4 w-4" />6-dimension scoring</span>
          </div>
          {material && <div className="mt-8"><PitchSetupPanel {...material} /></div>}
          {plan && <div className="mt-8"><MeetingSetupPanel plan={plan} scene={sub.id} /></div>}
          {subject && <div className="mt-8"><SubjectSetupPanel subject={subject} scene={sub.id} /></div>}
          {news && <div className="mt-8"><NewsSetupPanel news={news} /></div>}
          <button type="button" onClick={onStart} disabled={starting || Boolean(waiting)} className="ar-enter group mt-8">
            {starting
              ? <><Loader2 className="h-5 w-5 animate-spin" /> Generating scenario…</>
              : waiting ? waiting
              : <>Enter Arena <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></>}
          </button>
          <ModePicker value={choices} onChange={onChoose} className="mt-10" />
        </div>

        <div>
          <h2 className="text-xl font-bold tracking-tight">Who you'll face</h2>
          <ul className="mt-3 divide-y divide-border">
            {sub.participants.map((p, i) => (
              <li key={p.id} className="ar-rise flex items-center gap-4 py-4" style={{ "--i": i + 3 } as CSSProperties}>
                <Person color={p.color} index={i} emotion={restingFace(p.personality)} className="h-14 w-14" />
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-tight">{p.name} <span className="ml-1 text-sm font-semibold capitalize text-muted-foreground">{p.role}</span></p>
                  <p className="mt-0.5 text-[15px] text-muted-foreground first-letter:uppercase">{p.personality}</p>
                </div>
                <VoiceSample participants={sub.participants} person={p} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
