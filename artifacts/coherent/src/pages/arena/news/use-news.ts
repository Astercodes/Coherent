import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { findPlace, findTopic } from "@workspace/world-desks";
import { apiFetch, RequestError } from "@/lib/api";
import type { SubScenario } from "../data";
import type { Briefing, Desk, EventRef, Facts, NewsScene, Wider } from "./types";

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

/** A date that may be only a year or a month. */
export const sayDate = (date: string) => {
  const [year, month, day] = date.split("-");
  if (!month) return year;
  return new Date(`${date}${day ? "" : "-01"}T12:00:00`).toLocaleDateString(undefined, { ...(day && { day: "numeric" }), month: "short", year: "numeric" });
};

export const deskKey = ({ place, topic, about }: Desk) => [place, topic ?? "", (about ?? "").toLowerCase()].join("|");

export const placeName = (id: string) => findPlace(id)?.name ?? "The world";

export function deskName({ place, topic, about }: Desk) {
  const what = about ? `“${about}”` : findTopic(topic)?.name;
  return place === "world" ? what ?? "The world" : what ? `${what}, ${placeName(place)}` : placeName(place);
}

// ─── The desks you follow, kept in this browser ───────────────────────────────

const FOLLOWED = "coherent:news-desks";
const MOST = 24;

function readFollowed(): Desk[] {
  try {
    const saved = JSON.parse(localStorage.getItem(FOLLOWED) ?? "[]") as Desk[];
    return Array.isArray(saved) ? saved.filter((d) => findPlace(d?.place) && (!d.topic || findTopic(d.topic))) : [];
  } catch {
    return [];
  }
}

export type News = ReturnType<typeof useNews>;

/** Where you are in the news. It outlives the screen, so you come back from an argument to the event it was about. */
export function useNews() {
  const [desk, setDesk] = useState<Desk>({ place: "world" });
  const [day, setDay] = useState(localDay);
  /** The events you opened, one from the other. The last is on screen. */
  const [trail, setTrail] = useState<EventRef[]>([]);
  const [followed, setFollowed] = useState(readFollowed);
  /** A way to argue it out that you chose before the event. */
  const [format, setFormat] = useState<SubScenario | null>(null);

  const open = useCallback((next: Desk) => { setDesk(next); setTrail([]); }, []);
  const openEvent = useCallback((event: EventRef) => setTrail((t) => {
    const at = t.findIndex((e) => e.title === event.title);
    return at >= 0 ? t.slice(0, at + 1) : [...t, event];
  }), []);
  const back = useCallback(() => setTrail((t) => t.slice(0, -1)), []);
  const toggleFollow = useCallback((d: Desk) => setFollowed((all) => {
    const key = deskKey(d);
    const next = all.some((f) => deskKey(f) === key) ? all.filter((f) => deskKey(f) !== key) : [d, ...all].slice(0, MOST);
    try { localStorage.setItem(FOLLOWED, JSON.stringify(next)); } catch { /* It lasts until you leave. */ }
    return next;
  }), []);

  return useMemo(() => ({ desk, day, trail, followed, format, open, setDay, openEvent, back, setTrail, toggleFollow, setFormat }), [desk, day, trail, followed, format, open, openEvent, back, toggleFollow]);
}

// ─── Fetching ─────────────────────────────────────────────────────────────────

const ask = async <T,>(path: string, params: Record<string, string | undefined>): Promise<T> => {
  const given = Object.entries(params).filter((p): p is [string, string] => Boolean(p[1]));
  return (await apiFetch(`/api/news/${path}?${new URLSearchParams(given)}`, { quiet: true })).json() as Promise<T>;
};

/** The news can be looked up only so often. When it's busy, waiting your turn beats being told to try again. */
export const wait = {
  retry: (tries: number, error: Error) => error instanceof RequestError && error.status === 503 && tries < 3,
  retryDelay: 20_000,
};

// The page shows what went wrong itself, with a way to try again.
const calm = { ...wait, throwOnError: false, staleTime: 30 * 60_000, gcTime: 2 * 3_600_000, refetchOnWindowFocus: false } as const;

/** `fields` is the second half of a day with no topic: business, science, culture and sport. */
export const useBriefing = ({ place, topic, about }: Desk, day: string, half?: "fields", enabled = true) => useQuery({
  queryKey: ["news", "briefing", place, topic, about, day, half], queryFn: () => ask<Briefing>("briefing", { place, topic, about, day, half }), enabled, ...calm,
});

export const useFacts = ({ title, day, place }: EventRef) => useQuery({ queryKey: ["news", "facts", title, day, place], queryFn: () => ask<Facts>("event/facts", { title, day, place }), ...calm });
export const useWider = ({ title, day, place }: EventRef) => useQuery({ queryKey: ["news", "wider", title, day, place], queryFn: () => ask<Wider>("event/wider", { title, day, place }), ...calm });

// ─── What you've read, for a question or an argument ──────────────────────────

/** An event in words. The server takes 6,000 characters, so what matters most comes first. */
export const inWords = (facts?: Facts, wider?: Wider) => [
  facts?.happened.map((p) => p.text).join("\n"),
  facts?.numbers.length && `Figures: ${facts.numbers.map((n) => `${n.figure}, ${n.what}`).join("; ")}`,
  wider?.sides.length && `Sides: ${wider.sides.map((s) => `${s.who}: ${s.view}`).join(" ")}`,
  facts?.unsure.length && `Not certain: ${facts.unsure.join(" ")}`,
  facts?.background && `Background: ${facts.background}`,
  wider?.effects.length && `Effects: ${wider.effects.map((e) => `${e.on}: ${e.how}`).join(" ")}`,
  wider?.connections.length && `Tied to: ${wider.connections.map((c) => `${c.title} (${c.date}): ${c.how}`).join(" ")}`,
  wider?.next.length && `Next: ${wider.next.map((n) => `${n.what} (${n.when})`).join("; ")}`,
].filter(Boolean).join("\n").slice(0, 6000);

/** What the news adds to a scene. The event becomes the title, so it's how you find the session again. */
export const newsScene = (sub: SubScenario, event: EventRef, briefing: string): NewsScene => ({
  arenaType: `World News: ${sub.label}`, subScenario: event.title, news: { title: event.title, day: event.day, briefing },
});
