import type { SavedSession } from "../saved";
import type { RecallIdea } from "../subject/types";
import { fieldOf, FIELDS, type FieldId } from "./topics";

/**
 * Today's mix, worked out from the sessions this browser has saved: a few new topics from
 * the fields you've covered least, and past ones that are due. A topic comes back sooner
 * when you had it wrong, and later each time you get it right.
 */

/** New topics and reviews for a day. When a lot is due, there are fewer new ones, so old ones never pile up. */
const load = (due: number) => (due <= 3 ? { fresh: 3, reviews: 3 } : due <= 6 ? { fresh: 2, reviews: 4 } : { fresh: 1, reviews: 5 });

/** Days until a topic comes back, by how many times you've had it right. */
const WAIT = [1, 4, 14, 45, 120];
/** The share of a topic's ideas you need to have right. */
const GOOD = 0.6;

export type Known = {
  topic: string;
  /** The day it's due, and the day you last did it, at midnight. */
  due: number; last: number;
  /** Times you had it right. One slip takes two away. */
  run: number;
  /** The ideas from last time, the weakest first. */
  ideas: RecallIdea[];
};

export type MixItem = { kind: "new" | "review"; topic: string; field?: (typeof FIELDS)[number]; known?: Known; done: boolean; /** Started today and not scored yet. */ open?: SavedSession };

const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);
/** By the calendar, so a day with a clock change still counts as one. */
const addDays = (day: number, days: number) => { const d = new Date(day); d.setDate(d.getDate() + days); return d.getTime(); };
const same = (topic: string) => topic.trim().toLowerCase();

const WORTH: Record<string, number> = { solid: 1, shaky: 0.5, explored: 0.5 };

/** Everything you've been scored on, by topic. Views you defended aren't facts to recall, so they stay out. */
export function knownFrom(sessions: SavedSession[]): Map<string, Known> {
  const known = new Map<string, Known>();
  for (const { config, scores, updatedAt } of [...sessions].sort((a, b) => a.updatedAt - b.updatedAt)) {
    const ideas = scores?.subject?.ideas;
    if (!config.subject || config.subject.way === "defend" || !ideas?.length) continue;
    const { topic } = config.subject;
    const day = midnight(updatedAt);
    const before = known.get(same(topic));
    const good = ideas.reduce((sum, i) => sum + (WORTH[i.verdict] ?? 0), 0) / ideas.length >= GOOD;
    // Doing it again before it's due shows it's fresh, not that it has stuck.
    const early = before && day < before.due;
    const run = !good ? Math.max(0, (before?.run ?? 0) - 2) : !before ? 1 : early ? Math.max(1, before.run) : before.run + 1;
    known.set(same(topic), {
      topic: before?.topic ?? topic, run, last: day,
      due: early && good && before.run > 0 ? before.due : addDays(day, WAIT[good ? Math.min(run, WAIT.length - 1) : 0]),
      ideas: [...ideas].sort((a, b) => (WORTH[a.verdict] ?? 0) - (WORTH[b.verdict] ?? 0)).map(({ idea, right }) => ({ idea, right })),
    });
  }
  return known;
}

const hash = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};

export function mixFor(sessions: SavedSession[], now: number, chosen: FieldId[], swapped: string[]) {
  const today = midnight(now);
  const earlier = knownFrom(sessions.filter((s) => midnight(s.updatedAt) < today));
  const current = knownFrom(sessions);
  const todays = sessions.filter((s) => midnight(s.updatedAt) === today && s.config.subject);

  const item = (kind: MixItem["kind"], topic: string, known?: Known): MixItem => {
    const mine = todays.filter((s) => same(s.config.subject!.topic) === same(topic));
    const done = mine.some((s) => s.scores?.subject?.ideas.length && s.config.subject!.way !== "defend");
    return { kind, topic, field: fieldOf(topic), known, done, open: done ? undefined : mine.find((s) => !s.scores) };
  };

  // Everything here depends on what you knew before today, so the mix holds still all day.
  const covered = (topics: string[]) => topics.filter((t) => earlier.has(same(t))).length;
  const pick = (text: string) => hash(`${today}:${text}`);
  const queues = FIELDS.filter((f) => chosen.includes(f.id))
    .sort((a, b) => covered(a.topics) - covered(b.topics) || pick(a.id) - pick(b.id))
    .map((f) => f.topics.filter((t) => !earlier.has(same(t)) && !swapped.includes(t)).sort((a, b) => pick(a) - pick(b)))
    .filter((topics) => topics.length);
  const due = [...earlier.values()].filter((k) => k.due <= today).sort((a, b) => a.due - b.due || a.run - b.run);
  const aDay = load(due.length);
  const fresh: string[] = [];
  for (let round = 0; fresh.length < aDay.fresh && queues.some((q) => q.length > round); round++) {
    for (const queue of queues) if (queue[round] && fresh.length < aDay.fresh) fresh.push(queue[round]);
  }

  const later = [...current.values()].filter((k) => k.due > today).sort((a, b) => a.due - b.due);

  const days = new Set(sessions.filter((s) => s.config.subject && s.scores).map((s) => midnight(s.updatedAt)));
  let streak = 0;
  for (let day = days.has(today) ? today : addDays(today, -1); days.has(day); day = addDays(day, -1)) streak++;

  return {
    fresh: fresh.map((t) => item("new", t)),
    reviews: due.slice(0, aDay.reviews).map((k) => item("review", k.topic, k)),
    /** Due, but more than fits in a day. */
    waiting: Math.max(0, due.length - aDay.reviews),
    /** The next to come back after today. */
    next: later[0] as Known | undefined,
    covered: new Map(FIELDS.map((f) => [f.id, f.topics.filter((t) => current.has(same(t))).length])),
    known: current.size,
    streak,
  };
}

export type Mix = ReturnType<typeof mixFor>;
