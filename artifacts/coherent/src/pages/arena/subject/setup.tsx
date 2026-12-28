import type { CSSProperties } from "react";
import { GraduationCap, Sprout, TreeDeciduous } from "lucide-react";
import type { Level } from "./types";
import type { SubjectChoice } from "./use-subject";

const LEVELS: { id: Level; label: string; about: string; icon: typeof Sprout }[] = [
  { id: "new", label: "New to it", about: "Basics, in plain words", icon: Sprout },
  { id: "some", label: "Know the basics", about: "The how and the why", icon: TreeDeciduous },
  { id: "expert", label: "Know it well", about: "Edge cases and debates", icon: GraduationCap },
];

const TOPICS = [
  "How vaccines work", "Bayes' theorem", "Causes of the First World War", "Inflation and interest rates", "Contract law basics", "How the internet works",
  "Supply chains", "The trolley problem", "Photosynthesis", "Jazz harmony",
];
/** Things to take a side on, for the drill where you defend one. */
const CLAIMS = [
  "Nuclear power is the best answer to climate change", "Homework should be abolished", "Free will is an illusion", "Remote work beats the office",
  "Zoos do more good than harm", "Shakespeare is overrated",
];

/** Any topic, and how well you know it. */
export function SubjectSetupPanel({ subject, scene }: { subject: SubjectChoice; scene: string }) {
  const defending = scene === "subject-defend";
  return (
    <div className="space-y-6">
      <section>
        <label htmlFor="subject-topic" className="text-xl font-bold tracking-tight">{defending ? "What's your view?" : "What do you want to talk about?"}</label>
        <textarea
          id="subject-topic" rows={2} maxLength={400} value={subject.topic} onChange={(e) => subject.change({ topic: e.target.value })}
          placeholder={defending ? "A claim you'd stand behind, in any field" : "Any topic or concept, in any field"}
          className="field-sizing-content mt-3 block max-h-60 min-h-24 w-full resize-none rounded-3xl bg-white p-5 text-lg font-semibold leading-snug text-[#0D0D0D] outline-none placeholder:font-medium placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[var(--hue)]"
        />
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ideas">
          {(defending ? CLAIMS : TOPICS).map((topic) => (
            <li key={topic}>
              <button
                type="button" aria-pressed={subject.topic === topic} onClick={() => subject.change({ topic })}
                className="min-h-11 rounded-full bg-card px-4 py-2 text-left text-sm font-semibold leading-snug transition-colors hover:bg-muted aria-pressed:bg-[var(--hue)] aria-pressed:text-[#0D0D0D]"
              >
                {topic}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How well do you know it?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {LEVELS.map(({ id, label, about, icon: Icon }) => (
            <label key={id} className="ar-way sm:flex-col" style={{ "--on": "var(--hue)" } as CSSProperties}>
              <input type="radio" name="subject-level" className="sr-only" checked={subject.level === id} onChange={() => subject.change({ level: id })} />
              <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-base font-bold leading-tight">{label}</span>
                <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{about}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
