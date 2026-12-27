import { useEffect, useRef, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Person } from "@/components/practice/person";
import type { Participant } from "../data";
import type { Line, SessionMessage } from "../types";
import type { Deck } from "./types";
import { useSlideUrls } from "./use-material";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Who is asking about the slide on screen, if anyone. */
export function askerOf(messages: SessionMessage[], slide: number): Line | null {
  const last = messages.at(-1);
  return last?.role === "line" && last.line.slide === slide ? last.line : null;
}

export function AskedAbout({ asker, participants }: { asker: Line; participants: Participant[] }) {
  const seat = participants.findIndex((p) => p.id === asker.speakerId);
  return (
    <p className="ar-asked" role="status">
      <Person color={participants[seat]?.color ?? "#FFFFFF"} index={Math.max(0, seat)} className="h-7 w-7 shrink-0" />
      <span className="truncate">{asker.name} is asking about slide {asker.slide}</span>
    </p>
  );
}

/** The slide everyone is looking at, and the rest of the deck under it. */
export function DeckStage({ deck, slide, onTurn }: { deck: Deck; slide: number; onTurn: (slide: number) => void }) {
  const urls = useSlideUrls(deck.slides);
  const strip = useRef<HTMLOListElement>(null);
  const before = useRef(slide);
  const from = slide >= before.current ? 1 : -1;
  useEffect(() => { before.current = slide; }, [slide]);

  // Moves the strip, not the page.
  useEffect(() => {
    const list = strip.current;
    const item = list?.children[slide - 1] as HTMLElement | undefined;
    if (list && item) list.scrollTo({ left: item.offsetLeft - list.offsetLeft - (list.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
  }, [slide, urls]);

  const title = deck.slides[slide - 1]?.title;
  const count = deck.slides.length;

  return (
    <section aria-label="Your slides" className="shrink-0">
      <div className="ar-screen">
        {urls[slide - 1] && <img key={slide} src={urls[slide - 1]} alt={title || `Slide ${slide}`} style={{ "--from": from } as CSSProperties} />}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={() => onTurn(slide - 1)} disabled={slide <= 1} aria-label="Previous slide" title="Previous slide" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card transition-colors enabled:hover:bg-muted disabled:opacity-40"><ChevronLeft className="h-6 w-6" /></button>
        <ol ref={strip} className="ar-strip min-w-0 flex-1">
          {urls.map((url, i) => (
            <li key={url} data-on={i + 1 === slide || undefined}>
              <button type="button" onClick={() => onTurn(i + 1)} aria-label={`Go to slide ${i + 1}${deck.slides[i]?.title ? `, ${deck.slides[i].title}` : ""}`} aria-current={i + 1 === slide || undefined}>
                <img src={url} alt="" /><b>{i + 1}</b>
              </button>
            </li>
          ))}
        </ol>
        <span className="hidden shrink-0 text-sm font-bold tabular-nums text-muted-foreground sm:block">{slide}/{count}</span>
        <button type="button" onClick={() => onTurn(slide + 1)} disabled={slide >= count} aria-label="Next slide" title="Next slide" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-[#0D0D0D] transition-colors enabled:hover:bg-white disabled:bg-card disabled:text-foreground disabled:opacity-40"><ChevronRight className="h-6 w-6" /></button>
      </div>
    </section>
  );
}

const QUESTIONS = 8;

/** Your time to present, then how far the questions have got. */
export function PitchClock({ seconds, minutes, questions = false, asked = 0, doing = "Presenting" }: { seconds: number; minutes: number | null; questions?: boolean; asked?: number; doing?: string }) {
  const limit = minutes ? Math.round(minutes * 60) : null;
  const used = limit ? Math.min(1, seconds / limit) : 0;
  const color = used < 0.75 ? "#22C55E" : used < 1 ? "#FFC72C" : "#FF4D2E";
  const left = limit ? limit - seconds : 0;
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-card px-4 py-2 text-sm font-semibold md:px-5 md:py-3">
      <span className="shrink-0 text-base font-bold tabular-nums">{clock(seconds)}</span>
      {questions ? (
        <span className="flex flex-1 gap-1" aria-hidden="true">
          {Array.from({ length: QUESTIONS }, (_, i) => <span key={i} className="h-2.5 flex-1 rounded-full transition-colors duration-500" style={{ background: i < asked ? "#FFC72C" : "hsl(var(--muted))" }} />)}
        </span>
      ) : (
        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <span className="block h-full origin-left rounded-full transition-[transform,background-color] duration-1000 ease-linear" style={{ background: color, transform: `scaleX(${used})` }} />
        </span>
      )}
      <span className="shrink-0 tabular-nums">
        {questions ? "Questions" : !limit ? doing : left > 0 ? `${clock(left)} left` : "Time's up"}
      </span>
    </div>
  );
}
