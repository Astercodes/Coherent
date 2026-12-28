import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import "./news.css";
import type { ArenaCategory, SubScenario } from "../data";
import { roomLook } from "../look";
import { NewsDesk } from "./desk";
import { NewsEvent } from "./event";
import type { EventRef } from "./types";
import type { News } from "./use-news";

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
    <div ref={ref} tabIndex={-1} className="outline-none" style={{ "--hue": roomLook(room.id).hue } as CSSProperties}>
      {event
        ? <NewsEvent key={event.title} event={event} news={news} formats={room.subScenarios} onArgue={onArgue} onOwn={onOwn} />
        : <NewsDesk news={news} onBack={onBack}>{children}</NewsDesk>}
    </div>
  );
}
