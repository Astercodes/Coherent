import type { CSSProperties } from "react";
import { Person } from "@/components/practice/person";
import type { SessionConfig } from "../types";
import { timeInWords } from "../pitch/time";
import { OwnerAndDate, StatusMark } from "./board";
import type { MeetingReview } from "./types";

const YOU = "#FF4D2E";

/** The minutes: what was decided, who does it and by when. */
export function Minutes({ meeting, config }: { meeting: NonNullable<MeetingReview["meeting"]>; config: SessionConfig }) {
  const { agenda, talk, held, seconds } = meeting;
  const booked = config.meeting?.minutes;
  const settled = agenda.filter((i) => i.status === "settled").length;
  const total = Math.max(1, talk.reduce((sum, t) => sum + t.words, 0));
  const seatOf = (name: string | null) => config.participants.findIndex((p) => p.name === name);
  const teller = held ? seatOf(held.name) : -1;

  return (
    <>
      <section className="rounded-3xl bg-card p-5 md:p-8">
        <h2 className="text-2xl font-bold tracking-tight">The minutes</h2>
        <p className="mt-1 text-muted-foreground">{settled} of {agenda.length} settled in {Math.floor(seconds / 60)} min {seconds % 60} s{booked ? `, with ${timeInWords(booked)} booked` : ""}.</p>
        <ol className="mt-4 divide-y divide-border">
          {agenda.map((item, i) => (
            <li key={i} className="flex items-start gap-4 py-5">
              <StatusMark item={item} number={i + 1} />
              <div className="grid min-w-0 flex-1 gap-x-10 gap-y-3 pt-0.5 md:grid-cols-2">
                <div>
                  <p className="text-lg font-bold leading-snug">{item.title}</p>
                  <p className="mt-1 leading-snug">{item.outcome ?? (item.status === "parked" ? "Parked for another time." : item.kind === "decide" ? "No decision." : "Left open.")}</p>
                  <OwnerAndDate item={item} className="mt-2" />
                </div>
                {item.note && <p className="leading-snug text-muted-foreground">{item.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-card p-5 md:p-8">
        <h2 className="text-2xl font-bold tracking-tight">Who did the talking</h2>
        <ul className="mt-5 space-y-4">
          {talk.map(({ name, words }, i) => {
            const seat = seatOf(name);
            const color = name ? config.participants[seat]?.color ?? "#FFC72C" : YOU;
            const share = Math.round((words / total) * 100);
            return (
              <li key={name ?? "you"} className="flex items-center gap-4">
                <Person color={color} index={Math.max(0, seat)} className="h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="flex justify-between gap-3 font-bold"><span className="truncate">{name ?? "You"}</span> <span className="tabular-nums">{words ? `${share}%` : "Never spoke"}</span></p>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="ar-fill h-full rounded-full" style={{ width: `${share}%`, background: color, "--i": i } as CSSProperties} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {held && (
        <section className="flex flex-col gap-5 rounded-3xl bg-card p-5 sm:flex-row sm:items-start md:p-8">
          <Person color={config.participants[teller]?.color ?? "#FFC72C"} index={Math.max(0, teller)} emotion={held.surfaced ? "nodding" : "confused"} className="h-16 w-16 shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-balance">{held.surfaced ? `You got ${held.name} to speak up` : `What ${held.name} didn't tell you`}</h2>
            <p className="mt-2 text-lg font-semibold leading-snug">{held.what}</p>
            {held.note && <p className="mt-2 leading-snug text-muted-foreground">{held.note}</p>}
          </div>
        </section>
      )}
    </>
  );
}
