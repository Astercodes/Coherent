import { Check, Minus, Wrench, X } from "lucide-react";
import { Person, type EmotionState } from "@/components/practice/person";
import type { SessionConfig } from "../types";
import { timeInWords } from "./time";
import type { Deck, PitchReview } from "./types";
import { useSlideUrls } from "./use-material";

const VERDICTS: Record<"yes" | "maybe" | "no", { label: string; color: string; face: EmotionState; icon: typeof Check }> = {
  yes: { label: "Yes", color: "#22C55E", face: "impressed", icon: Check },
  maybe: { label: "Not yet", color: "#FFC72C", face: "skeptical", icon: Minus },
  no: { label: "No", color: "#FF4D2E", face: "hostile", icon: X },
};

/** What each person in the room decided. */
export function PanelVerdicts({ panel, pitch, config }: { panel: NonNullable<PitchReview["panel"]>; pitch: PitchReview["pitch"]; config: SessionConfig }) {
  const limit = config.pitch?.minutes;
  const time = pitch && pitch.seconds > 0 ? `You presented for ${Math.floor(pitch.seconds / 60)} min ${pitch.seconds % 60} s${limit ? ` of your ${timeInWords(limit)}` : ""}` : "";
  const cuts = pitch ? `${pitch.interruptions ? `${pitch.interruptions === 1 ? "someone cut in once" : `they cut in ${pitch.interruptions} times`}` : "nobody cut in"}` : "";
  return (
    <section className="rounded-3xl bg-card p-5 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight">Did you win them over?</h2>
      {pitch && <p className="mt-1 text-muted-foreground first-letter:uppercase">{[time, cuts].filter(Boolean).join(", and ")}.</p>}
      <ul className="mt-4 divide-y divide-border">
        {panel.map(({ name, verdict, reason }) => {
          const seat = config.participants.findIndex((p) => p.name === name);
          const { label, color, face, icon: Icon } = VERDICTS[verdict];
          return (
            <li key={name} className="flex items-start gap-4 py-4">
              <Person color={config.participants[seat]?.color ?? "#FFC72C"} index={Math.max(0, seat)} emotion={face} className="h-14 w-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-bold leading-tight">
                  {name}
                  <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm text-[#0D0D0D]" style={{ background: color }}><Icon className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {label}</span>
                </p>
                <p className="mt-1.5 leading-snug text-muted-foreground">{reason}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** One note for each slide you presented. */
export function SlideNotes({ notes, deck }: { notes: NonNullable<PitchReview["slides"]>; deck: Deck }) {
  const urls = useSlideUrls(deck.slides);
  return (
    <section className="rounded-3xl bg-card p-5 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight">Slide by slide</h2>
      <ul className="mt-5 grid gap-x-6 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
        {notes.filter((n) => deck.slides[n.slide - 1]).map(({ slide, verdict, note }) => {
          const strong = verdict === "strong";
          const Icon = strong ? Check : Wrench;
          return (
            <li key={slide}>
              <img src={urls[slide - 1]} alt={deck.slides[slide - 1].title || `Slide ${slide}`} className="aspect-video w-full rounded-xl bg-[#050505] object-contain" />
              <p className="mt-3 flex items-center gap-2 font-bold">
                <Icon className="h-5 w-5 shrink-0" strokeWidth={2.5} style={{ color: strong ? "#22C55E" : "#FFC72C" }} aria-hidden="true" /> Slide {slide}: {strong ? "worked" : "work on this"}
              </p>
              <p className="mt-1 leading-snug text-muted-foreground">{note}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
