import type { SessionConfig } from "../types";

export type Source = { url: string; title: string; site: string };

export type Story = { headline: string; what: string; matters: string; date: string; countries: string[]; sources: Source[] };

export type Briefing = {
  overview: string;
  stories: Story[];
  /** Stories tied to each other, by their place in the list. */
  links: { first: number; second: number; how: string }[];
  /** When it was put together. */
  at: string;
};

/** Which news you're looking at. The world, every topic and today unless you say otherwise. */
export type Desk = { place: string; topic?: string; about?: string };

/** One event of a day. */
export type EventRef = { title: string; day: string; place?: string };

export type Facts = {
  happened: { text: string; sources: Source[] }[];
  background: string;
  timeline: { when: string; what: string }[];
  people: { name: string; who: string }[];
  numbers: { figure: string; what: string }[];
  unsure: string[];
  sources: Source[];
};

export type Connection = { title: string; date: string; kind: "cause" | "result" | "related" | "echo"; how: string; sources: Source[] };

export type Wider = {
  matters: string;
  sides: { who: string; view: string }[];
  effects: { on: string; how: string }[];
  next: { what: string; when: string }[];
  connections: Connection[];
  questions: string[];
  sources: Source[];
};

/** What makes a session one about the news: one event, or a desk's whole day. */
export type NewsSetup = {
  title: string; day: string;
  /** What the people in the room know about it. */
  briefing: string;
  /** Missing from sessions saved before you could take a whole day. */
  scope?: "event" | "day";
  /** Set when you came to be told the news, not to argue about it. */
  way?: "brief";
  /** Where it was reported. */
  sources?: Source[];
};

export type NewsReview = {
  news?: {
    claims: { said: string; verdict: "backed" | "unsupported" | "wrong"; note: string }[];
    missed: string[];
  };
};

export type NewsScene = Pick<SessionConfig, "subScenario" | "news">;
