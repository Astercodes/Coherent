import { useState } from "react";
import { ArrowRight, CalendarClock, Check, ChevronDown, CirclePause, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionConfig, SessionMessage } from "../types";
import type { AgendaItem, Board, MeetingSetup } from "./types";

/** The agenda as it stands, read from what was said. */
export function boardOf(messages: SessionMessage[], { agenda }: MeetingSetup): Board {
  const last = messages.findLast((m) => m.role === "user" && m.board);
  return (last?.role === "user" && last.board) || { item: 1, items: agenda.map((i) => ({ ...i, status: "open" })) };
}

/** Who takes a decision on, and by when. Says so when nobody does. */
export function OwnerAndDate({ item, className }: { item: AgendaItem; className?: string }) {
  if (item.status !== "settled" || (item.kind === "discuss" && !item.owner && !item.due)) return null;
  return (
    <span className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold", className)}>
      <span className={cn("inline-flex items-center gap-1.5", !item.owner && "text-secondary")}><UserRound className="h-4 w-4 shrink-0" aria-hidden="true" /> {item.owner ?? "No owner"}</span>
      <span className={cn("inline-flex items-center gap-1.5", !item.due && "text-secondary")}><CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" /> {item.due ?? "No date"}</span>
    </span>
  );
}

export function StatusMark({ item, number, now = false }: { item: AgendaItem; number: number; now?: boolean }) {
  const { status } = item;
  return (
    <span
      key={status}
      className={cn("ar-mark flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold tabular-nums", status === "settled" ? "bg-[#22C55E] text-[#0D0D0D]" : now ? "bg-secondary text-[#0D0D0D]" : "bg-muted")}
    >
      {status === "settled" ? <Check className="h-5 w-5" strokeWidth={3} aria-label="Settled" /> : status === "parked" ? <CirclePause className="h-5 w-5" aria-label="Parked" /> : number}
    </span>
  );
}

/** The agenda during the meeting. On a phone it shows the current item, and opens to show the rest. */
export function AgendaBoard({ board, config, messages, busy, onSay }: {
  board: Board; config: SessionConfig; messages: SessionMessage[]; busy: boolean;
  /** Says something for you, as if you'd said it. */
  onSay: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const settled = board.items.filter((i) => i.status === "settled").length;
  const heard = new Set(messages.flatMap((m) => (m.role === "line" ? [m.line.speakerId] : [])));
  const quiet = config.participants.filter((p) => !heard.has(p.id));

  return (
    <section aria-label="Agenda" className={cn("ar-agenda shrink-0 rounded-2xl bg-card p-3 md:p-4 xl:max-h-[46vh] xl:overflow-y-auto", open && "max-h-[50vh] overflow-y-auto")}>
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="font-bold">Agenda</h2>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-muted-foreground xl:hidden">
          {settled} of {board.items.length} settled <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <span className="hidden text-sm font-semibold text-muted-foreground xl:block">{settled} of {board.items.length} settled</span>
      </div>
      <ol className="mt-1 space-y-1 xl:mt-2">
        {board.items.map((item, i) => {
          const now = board.item === i + 1;
          return (
            <li key={i} aria-current={now || undefined} className={cn("items-start gap-3 rounded-xl p-2 transition-colors", now ? "flex bg-muted" : open ? "flex" : "hidden xl:flex")}>
              <StatusMark item={item} number={i + 1} now={now} />
              <div className="min-w-0 flex-1 pt-1">
                <p className="font-bold leading-snug">{item.title} <span className="ml-1 text-sm font-semibold text-muted-foreground">{item.status === "parked" ? "Parked" : item.kind === "decide" ? "Decide" : "Discuss"}</span></p>
                {item.outcome && <p className="mt-0.5 text-[15px] leading-snug text-muted-foreground">{item.outcome}</p>}
                <OwnerAndDate item={item} className="mt-1.5" />
              </div>
              {now
                ? item.status === "open" && <button type="button" disabled={busy} onClick={() => onSay(`Let's park "${item.title}" for now and pick it up after this meeting.`)} className="min-h-9 shrink-0 rounded-full bg-card px-3.5 text-sm font-bold transition-colors enabled:hover:bg-background disabled:opacity-40">Park it</button>
                : item.status !== "settled" && <button type="button" disabled={busy} onClick={() => onSay(`Let's move on to item ${i + 1}: ${item.title}`)} aria-label={`Move on to item ${i + 1}, ${item.title}`} title="Move on to this" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted transition-colors enabled:hover:bg-secondary enabled:hover:text-[#0D0D0D] disabled:opacity-40"><ArrowRight className="h-4 w-4" /></button>}
            </li>
          );
        })}
      </ol>
      {quiet.length > 0 && <p className={cn("mt-2 px-2 text-sm font-semibold text-muted-foreground", !open && "hidden xl:block")}>Not heard from yet: {quiet.map((p) => p.name).join(", ")}</p>}
    </section>
  );
}
