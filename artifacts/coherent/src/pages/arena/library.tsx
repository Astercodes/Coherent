import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Person, restingFace } from "@/components/practice/person";
import { scoreColor } from "@/components/practice/ui";
import { ARENA_CATEGORIES, type ArenaCategory, type SubScenario } from "./data";
import { House } from "./house";
import { roomLook } from "./look";
import type { PastSession } from "./types";

const SCENES = ARENA_CATEGORIES.flatMap((category) => category.subScenarios.map((sub) => ({ category, sub })));

const matches = (c: ArenaCategory, search: string) =>
  search === "" ||
  c.label.toLowerCase().includes(search.toLowerCase()) ||
  c.description.toLowerCase().includes(search.toLowerCase());

// ─── Hero ─────────────────────────────────────────────────────────────────────

/** Every seat in the house is one of the scenes. The spotlight wanders until someone points at a seat. */
function SceneFinder({ search, onOpen }: { search: string; onOpen: (category: ArenaCategory, sub: SubScenario) => void }) {
  const [at, setAt] = useState(13);
  const [held, setHeld] = useState(false);
  const { category, sub } = SCENES[at];

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((i) => (i + 37) % SCENES.length), 3600);
    return () => clearInterval(t);
  }, [held]);

  const seats = useMemo(() => SCENES.map((scene, i) => ({
    key: scene.sub.id,
    fill: i === at ? "#FFFFFF" : "#0D0D0D",
    className: i === at ? "ar-dot-on" : matches(scene.category, search) ? (search ? "ar-dot-match" : "ar-dot-wave") : "ar-dot-off",
    onHover: () => { setHeld(true); setAt(i); },
    // A tap first shows the scene. With a mouse, hovering already has.
    onPick: () => (i === at ? onOpen(scene.category, scene.sub) : setAt(i)),
  })), [at, search, onOpen]);

  return (
    <div className="mx-auto w-full max-w-2xl" onPointerLeave={(e) => { if (e.pointerType === "mouse") setHeld(false); }}>
      <House rows={4} seats={seats}>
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
              25 rooms with people who push back: panels, courtrooms, investor pitches. Talk to them out loud, hear them answer, and get scored on six skills.
            </p>
            <div className="relative mt-6 max-w-md">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search arenas"
                placeholder="Search 25 arenas"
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

function RoomTile({ category, index, onClick }: { category: ArenaCategory; index: number; onClick: () => void }) {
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
        <span className="text-sm font-semibold opacity-70">{scenes.length} scenes</span>
      </span>
      <span className="relative mt-4 block px-4 md:px-5">
        <span className="block text-lg font-bold leading-tight tracking-tight text-balance md:text-xl">{category.label}</span>
        <span className="mt-1.5 line-clamp-3 text-sm leading-snug opacity-75">{category.description}</span>
      </span>
      <span className="ar-peek" aria-hidden="true">
        {scenes[0]?.participants.slice(0, 4).map((p, i) => (
          <Person key={p.id} bust color={p.color} index={i} emotion={restingFace(p.personality)} style={{ transitionDelay: `${i * 45}ms` }} />
        ))}
      </span>
    </button>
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

export function ArenaLibrary({ onSelectCategory, onSelectScene, onCustom }: {
  onSelectCategory: (cat: ArenaCategory) => void;
  onSelectScene: (cat: ArenaCategory, sub: SubScenario) => void;
  onCustom: () => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = ARENA_CATEGORIES.filter((c) => matches(c, search));
  const regularArenas = filtered.filter((c) => c.id !== "custom");

  return (
    <div className="space-y-4">
      <Hero search={search} onSearch={setSearch} onOpen={onSelectScene} />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {regularArenas.map((cat, i) => <RoomTile key={cat.id} category={cat} index={i} onClick={() => onSelectCategory(cat)} />)}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center py-14 text-center">
          <Person color="#FFC72C" emotion="confused" className="h-20 w-20" />
          <p className="mt-5 text-xl font-bold">No arenas match "{search}"</p>
          <button type="button" onClick={() => setSearch("")} className="mt-2 min-h-11 font-semibold text-primary hover:underline">Clear search</button>
        </div>
      )}

      {!search && <CustomBanner onClick={onCustom} />}
    </div>
  );
}

// ─── Recent sessions ──────────────────────────────────────────────────────────

export function RecentSessions({ sessions }: { sessions: PastSession[] }) {
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Recent sessions</h2>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sessions.slice(0, 6).map((s) => {
          const cat = ARENA_CATEGORIES.find((c) => c.label === s.arenaType || c.id === s.arenaType);
          const { hue, icon: Icon } = roomLook(cat?.id);
          const overall = s.scores?.overall;
          return (
            <li key={s.id} className="flex flex-col rounded-3xl bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <Icon className="mt-0.5 h-6 w-6 shrink-0" style={{ color: hue }} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold leading-tight">{s.scenarioTitle}</p>
                    <p className="truncate text-sm text-muted-foreground">{s.arenaType}</p>
                  </div>
                </div>
                {overall !== undefined && <span className="text-4xl font-bold leading-none tracking-tight">{overall}</span>}
              </div>
              <div className="mb-4 mt-5 flex h-10 items-end gap-1.5">
                {s.scores ? Object.entries(s.scores.breakdown).map(([k, v]) => (
                  <div key={k} title={`${k}: ${v}`} className="flex h-full flex-1 items-end rounded-[4px] bg-muted">
                    <div className="w-full rounded-[4px]" style={{ height: `${v}%`, background: scoreColor(v) }} />
                  </div>
                )) : <p className="text-sm text-muted-foreground">Not yet scored</p>}
              </div>
              <p className="mt-auto flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                <span>{s.messageCount} exchanges</span>
                <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                {s.isCompleted && <span>Scored</span>}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
