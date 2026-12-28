import { useCallback, useState } from "react";
import type { SubScenario } from "../data";
import type { Level, SubjectSetup, Way } from "./types";

export type SubjectDraft = { topic: string; level: Level };
export type SubjectChoice = SubjectDraft & { change: (next: Partial<SubjectDraft>) => void };

/** What you want to talk about, and how well you know it. Kept while you look at the ways to drill it. */
export function useSubject(): SubjectChoice {
  const [draft, setDraft] = useState<SubjectDraft>({ topic: "", level: "some" });
  const change = useCallback((next: Partial<SubjectDraft>) => setDraft((d) => ({ ...d, ...next })), []);
  return { ...draft, change };
}

const WAYS: Record<string, Way> = {
  "subject-learn": "learn",  "subject-discuss": "discuss", "subject-explain": "explain", "subject-exam": "exam", "subject-defend": "defend",
};

const TITLE = 80;

/** What a drill adds to its scene. The topic becomes the title, so it's how you find the session again. */
export function subjectScene({ topic, level }: SubjectDraft, sub: SubScenario): { arenaType: string; subScenario: string; subject: SubjectSetup } {
  const named = topic.replace(/\s+/g, " ").trim();
  const title = named.length > TITLE ? `${named.slice(0, TITLE - 1).trimEnd()}…` : named;
  return { arenaType: `Subject drill: ${sub.label}`, subScenario: title, subject: { topic: named, level, way: WAYS[sub.id] ?? "discuss" } };
}

export const topicMissing = ({ topic }: SubjectDraft) => (topic.trim() ? null : "Name a topic first");
