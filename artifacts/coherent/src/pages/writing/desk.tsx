import { useState, type CSSProperties } from "react";
import { ArrowRight, Eye, PencilLine } from "lucide-react";
import { useLocation } from "wouter";
import { BackButton, DifficultyMeter } from "@/components/practice/ui";
import { DIFFICULTY_CONFIG } from "../arena/data";
import type { Desk } from "./briefs";
import { deskLook } from "./look";
import { PastPieces } from "./past";
import { usePieces } from "./saved";

/** A sheet with about as many lines as the piece will have. */
function LengthSheet({ words }: { words: number }) {
  const lines = Math.max(2, Math.min(12, Math.round(words / 42)));
  return <span className="wr-length" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <i key={i} style={{ width: i === lines - 1 ? "45%" : `${100 - ((i * 37) % 17)}%` }} />)}</span>;
}

export function DeskScreen({ desk }: { desk: Desk }) {
  const [, go] = useLocation();
  const { hue, icon: Icon } = deskLook(desk.id);
  const [level, setLevel] = useState("all");
  const mine = usePieces().filter((p) => p.deskId === desk.id);
  const levels = Object.keys(DIFFICULTY_CONFIG).filter((id) => desk.briefs.some((b) => b.level === id));
  const shown = desk.briefs.filter((b) => level === "all" || b.level === level);
  return (
    <div className="space-y-4" style={{ "--hue": hue } as CSSProperties}>
      <header className="ar-flood relative overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <Icon className="absolute -bottom-10 -right-6 h-56 w-56 opacity-15 md:h-80 md:w-80" strokeWidth={1.4} aria-hidden="true" />
        <div className="relative">
          <BackButton onClick={() => go("/writing")}>All desks</BackButton>
          <h1 className="mt-8 max-w-3xl text-4xl font-bold leading-[0.95] tracking-tight text-balance md:mt-14 md:text-7xl">{desk.name}</h1>
          <p className="mt-4 max-w-xl text-lg font-semibold leading-snug text-pretty">{desk.about}</p>
        </div>
      </header>

      <div className="ar-groups" role="radiogroup" aria-label="Difficulty">
        {["all", ...levels].map((id) => <button key={id} type="button" role="radio" aria-checked={level === id} onClick={() => setLevel(id)}>{id === "all" ? "All briefs" : DIFFICULTY_CONFIG[id as keyof typeof DIFFICULTY_CONFIG].label} <span>{id === "all" ? desk.briefs.length : desk.briefs.filter((b) => b.level === id).length}</span></button>)}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((b, i) => (
          <button key={b.id} type="button" onClick={() => go(`/writing/desk/${desk.id}/${b.id}`)} className="ar-scene ar-rise flex flex-col rounded-3xl bg-card p-5 text-left md:p-6" style={{ "--i": Math.min(i, 8) + 2 } as CSSProperties}>
            <span className="flex w-full items-start justify-between gap-4">
              <span className="text-2xl font-bold leading-tight tracking-tight text-balance">{b.title}</span>
              <LengthSheet words={b.words} />
            </span>
            <span className="mt-3 text-[15px] leading-snug text-muted-foreground text-pretty">{b.task}</span>
            <span className="mt-3 flex items-start gap-2 text-sm font-semibold leading-snug"><Eye className="mt-px h-4 w-4 shrink-0 text-[var(--hue)]" aria-hidden="true" /><span><span className="sr-only">Read by: </span>{b.reader}</span></span>
            <span className="mt-auto flex w-full items-center gap-x-5 pt-5 text-sm text-muted-foreground"><DifficultyMeter level={b.level} /><span>{b.words} words</span><ArrowRight className="ar-go ml-auto h-10 w-10 rounded-full p-2.5" aria-hidden="true" /></span>
          </button>
        ))}
        <button type="button" onClick={() => go(`/writing/desk/${desk.id}/own`)} className="ar-scene flex min-h-56 flex-col rounded-3xl bg-[var(--hue)] p-5 text-left text-[#0D0D0D] hover:!bg-white md:p-6">
          <PencilLine className="h-10 w-10" strokeWidth={1.9} aria-hidden="true" />
          <span className="mt-auto block pt-8 text-2xl font-bold leading-tight tracking-tight">Something else? Describe your own</span>
          <span className="mt-2 block text-[15px] font-semibold leading-snug text-pretty">Say what you need to write and who will read it.</span>
        </button>
      </div>
      <div className="pt-8 empty:hidden"><PastPieces title="What you've written here" pieces={mine} /></div>
    </div>
  );
}
