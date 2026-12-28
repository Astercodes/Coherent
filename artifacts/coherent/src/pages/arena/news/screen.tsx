import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import "./news.css";
import type { ArenaCategory, SubScenario } from "../data";
import { NewsDesk } from "./desk";
import { NewsEvent } from "./event";
import { HUE } from "./parts";
import type { EventRef } from "./types";
import { localDay, useBriefing, type News } from "./use-news";

export function NewsScreen({ news, room, onBack, onArgue, onOwn, children }: {
  news: News; room: ArenaCategory; onBack: () => void;
  onArgue: (format: SubScenario, event: EventRef, briefing: string) => void;
  onOwn: (event: EventRef, briefing: string) => void;
  /** What comes below the news, such as past sessions. */
  children?: ReactNode;
}) {
  const event = news.trail.at(-1);
  // Each event opens at its top, and so does the list you come back to.
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(event?.title);
  useEffect(() => {
    if (shown.current === event?.title) return;
    shown.current = event?.title;
    ref.current?.closest("main")?.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, [event?.title]);
  return (
    <div ref={ref} tabIndex={-1} className="outline-none" style={{ "--hue": HUE } as CSSProperties}>
      {event
        ? <NewsEvent key={event.title} event={event} news={news} formats={room.subScenarios} onArgue={onArgue} onOwn={onOwn} />
        : <NewsDesk news={news} onBack={onBack}>{children}</NewsDesk>}
    </div>
  );
}

/** The way in, on the Arena's front page, with today's top headlines. */
export function NewsBanner({ onClick }: { onClick: () => void }) {
  const { data } = useBriefing({ place: "world" }, localDay());
  const headlines = data?.stories.slice(0, 3) ?? [];
  return (
    <button type="button" onClick={onClick} className="nw-banner group relative grid w-full gap-6 overflow-hidden rounded-[2rem] p-6 text-left text-[#0D0D0D] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-white md:p-8 lg:grid-cols-2 lg:items-center lg:gap-10" style={{ background: HUE }}>
      <span className="block">
        <span className="block text-3xl font-bold leading-none tracking-tight md:text-4xl">World News</span>
        <span className="mt-3 block max-w-xl text-lg font-semibold leading-snug text-pretty">Every country, every industry, every day. Get the full story, ask about it, see what it's tied to, then argue it out.</span>
        <span className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0D0D0D] px-6 font-bold text-white">Open today's news <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" /></span>
      </span>
      {headlines.length > 0 && (
        <span className="ar-rise block divide-y-2 divide-[#0D0D0D]/15">
          {headlines.map((s) => <span key={s.headline} className="block py-3 text-lg font-bold leading-snug text-pretty">{s.headline}</span>)}
        </span>
      )}
    </button>
  );
}
