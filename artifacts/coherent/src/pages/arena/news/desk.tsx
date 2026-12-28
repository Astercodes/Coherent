import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronRight, Link2, Plus, Search, X } from "lucide-react";
import { above, findPlace, findTopic, placesIn, PLACES, TOPIC_GROUPS, TOPICS, WORLD, type Place } from "@workspace/world-desks";
import { BackButton } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { Ask } from "./ask";
import { Failed, Reading, Sources } from "./parts";
import type { Briefing, Desk, Story } from "./types";
import { deskKey, deskName, localDay, placeName, sayDay, useBriefing, type News } from "./use-news";

const Globe = lazy(() => import("./globe"));

const DAYS = Array.from({ length: 10 }, (_, i) => i);

// ─── Finding a desk ───────────────────────────────────────────────────────────

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const INDEX = [
  ...PLACES.filter((p) => p.kind !== "world").map((p) => ({ id: p.id, name: p.name, about: p.kind === "country" ? placeName(p.within!) : p.kind === "region" ? placeName(p.within!) : "Continent", place: true })),
  ...TOPICS.map((t) => ({ id: t.id, name: t.name, about: t.group ? findTopic(t.group)!.name : "Sector", place: false })),
].map((entry) => ({ ...entry, words: plain(entry.name) }));

/** Any place or topic by name. What matches nothing can be looked up as it stands. */
function Finder({ desk, onOpen }: { desk: Desk; onOpen: (desk: Desk) => void }) {
  const [text, setText] = useState("");
  const wanted = plain(text.trim());
  const found = useMemo(() => {
    if (!wanted) return [];
    const rank = (words: string) => (words.startsWith(wanted) ? 0 : words.includes(` ${wanted}`) ? 1 : words.includes(wanted) ? 2 : 3);
    return INDEX.map((entry) => ({ entry, at: rank(entry.words) })).filter(({ at }) => at < 3).sort((a, b) => a.at - b.at).slice(0, 7).map(({ entry }) => entry);
  }, [wanted]);
  const go = (next: Desk) => { setText(""); onOpen(next); };
  const pick = (entry: (typeof INDEX)[number]) => go(entry.place ? { place: entry.id, topic: desk.topic } : { place: desk.place, topic: entry.id });
  const lookUp = () => go({ place: desk.place, about: text.trim().slice(0, 80) });
  return (
    <form
      className="relative z-20 max-w-xl"
      onSubmit={(e) => { e.preventDefault(); if (!wanted) return; if (found[0]?.words === wanted) pick(found[0]); else lookUp(); }}
    >
      <Search className="pointer-events-none absolute left-5 top-7 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
      <input
        type="search"
        value={text}
        maxLength={80}
        onChange={(e) => setText(e.target.value)}
        aria-label="Find a country, industry or event"
        placeholder="Any country, industry or event"
        className="h-14 w-full rounded-full bg-white pl-13 pr-5 text-base font-semibold text-[#0D0D0D] outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[#0D0D0D]"
      />
      {wanted && (
        <ul className="absolute inset-x-0 top-16 max-h-96 overflow-y-auto rounded-3xl bg-[#0D0D0D] p-2 text-white shadow-2xl">
          {found.map((entry) => (
            <li key={entry.id}>
              <button type="button" onClick={() => pick(entry)} className="flex min-h-12 w-full items-center justify-between gap-4 rounded-2xl px-4 text-left transition-colors hover:bg-white/15 focus-visible:bg-white/15 focus-visible:outline-none">
                <span className="font-bold">{entry.name}</span><span className="text-sm text-white/70">{entry.about}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={lookUp} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left font-bold text-[#59F0A7] transition-colors hover:bg-white/15 focus-visible:bg-white/15 focus-visible:outline-none">
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" /> <span className="min-w-0 truncate">Look up “{text.trim()}”{desk.place !== "world" && ` in ${placeName(desk.place)}`}</span>
            </button>
          </li>
        </ul>
      )}
    </form>
  );
}

type Chip = { id: string; name: string };

/** One row of choices. The one that's on takes you back out when you tap it again. */
function Chips({ label, all, chips, on, onPick }: { label: string; all?: string; chips: Chip[]; on?: string; onPick: (id: string | undefined) => void }) {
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

function PlaceRow({ place, onPick }: { place: Place; onPick: (id: string) => void }) {
  // A country, or a continent with nothing under it, shows its neighbours.
  const under = placesIn(place.id);
  const parent = findPlace(place.within) ?? WORLD;
  const chips = [...(under.length ? under : placesIn(parent.id))].sort((a, b) => (under.length && place.kind === "world" ? 0 : a.name.localeCompare(b.name)));
  return <Chips label="Places" all={under.length ? `All of ${place.kind === "world" ? "the world" : place.name}` : `All of ${parent.kind === "world" ? "the world" : parent.name}`} chips={chips} on={under.length ? undefined : place.id} onPick={(id) => onPick(id ?? (under.length ? place.id : parent.id))} />;
}

// ─── Stories ──────────────────────────────────────────────────────────────────

const storyId = (part: string, i: number) => `story-${part}-${i}`;

function StoryCard({ story, lead, ties, id, index, action, onOpen }: {
  story: Story; lead: boolean; id: string; index: number; action: string; onOpen: () => void;
  ties: { id: string; headline: string; how: string }[];
}) {
  return (
    <article id={id} className={cn("ar-scene ar-rise group relative flex scroll-mt-6 flex-col rounded-3xl bg-card p-5 md:p-6", lead && "md:col-span-2 md:p-8")} style={{ "--i": index } as React.CSSProperties}>
      <p className="text-sm font-semibold text-muted-foreground">{[story.countries.map(placeName).join(", "), sayDay(story.date, { day: "numeric", month: "short" })].filter(Boolean).join(" · ")}</p>
      <h3 className={cn("mt-2 font-bold leading-[1.1] tracking-tight text-balance", lead ? "text-3xl md:text-5xl" : "text-2xl")}>
        <button type="button" onClick={onOpen} className="text-left outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-white">{story.headline}</button>
      </h3>
      <p className={cn("mt-3 leading-relaxed text-pretty", lead ? "max-w-3xl text-lg" : "text-base")}>{story.what}</p>
      {story.matters && <p className={cn("mt-3 text-pretty text-muted-foreground", lead && "max-w-3xl text-lg")}><span className="font-bold text-[#59F0A7]">Why it matters:</span> {story.matters}</p>}
      {ties.map((tie) => (
        <button key={tie.id} type="button" onClick={() => document.getElementById(tie.id)?.scrollIntoView({ behavior: "smooth", block: "center" })} className="relative z-10 mt-4 flex items-start gap-3 rounded-2xl bg-muted p-3.5 text-left text-[15px] leading-snug transition-colors hover:bg-white hover:text-[#0D0D0D]">
          <Link2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span><span className="font-bold">Tied to: {tie.headline}.</span> {tie.how}</span>
        </button>
      ))}
      <div className="mt-auto flex items-end justify-between gap-4 pt-5">
        <Sources sources={story.sources} />
        <span className="flex shrink-0 items-center gap-3 text-sm font-bold" aria-hidden="true"><span className="hidden sm:inline">{action}</span><ArrowRight className="ar-go h-10 w-10 rounded-full p-2.5" /></span>
      </div>
    </article>
  );
}

function Stories({ part, title, briefing, action, onOpen }: { part: string; title?: string; briefing: Briefing; action: string; onOpen: (story: Story) => void }) {
  const { stories, links } = briefing;
  return (
    <section>
      {title && <h2 className="mb-4 mt-6 text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>}
      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((story, i) => (
          <StoryCard
            key={story.headline}
            id={storyId(part, i)}
            index={Math.min(i, 8)}
            story={story}
            // A pair of columns with one left over looks unfinished, so the first story takes the odd one out.
            lead={i === 0 && (part === "events" || stories.length % 2 === 1)}
            action={action}
            onOpen={() => onOpen(story)}
            ties={links.filter((l) => l.first === i).map((l) => ({ id: storyId(part, l.second), headline: stories[l.second].headline, how: l.how }))}
          />
        ))}
      </div>
    </section>
  );
}

// ─── The desk ─────────────────────────────────────────────────────────────────

export function NewsDesk({ news, onBack, children }: { news: News; onBack: () => void; /** What comes below the news. */ children?: ReactNode }) {
  const { desk, day, open, followed, format } = news;
  const place = findPlace(desk.place) ?? WORLD;
  const topic = findTopic(desk.topic);
  const group = topic && TOPIC_GROUPS.find((g) => g.id === (topic.group ?? topic.id));
  const general = !desk.topic && !desk.about;

  const events = useBriefing(desk, day);
  const fields = useBriefing(desk, day, "fields", general);
  const pins = useMemo(() => [...(events.data?.stories ?? []), ...(general ? fields.data?.stories ?? [] : [])].flatMap((s) => s.countries.slice(0, 1)), [events.data, fields.data, general]);
  const following = followed.some((f) => deskKey(f) === deskKey(desk));
  const all = [...(events.data?.stories ?? []), ...(general ? fields.data?.stories ?? [] : [])];
  const name = deskName(desk);
  const view = `${deskKey(desk)} ${day}`;

  const toPlace = (id: string) => open({ ...desk, place: id });
  const openStory = (story: Story) => news.openEvent({ title: story.headline, day, place: story.countries[0] ?? (desk.place === "world" ? undefined : desk.place) });
  const action = format ? `Take it to ${format.label}` : "Break it down";

  return (
    <div className="space-y-4">
      <header className="ar-flood relative z-20 rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <div className="grid items-center gap-8 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="min-w-0">
            <BackButton onClick={onBack}>All rooms</BackButton>
            <nav aria-label="Where you are" className="mt-6 flex min-h-11 flex-wrap items-center gap-x-1 font-semibold md:mt-10">
              {place.kind === "world" ? <span>World News</span> : above(place).map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1"><button type="button" onClick={() => toPlace(p.id)} className="min-h-11 underline-offset-4 hover:underline">{p.name}</button><ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
              ))}
            </nav>
            <h1 className="text-4xl font-bold leading-[0.95] tracking-tight text-balance break-words md:text-7xl">{name}</h1>
            <p className="mt-4 max-w-xl text-lg font-semibold leading-snug text-pretty">
              {general && place.kind === "world" ? "What's happening, wherever it's happening. Read it, ask about it, see what it's tied to, then argue it out." : `${sayDay(day)}'s news, with where each story was reported.`}
            </p>
            <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-start">
              <div className="md:flex-1"><Finder desk={desk} onOpen={open} /></div>
              <button type="button" onClick={() => news.toggleFollow(desk)} aria-pressed={following} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#0D0D0D] px-6 font-bold text-white transition-colors hover:bg-[#333]">
                {following ? <Check className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />} {following ? "Following" : "Follow"}
              </button>
            </div>
          </div>
          <Suspense fallback={<div className="mx-auto aspect-square w-full max-w-md" />}>
            <Globe place={place} pins={pins} onPick={toPlace} className="mx-auto w-full max-w-[17rem] md:max-w-md" />
          </Suspense>
        </div>
      </header>

      {format && (
        <div className="flex items-center justify-between gap-4 rounded-3xl bg-secondary p-4 pl-6 font-bold text-[#0D0D0D]" role="status">
          Pick a story to take to {format.label}.
          <button type="button" onClick={() => news.setFormat(null)} aria-label="Just read the news" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>
        </div>
      )}

      <div>
        {followed.length > 0 && <Chips label="Desks you follow" chips={followed.map((f) => ({ id: deskKey(f), name: deskName(f) }))} on={deskKey(desk)} onPick={(key) => open(followed.find((f) => deskKey(f) === key) ?? { place: "world" })} />}
        <PlaceRow place={place} onPick={toPlace} />
        <Chips label="Sectors" all="Every topic" chips={TOPIC_GROUPS} on={desk.about ? "" : group?.id} onPick={(id) => open({ place: desk.place, topic: id })} />
        {group && <Chips label={`Topics in ${group.name}`} all={`All of ${group.name}`} chips={group.topics} on={topic?.group ? topic.id : undefined} onPick={(id) => open({ place: desk.place, topic: id ?? group.id })} />}
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><Chips label="Day" chips={DAYS.map((d) => ({ id: localDay(d), name: sayDay(localDay(d), { weekday: "short", day: "numeric", month: "short" }) }))} on={day} onPick={(d) => news.setDay(d ?? localDay())} /></div>
          <input type="date" aria-label="Another day" value={day} min={localDay(58)} max={localDay()} onChange={(e) => { if (e.target.value >= localDay(58) && e.target.value <= localDay()) news.setDay(e.target.value); }} className="hidden h-11 shrink-0 rounded-full bg-card px-4 font-semibold [color-scheme:dark] md:block" />
        </div>
      </div>

      {events.isError ? <Failed error={events.error} onRetry={() => void events.refetch()} />
        : !events.data ? <Reading queued={events.failureCount > 0} lines={6} />
        : !events.data.stories.length ? <Failed onRetry={() => void events.refetch()}>Nothing solid was reported here for {sayDay(day).toLowerCase()}. Try a wider place, another topic or another day.</Failed>
        : (
          <>
            {events.data.overview && <p className="max-w-4xl px-1 py-4 text-xl font-semibold leading-snug text-pretty md:text-2xl">{events.data.overview}</p>}
            <Stories key={`events ${view}`} part="events" briefing={events.data} action={action} onOpen={openStory} />
          </>
        )}
      {general && (fields.isError ? <Failed onRetry={() => void fields.refetch()}>Business, science, culture and sport couldn't be fetched.</Failed>
        : !fields.data ? (events.data && <Reading queued={fields.failureCount > 0} label="Now business, science, culture and sport…" />)
        : fields.data.stories.length > 0 && <Stories key={`fields ${view}`} part="fields" title="Business, science, culture and sport" briefing={fields.data} action={action} onOpen={openStory} />)}

      {all.length > 0 && (
        <Ask
          key={`ask ${view}`}
          title="Ask about the news"
          subject={`${name}, ${sayDay(day)}`}
          known={all.map((s) => `${s.headline} (${s.date}). ${s.what}`).join("\n")}
          ideas={["Which of these will matter most in a year?", `What is being overlooked${place.kind === "world" ? "" : ` in ${place.name}`}?`, "Which of these stories are connected, and how?"]}
        />
      )}
      {all.length > 0 && <p className="px-1 text-sm text-muted-foreground">Written by AI from the reports linked under each story, about {new Date(events.data?.at ?? fields.data!.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}. Open the reports before you rely on something.</p>}
      {children}
    </div>
  );
}
