import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Newspaper, RotateCw, Search } from "lucide-react";
import { findPlace, findTopic, placesIn, PLACES, TOPIC_GROUPS, TOPICS, WORLD, type Place } from "@workspace/world-desks";
import { errorMessage } from "@/lib/api";
import "./news.css";
import { Sources } from "./parts";
import type { Desk } from "./types";
import { deskName, localDay, placeName, sayDay, type NewsChoice } from "./use-news";

const DAYS = Array.from({ length: 14 }, (_, i) => localDay(i));

// ─── Finding a desk by name ───────────────────────────────────────────────────

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const INDEX = [
  ...PLACES.filter((p) => p.kind !== "world").map((p) => ({ id: p.id, name: p.name, about: p.kind === "continent" ? "Continent" : placeName(p.within!), place: true })),
  ...TOPICS.map((t) => ({ id: t.id, name: t.name, about: t.group ? findTopic(t.group)!.name : "Sector", place: false })),
].map((entry) => ({ ...entry, words: plain(entry.name) }));

/** Any place or topic by name. What matches nothing can be looked up as it stands. */
function Finder({ desk, onOpen }: { desk: Desk; onOpen: (desk: Desk) => void }) {
  const [text, setText] = useState("");
  const wanted = plain(text.trim());
  const found = useMemo(() => {
    if (!wanted) return [];
    const rank = (words: string) => (words.startsWith(wanted) ? 0 : words.includes(` ${wanted}`) ? 1 : words.includes(wanted) ? 2 : 3);
    return INDEX.map((entry) => ({ entry, at: rank(entry.words) })).filter(({ at }) => at < 3).sort((a, b) => a.at - b.at).slice(0, 6).map(({ entry }) => entry);
  }, [wanted]);
  const go = (next: Desk) => { setText(""); onOpen(next); };
  const pick = (entry: (typeof INDEX)[number]) => go(entry.place ? { place: entry.id, topic: desk.topic } : { place: desk.place, topic: entry.id });
  const lookUp = () => go({ place: desk.place, about: text.trim().slice(0, 80) });
  const row = "flex min-h-12 w-full items-center gap-4 rounded-2xl px-4 text-left font-bold transition-colors hover:bg-black/10 focus-visible:bg-black/10 focus-visible:outline-none";
  return (
    <form className="relative z-20 mt-3" onSubmit={(e) => { e.preventDefault(); if (!wanted) return; if (found[0]?.words === wanted) pick(found[0]); else lookUp(); }}>
      <Search className="pointer-events-none absolute left-5 top-7 h-5 w-5 -translate-y-1/2 text-[#0D0D0D]" aria-hidden="true" />
      <input
        id="news-desk" type="search" value={text} maxLength={80} onChange={(e) => setText(e.target.value)}
        placeholder="Any country, industry or event"
        className="h-14 w-full rounded-full bg-white pl-13 pr-5 text-base font-semibold text-[#0D0D0D] outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[var(--hue)]"
      />
      {wanted && (
        <ul className="absolute inset-x-0 top-16 max-h-96 overflow-y-auto rounded-3xl bg-white p-2 text-[#0D0D0D] shadow-2xl">
          {found.map((entry) => (
            <li key={entry.id}><button type="button" onClick={() => pick(entry)} className={row}><span className="flex-1">{entry.name}</span><span className="text-sm font-semibold opacity-70">{entry.about}</span></button></li>
          ))}
          <li>
            <button type="button" onClick={lookUp} className={row}>
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" /> <span className="min-w-0 truncate">Look up “{text.trim()}”{desk.place !== "world" && ` in ${placeName(desk.place)}`}</span>
            </button>
          </li>
        </ul>
      )}
    </form>
  );
}

/** One row of choices. The one that's on takes you back out when you tap it again. */
function Chips({ label, all, chips, on, onPick }: { label: string; all?: string; chips: { id: string; name: string }[]; on?: string; onPick: (id: string | undefined) => void }) {
  const row = useRef<HTMLDivElement>(null);
  // The one that's on can be far along its row.
  useEffect(() => {
    const chosen = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (chosen) row.current!.scrollTo({ left: chosen.offsetLeft - row.current!.offsetLeft - (row.current!.clientWidth - chosen.offsetWidth) / 2 });
  }, [on, chips.length]);
  if (!chips.length) return null;
  return (
    <div ref={row} className="ar-groups nw-chips" role="group" aria-label={label}>
      {all && <button type="button" aria-pressed={!on} onClick={() => onPick(undefined)}>{all}</button>}
      {chips.map(({ id, name }) => <button key={id} type="button" aria-pressed={on === id} onClick={() => onPick(on === id ? undefined : id)}>{name}</button>)}
    </div>
  );
}

function PlaceRows({ place, onPick }: { place: Place; onPick: (id: string) => void }) {
  // A country, or a continent with nothing under it, shows its neighbours.
  const under = placesIn(place.id);
  const parent = under.length ? place : findPlace(place.within) ?? WORLD;
  const chips = [...(under.length ? under : placesIn(parent.id))].sort((a, b) => (parent.kind === "world" ? 0 : a.name.localeCompare(b.name)));
  const above = findPlace(parent.within);
  return (
    <>
      <Chips label="Places" all={parent.kind === "world" ? "Worldwide" : `All of ${parent.name}`} chips={chips} on={under.length ? undefined : place.id} onPick={(id) => onPick(id ?? parent.id)} />
      {above && <button type="button" onClick={() => onPick(above.id)} className="min-h-9 px-1 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">Back to {above.kind === "world" ? "the whole world" : above.name}</button>}
    </>
  );
}

// ─── The panel ────────────────────────────────────────────────────────────────

const FIRST = 4;

/** Which news you want to talk about: anywhere, any industry, any day, and all of it or one story. */
export function NewsSetupPanel({ news }: { news: NewsChoice }) {
  const { desk, day, open, stories, story, pick, loading, queued, error } = news;
  const [all, setAll] = useState(false);
  const place = findPlace(desk.place) ?? WORLD;
  const topic = findTopic(desk.topic);
  const group = topic && TOPIC_GROUPS.find((g) => g.id === (topic.group ?? topic.id));
  const name = deskName(desk);
  const shown = stories.filter((s, i) => all || i < FIRST || s === story);

  return (
    <div className="space-y-6">
      <section>
        <label htmlFor="news-desk" className="text-xl font-bold tracking-tight">Which news?</label>
        <Finder desk={desk} onOpen={open} />
        <div className="mt-2">
          <PlaceRows place={place} onPick={(id) => open({ ...desk, place: id })} />
          <Chips label="Sectors" all="Every sector" chips={TOPIC_GROUPS} on={desk.about ? "" : group?.id} onPick={(id) => open({ place: desk.place, topic: id })} />
          {group && <Chips label={`Topics in ${group.name}`} all={`All of ${group.name}`} chips={group.topics} on={topic?.group ? topic.id : undefined} onPick={(id) => open({ place: desk.place, topic: id ?? group.id })} />}
          <Chips label="Day" chips={DAYS.map((id) => ({ id, name: sayDay(id, { weekday: "short", day: "numeric", month: "short" }) }))} on={day} onPick={(id) => news.setDay(id ?? localDay())} />
        </div>
      </section>

      <fieldset className="min-w-0" aria-busy={loading}>
        <legend className="text-xl font-bold tracking-tight">{name}, {sayDay(day).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}</legend>
        {stories.length > 0 ? (
          <>
            <div className="mt-3 grid gap-2">
              <label className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
                <input type="radio" name="news-story" className="sr-only" checked={!story} onChange={() => pick(null)} />
                <Newspaper className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-base font-bold leading-tight">All of it</span>
                  <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{news.overview || `${stories.length} stories`}</span>
                </span>
              </label>
              {shown.map((s) => (
                <div key={s.headline}>
                  <label className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
                    <input type="radio" name="news-story" className="sr-only" checked={s === story} onChange={() => pick(s.headline)} />
                    <span className="min-w-0">
                      <span className="block text-base font-bold leading-tight text-pretty">{s.headline}</span>
                      <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{[s.countries.slice(0, 2).map(placeName).join(", "), sayDay(s.date, { day: "numeric", month: "short" })].filter(Boolean).join(" · ")}</span>
                    </span>
                  </label>
                  {s === story && <Sources sources={s.sources} className="px-4" />}
                </div>
              ))}
            </div>
            {!all && stories.length > shown.length && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-11 rounded-full bg-card px-5 text-sm font-bold transition-colors hover:bg-muted">Show all {stories.length} stories</button>}
          </>
        ) : loading ? (
          <div className="mt-3 rounded-3xl bg-card p-5" role="status">
            <p className="font-bold">{queued ? "It's busy right now. You're in line, for a minute at most…" : "Reading the reports…"}</p>
            <div className="mt-4 space-y-3" aria-hidden="true">{[92, 78, 86].map((width, i) => <span key={width} className="nw-line block h-4 rounded-full" style={{ width: `${width}%`, animationDelay: `${i * 0.12}s` }} />)}</div>
          </div>
        ) : (
          <div className="mt-3 rounded-3xl bg-card p-5" role="alert">
            <p className="font-bold">{error ? errorMessage(error) : "Nothing solid was reported here that day. Try a wider place, another sector or another day."}</p>
            <button type="button" onClick={news.retry} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 font-bold text-[#0D0D0D] transition-colors hover:bg-[var(--hue)]"><RotateCw className="h-4 w-4" aria-hidden="true" /> Try again</button>
          </div>
        )}
      </fieldset>
    </div>
  );
}
