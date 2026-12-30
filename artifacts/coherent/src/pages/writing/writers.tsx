import { type CSSProperties } from "react";
import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { Person } from "@/components/practice/person";
import { useBusy } from "@/components/practice/workbench";
import { faceFor, WRITER_COLORS } from "./look";
import { useRoom } from "./room";
import { changePiece } from "./saved";
import type { Piece, Writer } from "./types";

/** Three writers and how each would begin. */
export function Writers({ piece }: { piece: Piece }) {
  const { ask, halt } = useRoom();
  const [busy, run] = useBusy();
  const choose = (i: number) => changePiece(piece.id, () => ({ chosen: i, step: "study" }));
  // Once one of them has written, or you have, they stay.
  const settled = Object.keys(piece.models).length > 0 || piece.drafts.length > 0 || Boolean(piece.draft);
  const others = () => run(async () => {
    const d = await ask<{ writers: Writer[] }>("open", { brief: piece.brief, wish: piece.wish, met: piece.writers.map((w) => w.name) });
    if (d) changePiece(piece.id, () => ({ writers: d.writers, chosen: null }));
  });
  return (
    <div>
      <h1 className="max-w-3xl text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">Who do you want to learn from?</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground text-pretty"><b className="text-foreground">{piece.brief.title}.</b> {piece.brief.task}</p>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {piece.writers.map((w, i) => (
          <li key={w.name} className="flex">
            <button type="button" onClick={() => choose(i)} disabled={busy} className="wr-writer ar-rise group" style={{ "--who": WRITER_COLORS[i % 3], "--i": i * 3 } as CSSProperties}>
              <span className="wr-desk-top" aria-hidden="true"><Person bust color={WRITER_COLORS[i % 3]} index={i + 1} emotion={faceFor(w.face)} /></span>
              <span className="wr-sheet wr-sheet-opening">{w.opening}</span>
              <span className="flex flex-1 flex-col p-5 md:p-6">
                <span className="text-2xl font-bold leading-tight tracking-tight">{w.name}</span>
                <span className="mt-1.5 leading-snug text-muted-foreground">{w.known}</span>
                <span className="mt-4 font-semibold leading-snug">{w.voice}</span>
                <span className="mt-4 mb-6 block space-y-1.5 text-[15px] text-muted-foreground">{w.habits.map((h) => <span key={h} className="flex gap-2"><i className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--who)]" />{h}</span>)}</span>
                <span className="wr-choose">{piece.models[i] ? "Read their piece" : `Learn from ${w.name.split(" ")[0]}`} <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" /></span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!settled && <button type="button" onClick={others} disabled={busy} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}{busy ? "Looking for others" : "Show me three others"}</button>}
      {halt}
    </div>
  );
}
