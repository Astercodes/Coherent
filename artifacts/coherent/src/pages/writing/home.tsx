import { useDeferredValue, useState, type CSSProperties } from "react";
import { ArrowRight, Bookmark, Search, X } from "lucide-react";
import { useLocation } from "wouter";
import { Person } from "@/components/practice/person";
import { BRIEFS, DESK_GROUPS, DESKS, type Desk } from "./briefs";
import { FourWriters } from "./hero";
import { deskLook } from "./look";
import { PastPieces } from "./past";
import { useKept, usePieces } from "./saved";

const FOUND_AT_FIRST = 12;

function DeskTile({ desk, index, written, onClick }: { desk: Desk; index: number; written: number; onClick: () => void }) {
  const { hue, icon: Icon } = deskLook(desk.id);
  return (
    <button type="button" onClick={onClick} className="ar-tile wr-tile ar-rise group flex flex-col rounded-3xl bg-card text-left" style={{ "--hue": hue, "--i": index % 12 } as CSSProperties}>
      <span className="flex w-full items-start justify-between p-4 pb-0 md:p-5 md:pb-0">
        <Icon className="ar-tile-icon h-8 w-8" strokeWidth={1.9} aria-hidden="true" />
        <span className="text-sm font-semibold opacity-70">{desk.briefs.length} briefs{written > 0 && ` · ${written} yours`}</span>
      </span>
      <span className="mt-4 block px-4 md:px-5">
        <span className="block text-lg font-bold leading-tight tracking-tight text-balance md:text-xl">{desk.name}</span>
        <span className="mt-1.5 block text-sm leading-snug opacity-75">{desk.about}</span>
      </span>
      <span className="wr-papers" aria-hidden="true">{desk.briefs.slice(0, 3).map((b, i) => <i key={b.id} style={{ "--p": i } as CSSProperties} />)}</span>
    </button>
  );
}

export function WritingHome() {
  const [, go] = useLocation();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [whole, setWhole] = useState(false);
  const pieces = usePieces();
  const kept = useKept();
  const wanted = useDeferredValue(search).trim().toLowerCase();
  const has = (...words: string[]) => words.join(" ").toLowerCase().includes(wanted);
  const desks = DESKS.filter((d) => (wanted ? has(d.name, d.about) : group === "all" || DESK_GROUPS.find((g) => g.id === group)?.desks.includes(d)));
  const found = wanted ? BRIEFS.filter(({ brief: b }) => has(b.title, b.reader, b.task)) : [];

  return (
    <div className="space-y-4">
      <header className="wr-hero">
        <div className="grid gap-8 p-6 md:p-10 xl:grid-cols-[5fr_6fr] xl:gap-10">
          <div className="flex flex-col xl:justify-between">
            <h1 className="wr-title">Writers’ Room</h1>
            <div className="mt-6">
              <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
                Pick a brief. Three invented writers show you how they'd do it. Take their structures, patterns, phrases and words, then write your own and hear what works.
              </p>
              <div className="relative mt-6 max-w-md text-[#0D0D0D]">
                <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
                <input type="search" aria-label="Search desks and briefs" placeholder={`Search ${BRIEFS.length} briefs`} value={search} onChange={(e) => { setSearch(e.target.value); setWhole(false); }}
                  className="h-14 w-full rounded-full bg-white pl-13 pr-14 text-base font-semibold outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-secondary" />
                {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>}
              </div>
              <button type="button" className="wr-kept-link" onClick={() => go("/writing/kept")}><Bookmark className="h-5 w-5" aria-hidden="true" /> Your word bank <span>{kept.length}</span></button>
            </div>
          </div>
          <FourWriters />
        </div>
      </header>

      {!wanted && (
        <div className="ar-groups" role="radiogroup" aria-label="Kind of writing">
          {[{ id: "all", label: "All", desks: DESKS }, ...DESK_GROUPS].map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={group === g.id} onClick={() => setGroup(g.id)}>{g.label} <span>{g.desks.length}</span></button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {desks.map((d, i) => <DeskTile key={d.id} desk={d} index={i} written={pieces.filter((p) => p.deskId === d.id).length} onClick={() => go(`/writing/desk/${d.id}`)} />)}
      </div>

      {found.length > 0 && (
        <section>
          <h2 className="px-1 pt-4 text-2xl font-bold tracking-tight">{found.length} {found.length === 1 ? "brief" : "briefs"}</h2>
          <ul className="mt-3 grid gap-2 lg:grid-cols-2">
            {(whole ? found : found.slice(0, FOUND_AT_FIRST)).map(({ desk, brief }) => {
              const { hue, icon: Icon } = deskLook(desk.id);
              return (
                <li key={`${desk.id}/${brief.id}`}>
                  <button type="button" onClick={() => go(`/writing/desk/${desk.id}/${brief.id}`)} className="ar-scene flex h-full w-full items-center gap-4 rounded-3xl bg-card p-4 text-left" style={{ "--hue": hue } as CSSProperties}>
                    <Icon className="h-7 w-7 shrink-0 text-[var(--hue)]" strokeWidth={1.9} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold leading-tight tracking-tight">{brief.title}</span>
                      <span className="mt-1 block text-sm leading-snug text-muted-foreground">{brief.task}</span>
                      <span className="mt-1.5 block text-sm font-semibold text-[var(--hue)]">{desk.name}</span>
                    </span>
                    <ArrowRight className="ar-go h-10 w-10 shrink-0 rounded-full p-2.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          {!whole && found.length > FOUND_AT_FIRST && <button type="button" onClick={() => setWhole(true)} className="mt-3 min-h-12 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">Show all {found.length}</button>}
        </section>
      )}
      {wanted && !desks.length && !found.length && <p className="py-10 text-center text-lg font-semibold">No brief matches “{search}”. Describe it below, and the writers will take it on.</p>}

      <button type="button" onClick={() => go("/writing/own")} className="ar-custom group relative block w-full overflow-hidden rounded-[2rem] bg-secondary p-6 text-left text-[#0D0D0D] md:p-10">
        <span className="relative z-10 block max-w-xl">
          <span className="block text-3xl font-bold leading-none tracking-tight md:text-5xl">Write about anything</span>
          <span className="mt-4 block text-lg font-semibold leading-snug text-pretty">Any topic, any situation. Say what you need to write, and three new writers are made up for it.</span>
          <span className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0D0D0D] px-6 text-base font-bold text-white">Describe it <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" /></span>
        </span>
        <span className="ar-crowd" aria-hidden="true">{["#FF4D2E", "#FFFFFF", "#8B5CF6", "#0EA36F", "#3B82F6"].map((c, i) => <Person key={c} bust color={c} index={i} emotion={(["engaged", "skeptical", "laughing", "resolute", "impressed"] as const)[i]} />)}</span>
      </button>

      <div className="pt-8 empty:hidden"><PastPieces title="Your writing" pieces={pieces} /></div>
    </div>
  );
}
