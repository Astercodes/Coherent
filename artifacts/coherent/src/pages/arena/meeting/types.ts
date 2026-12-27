export type AgendaItem = {
  title: string;
  /** Whether it has to end in a decision, or only be talked through. */
  kind: "decide" | "discuss";
  status: "open" | "settled" | "parked";
  /** What was decided or concluded. */
  outcome?: string;
  owner?: string;
  due?: string;
};

export type PlannedItem = Pick<AgendaItem, "title" | "kind">;

/** The agenda at one moment. `item` is the one being discussed, from 1. */
export type Board = { item: number; items: AgendaItem[]; /** You tried to end it with a decision still open. */ leaving?: true };

/** What makes a meeting its own kind of session. Without it, a meeting is an open conversation. */
export type MeetingSetup = {
  /** How long it is booked for. Null for as long as it takes. */
  minutes: number | null;
  agenda: PlannedItem[];
  /** Something one person knows and only says when they are asked. */
  held?: { name: string; what: string };
};

export type MeetingReview = {
  meeting?: {
    seconds: number;
    agenda: (AgendaItem & { note: string })[];
    /** Words spoken by each. You come first, without a name. */
    talk: { name: string | null; words: number }[];
    held?: { name: string; what: string; surfaced: boolean; note: string };
  };
};
