import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Person, restingFace } from "@/components/practice/person";
import { ARENA_CATEGORIES, ROOM_COUNT, ROOM_GROUPS, type ArenaCategory, type Participant, type SubScenario } from "./data";
import { House } from "./house";
import { roomLook } from "./look";
import { mixPeople, mixToday } from "./mix/screen";
import type { DailyMix } from "./mix/use-mix";
import type { SavedSession } from "./saved";

const SCENES = ARENA_CATEGORIES.flatMap((category) => category.subScenarios.map((sub) => ({ category, sub })));

/** Every third scene has a seat: about four from each arena. */
const SEATED = SCENES.filter((_, i) => i % 3 === 0);

const says = (words: string, search: string) => words.toLowerCase().includes(search.trim().toLowerCase());
const roomMatches = (c: ArenaCategory, search: string) => says(`${c.label} ${c.description}`, search);
const sceneMatches = (s: SubScenario, search: string) => says(`${s.label} ${s.description} ${s.systemPromptHint}`, search);
const FOUND_AT_FIRST = 12;

// ─── Hero ─────────────────────────────────────────────────────────────────────

/** The seats in the house are scenes. The spotlight wanders until someone points at a seat. */
function SceneFinder({ search, onOpen }: { search: string; onOpen: (category: ArenaCategory, sub: SubScenario) => void }) {
  const [at, setAt] = useState(13);
  const [held, setHeld] = useState(false);
  const { category, sub } = SEATED[at];

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((i) => (i + 37) % SEATED.length), 3600);
    return () => clearInterval(t);
  }, [held]);

  const seats = useMemo(() => SEATED.map((scene, i) => ({
    key: scene.sub.id,
    fill: i === at ? "#FFFFFF" : "#0D0D0D",
    className: i === at ? "ar-dot-on" : (search === "" || roomMatches(scene.category, search) || sceneMatches(scene.sub, search)) ? (search ? "ar-dot-match" : "ar-dot-wave") : "ar-dot-off",
    onHover: () => { setHeld(true); setAt(i); },
    // A tap first shows the scene. With a mouse, hovering already has.
    onPick: () => (i === at ? onOpen(scene.category, scene.sub) : setAt(i)),
  })), [at, search, onOpen]);

  return (
    <div className="mx-auto w-full max-w-2xl" onPointerLeave={(e) => { if (e.pointerType === "mouse") setHeld(false); }}>
      <House rows={6} seats={seats}>
        <button type="button" onClick={() => onOpen(category, sub)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} className="group flex w-full flex-col items-center rounded-2xl px-1 pb-1 text-[#0D0D0D]">
          <span key={sub.id} className="ar-rise flex w-full flex-col items-center">
            <span className="flex justify-center -space-x-1.5">
              {sub.participants.slice(0, 5).map((p, i) => (
                <Person key={p.id} color={["#FFFFFF", "#FFC72C"][i % 2]} index={i} emotion={restingFace(p.personality)} className="h-7 w-7 md:h-10 md:w-10" />
              ))}
            </span>
            <span className="mt-1.5 text-[15px] font-bold leading-tight text-balance md:text-xl">{sub.label}</span>
            <span className="hidden items-center gap-1 text-sm font-semibold md:inline-flex">
              Take a seat <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </span>
        </button>
      </House>
    </div>
  );
}

function Hero({ search, onSearch, onOpen }: {
  search: string; onSearch: (value: string) => void; onOpen: (category: ArenaCategory, sub: SubScenario) => void;
}) {
  return (
    <header className="relative overflow-hidden rounded-[2rem] bg-primary text-[#0D0D0D]">
      <div className="grid gap-8 p-6 md:p-10 xl:grid-cols-[5fr_7fr] xl:items-end xl:gap-6 xl:pr-8">
        <div className="flex flex-col xl:h-full xl:justify-between">
          <h1 className="ar-title font-bold tracking-tight">Arena</h1>
          <div className="mt-5 xl:mt-10">
            <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
              {ROOM_COUNT} rooms and {SCENES.length} scenarios with people who push back: panels, courtrooms, investor pitches. Talk to them out loud, hear them answer, and get scored on six skills.
            </p>
            <div className="relative mt-6 max-w-md">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search arenas and scenarios"
                placeholder={`Search ${SCENES.length} scenarios`}
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                className="h-14 w-full rounded-full bg-white pl-13 pr-14 text-base font-semibold text-[#0D0D0D] outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[#0D0D0D]"
              />
              {search && (
                <button type="button" onClick={() => onSearch("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/10">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
        <SceneFinder search={search} onOpen={onOpen} />
      </div>
    </header>
  );
}

// ─── Rooms ────────────────────────────────────────────────────────────────────

function RoomTile({ category, index, saved, onClick, note, people }: {
  category: ArenaCategory; index: number; saved: number; onClick: () => void;
  /** For an arena without fixed scenes: what it offers, and who is in it. */
  note?: string; people?: Participant[];
}) {
  const { hue, icon: Icon } = roomLook(category.id);
  const scenes = category.subScenarios;
  return (
    <button
      type="button"
      onClick={onClick}
      className="ar-tile ar-rise group flex flex-col rounded-3xl bg-card text-left"
      style={{ "--hue": hue, "--i": index % 12 } as CSSProperties}
    >
      <span className="relative flex w-full items-start justify-between p-4 pb-0 md:p-5 md:pb-0">
        <Icon className="ar-tile-icon h-8 w-8" strokeWidth={1.9} aria-hidden="true" />
        <span className="text-sm font-semibold opacity-70">{note ?? `${scenes.length} scenarios`}{saved > 0 && ` · ${saved} saved`}</span>
      </span>
      <span className="relative mt-4 block px-4 md:px-5">
        <span className="block text-lg font-bold leading-tight tracking-tight text-balance md:text-xl">{category.label}</span>
        <span className="mt-1.5 line-clamp-3 text-sm leading-snug opacity-75">{category.description}</span>
      </span>
      <span className="ar-peek" aria-hidden="true">
        {(people ?? scenes[0]?.participants)?.slice(0, 4).map((p, i) => (
          <Person key={p.id} bust color={p.color} index={i} emotion={restingFace(p.personality)} style={{ transitionDelay: `${i * 45}ms` }} />
        ))}
      </span>
    </button>
  );
}

/** Scenes that match a search, whichever arena they're in. */
function FoundScenes({ search, onOpen }: { search: string; onOpen: (category: ArenaCategory, sub: SubScenario) => void }) {
  const [all, setAll] = useState(false);
  const found = SCENES.filter(({ sub }) => sceneMatches(sub, search));
  if (!found.length) return null;
  return (
    <section>
      <h2 className="px-1 pt-4 text-2xl font-bold tracking-tight">{found.length} {found.length === 1 ? "scenario" : "scenarios"}</h2>
      <ul className="mt-3 grid gap-2 lg:grid-cols-2">
        {(all ? found : found.slice(0, FOUND_AT_FIRST)).map(({ category, sub }) => {
          const { hue, icon: Icon } = roomLook(category.id);
          return (
            <li key={sub.id}>
              <button type="button" onClick={() => onOpen(category, sub)} className="ar-scene group flex h-full w-full items-center gap-4 rounded-3xl bg-card p-4 text-left" style={{ "--hue": hue } as CSSProperties}>
                <Icon className="h-7 w-7 shrink-0 text-[var(--hue)]" strokeWidth={1.9} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-tight tracking-tight">{sub.label}</span>
                  <span className="mt-1 block text-sm leading-snug text-muted-foreground">{sub.description}</span>
                  <span className="mt-1.5 block text-sm font-semibold text-[var(--hue)]">{category.label}</span>
                </span>
                <ArrowRight className="ar-go h-10 w-10 shrink-0 rounded-full p-2.5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {!all && found.length > FOUND_AT_FIRST && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-12 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">Show all {found.length}</button>
      )}
    </section>
  );
}

function CustomBanner({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ar-custom group relative block w-full overflow-hidden rounded-[2rem] bg-secondary p-6 text-left text-[#0D0D0D] md:p-10">
      <span className="relative z-10 block max-w-xl">
        <span className="block text-sm font-bold">Most powerful</span>
        <span className="mt-2 block text-3xl font-bold leading-none tracking-tight md:text-5xl">Custom Scenario Generator</span>
        <span className="mt-4 block text-lg font-semibold leading-snug text-pretty">
          Describe any scenario in plain English. AI generates the full environment, characters, and pressure.
        </span>
        <span className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0D0D0D] px-6 text-base font-bold text-white">
          Build my scenario <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </span>
      <span className="ar-crowd" aria-hidden="true">
        {["#FF4D2E", "#FFFFFF", "#8B5CF6", "#0EA36F", "#3B82F6"].map((color, i) => (
          <Person key={color} bust color={color} index={i} emotion={(["engaged", "skeptical", "impressed", "hostile", "confused"] as const)[i]} />
        ))}
      </span>
    </button>
  );
}

export function ArenaLibrary({ saved, onSelectCategory, onSelectScene, onCustom, onSubject, mix, onMix }: {
  saved: SavedSession[];
  onSelectCategory: (cat: ArenaCategory) => void;
  onSelectScene: (cat: ArenaCategory, sub: SubScenario) => void;
  onCustom: () => void;
  /** Drill what they searched for. */
  onSubject: (topic: string) => void;
  mix: DailyMix;
  onMix: () => void;
}) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const shown = search ? null : ROOM_GROUPS.find((g) => g.id === group);
  const regularArenas = ARENA_CATEGORIES.filter((c) => c.id !== "custom" && (search ? roomMatches(c, search) : !shown || shown.rooms.includes(c.id)));
  const nothing = regularArenas.length === 0 && !SCENES.some(({ sub }) => sceneMatches(sub, search));

  return (
    <div className="space-y-4">
      <Hero search={search} onSearch={setSearch} onOpen={onSelectScene} />

      {!search && (
        <div className="ar-groups" role="radiogroup" aria-label="Kind of room">
          {[{ id: "all", label: "All", rooms: { length: ROOM_COUNT } }, ...ROOM_GROUPS].map(({ id, label, rooms }) => (
            <button key={id} type="button" role="radio" aria-checked={group === id} onClick={() => setGroup(id)}>{label} <span>{rooms.length}</span></button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {regularArenas.map((cat, i) => <RoomTile key={cat.id} category={cat} index={i} saved={saved.filter((s) => s.arenaId === cat.id).length} {...(cat.id === "mix" ? { note: mixToday(mix), people: mixPeople, onClick: onMix } : { onClick: () => onSelectCategory(cat), ...(cat.id === "news" && { note: "New every day" }) })} />)}
      </div>

      {search && <FoundScenes key={search} search={search} onOpen={onSelectScene} />}

      {nothing && (
        <div className="flex flex-col items-center py-14 text-center">
          <Person color="#FFC72C" emotion="confused" className="h-20 w-20" />
          <p className="mt-5 text-xl font-bold">No scenarios match "{search}"</p>
          <p className="mt-1 text-muted-foreground">If it's something you want to talk about or learn, make it a subject drill. If it's a situation, describe it below.</p>
          <button type="button" onClick={() => onSubject(search.trim())} className="mt-5 inline-flex min-h-12 max-w-full items-center gap-2 rounded-full bg-secondary px-6 font-bold text-[#0D0D0D]"><span className="truncate">Drill “{search.trim()}”</span> <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>
          <button type="button" onClick={() => setSearch("")} className="mt-2 min-h-11 font-semibold text-primary hover:underline">Clear search</button>
        </div>
      )}

      {(!search || nothing) && <CustomBanner onClick={onCustom} />}
    </div>
  );
}
