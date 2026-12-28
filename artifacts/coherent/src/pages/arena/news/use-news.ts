import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { findPlace, findTopic } from "@workspace/world-desks";
import { apiFetch, RequestError } from "@/lib/api";
import type { SubScenario } from "../data";
import type { Briefing, Desk, EventRef, Facts, NewsScene, NewsSetup, Source, Story, Wider } from "./types";

/** The scene where you're told the news. Its id comes from its title. */
const BRIEFING_SCENE = "news-the-daily-briefing";

/** A day as people count it where you are, as YYYY-MM-DD. */
export const localDay = (daysAgo = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const sayDay = (day: string, style: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => {
  if (day === localDay()) return "Today";
  if (day === localDay(1)) return "Yesterday";
  return new Date(`${day}T12:00:00`).toLocaleDateString(undefined, style);
};

export const placeName = (id: string) => findPlace(id)?.name ?? "The world";

export function deskName({ place, topic, about }: Desk) {
  const what = about ? `“${about}”` : findTopic(topic)?.name;
  return place === "world" ? what ?? "The world" : what ? `${what}, ${placeName(place)}` : placeName(place);
}

// ─── Fetching ─────────────────────────────────────────────────────────────────

const ask = async <T,>(path: string, params: Record<string, string | undefined>): Promise<T> => {
  const given = Object.entries(params).filter((p): p is [string, string] => Boolean(p[1]));
  return (await apiFetch(`/api/news/${path}?${new URLSearchParams(given)}`, { quiet: true })).json() as Promise<T>;
};

/** The news can be looked up only so often. When it's busy, waiting your turn beats being told to try again. */
const wait = {
  retry: (tries: number, error: Error) => error instanceof RequestError && error.status === 503 && tries < 3,
  retryDelay: 20_000,
};

// The panel shows what went wrong itself, with a way to try again.
const calm = { ...wait, throwOnError: false, staleTime: 30 * 60_000, gcTime: 2 * 3_600_000, refetchOnWindowFocus: false } as const;

/** `fields` is the second half of a day with no topic: business, science, culture and sport. */
const useBriefing = ({ place, topic, about }: Desk, day: string, half: "fields" | undefined, enabled: boolean) => useQuery({
  queryKey: ["news", "briefing", place, topic, about, day, half], queryFn: () => ask<Briefing>("briefing", { place, topic, about, day, half }), enabled, ...calm,
});

const useEvent = <T,>(part: "facts" | "wider", event: EventRef | null) => useQuery({
  queryKey: ["news", part, event?.title, event?.day, event?.place], queryFn: () => ask<T>(`event/${part}`, { ...event! }), enabled: Boolean(event), ...calm,
});

// ─── What the people in the room know ─────────────────────────────────────────

/** An event in words. What matters most comes first, because the end may be cut. */
const eventInWords = (story: Story, facts?: Facts, wider?: Wider) => [
  facts?.happened.length ? facts.happened.map((p) => p.text).join("\n") : `${story.what} ${story.matters}`,
  facts?.numbers.length && `Figures: ${facts.numbers.map((n) => `${n.figure}, ${n.what}`).join("; ")}`,
  wider?.sides.length && `Sides: ${wider.sides.map((s) => `${s.who}: ${s.view}`).join(" ")}`,
  facts?.unsure.length && `Not certain: ${facts.unsure.join(" ")}`,
  facts?.background && `Background: ${facts.background}`,
  wider?.connections.length && `Tied to: ${wider.connections.map((c) => `${c.title} (${c.date}): ${c.how}`).join(" ")}`,
  wider?.effects.length && `Effects: ${wider.effects.map((e) => `${e.on}: ${e.how}`).join(" ")}`,
  wider?.next.length && `Next: ${wider.next.map((n) => `${n.what} (${n.when})`).join("; ")}`,
].filter(Boolean).join("\n").slice(0, 9000);

const dayInWords = (halves: Briefing[]) => [
  ...halves.map((b) => b.overview),
  ...halves.flatMap((b) => b.links.map((l) => `Connected: "${b.stories[l.first].headline}" and "${b.stories[l.second].headline}". ${l.how}`)),
  ...halves.flatMap((b) => b.stories.map((s) => `STORY: ${s.headline} (${s.date}). ${s.what} ${s.matters}`)),
].filter(Boolean).join("\n").slice(0, 9000);

const unique = (sources: Source[]) => [...new Map(sources.map((s) => [s.url, s])).values()].slice(0, 12);

// ─── Choosing the news ────────────────────────────────────────────────────────

const LAST_DESK = "coherent:news-desk";

function lastDesk(): Desk {
  try {
    const desk = JSON.parse(localStorage.getItem(LAST_DESK) ?? "") as Desk;
    if (findPlace(desk.place) && (!desk.topic || findTopic(desk.topic))) return desk;
  } catch { /* Nothing chosen yet. */ }
  return { place: "world" };
}

const QUEUED = "Busy. You're next in line…";

export type NewsChoice = ReturnType<typeof useNews>;

/** The news you want to talk about: a desk, a day, and one story or all of them. It's fetched while you're choosing (`active`). */
export function useNews(active: boolean) {
  const [desk, setDesk] = useState(lastDesk);
  const [day, setDayOnly] = useState(localDay);
  const [picked, pick] = useState<string | null>(null);

  const open = useCallback((next: Desk) => {
    setDesk(next);
    pick(null);
    try { localStorage.setItem(LAST_DESK, JSON.stringify(next)); } catch { /* It lasts until you leave. */ }
  }, []);
  const setDay = useCallback((next: string) => { setDayOnly(next); pick(null); }, []);

  const general = !desk.topic && !desk.about;
  const events = useBriefing(desk, day, undefined, active);
  const fields = useBriefing(desk, day, "fields", active && general);
  const halves = useMemo(() => [events.data, general ? fields.data : undefined].filter((b): b is Briefing => Boolean(b)), [events.data, fields.data, general]);
  const stories = useMemo(() => halves.flatMap((b) => b.stories), [halves]);
  const story = stories.find((s) => s.headline === picked) ?? null;

  const event: EventRef | null = active && story ? { title: story.headline, day, place: story.countries[0] ?? (desk.place === "world" ? undefined : desk.place) } : null;
  const facts = useEvent<Facts>("facts", event);
  const wider = useEvent<Wider>("wider", event);

  const loading = events.isLoading || fields.isLoading;
  const queued = [events, fields].some((q) => q.isLoading && q.failureCount > 0);
  const error = !loading && !stories.length ? events.error : null;
  const retry = () => { void events.refetch(); if (general) void fields.refetch(); };

  // When the details are stuck in a queue, the story as it was reported is enough to walk in with.
  const opening = [facts, wider].some((q) => q.isLoading && !q.failureCount);
  const waiting = story ? (opening ? "Getting the full story…" : null)
    : loading && !(stories.length && queued) ? (queued ? QUEUED : "Getting the news…")
    : stories.length ? null : "Choose other news first";

  /** What the news adds to a scene. It becomes the title, so it's how you find the session again. */
  const scene = (sub?: SubScenario): NewsScene => {
    const date = new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" });
    const title = story?.headline ?? `${desk.place === "world" && general ? "World news" : deskName(desk)}, ${date}`;
    return {
      subScenario: title,
      news: {
        title, day, scope: story ? "event" : "day",
        briefing: story ? eventInWords(story, facts.data, wider.data) : dayInWords(halves),
        sources: unique(story ? [...story.sources, ...(facts.data?.sources ?? []), ...(wider.data?.sources ?? [])] : stories.flatMap((s) => s.sources.slice(0, 1))),
        ...(sub?.id === BRIEFING_SCENE && { way: "brief" }),
      },
    };
  };

  return { desk, day, open, setDay, stories, overview: events.data?.overview ?? "", story, pick, loading, queued, error, retry, waiting, scene };
}

// ─── Looking something up in the middle of a conversation ─────────────────────

/** Longer than this, and saying that it couldn't be checked beats the silence. */
const PATIENCE = 25_000;

/** What the latest reports say. Empty when they couldn't be reached. */
export async function lookUp(news: NewsSetup, question: string): Promise<{ found: string; sources: Source[] }> {
  try {
    const response = await apiFetch("/api/news/ask", {
      method: "POST", quiet: true, headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(PATIENCE),
      body: JSON.stringify({ subject: news.title, known: news.briefing.slice(0, 3000), question, day: localDay() }),
    });
    const { answer, sources } = await response.json() as { answer: string; sources: Source[] };
    return { found: answer, sources };
  } catch {
    return { found: "", sources: [] };
  }
}
