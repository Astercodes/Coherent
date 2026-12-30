import { useState, type CSSProperties } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { useLocation } from "wouter";
import { Confirm } from "@/components/practice/confirm";
import { deskLook } from "./look";
import { deletePiece } from "./saved";
import type { Piece } from "./types";
import { countWords } from "./words";

const FIRST = 6;
const when = (time: number) => new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const some = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function PastPieces({ title, pieces }: { title: string; pieces: Piece[] }) {
  const [, go] = useLocation();
  const [all, setAll] = useState(false);
  const [going, setGoing] = useState<Piece | null>(null);
  if (!pieces.length) return null;
  return (
    <section>
      <h2 className="px-1 text-2xl font-bold tracking-tight">{title}</h2>
      <ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(all ? pieces : pieces.slice(0, FIRST)).map((p) => {
          const { hue, icon: Icon } = deskLook(p.deskId);
          const last = p.drafts.at(-1);
          const words = countWords(p.draft);
          return (
            <li key={p.id} className="relative">
              <button type="button" onClick={() => go(`/writing/piece/${p.id}`)} className="ar-scene flex h-full w-full flex-col rounded-3xl bg-card p-5 text-left" style={{ "--hue": hue } as CSSProperties}>
                <span className="flex w-full items-start gap-3">
                  <Icon className="mt-0.5 h-6 w-6 shrink-0 text-[var(--hue)]" aria-hidden="true" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-lg font-bold leading-tight">{p.brief.title}</span>
                  {last && <span className="text-4xl font-bold leading-none tracking-tight" aria-label={`Score ${last.score.overall}`}>{last.score.overall}</span>}
                </span>
                <span className="mb-4 mt-3 line-clamp-2 font-serif leading-snug text-muted-foreground">{p.draft || last?.text || (p.chosen === null ? "Three writers are waiting for you to choose." : `${p.writers[p.chosen].name} has written theirs. Yours is next.`)}</span>
                <span className="mt-auto flex w-full items-center gap-x-4 pr-12 text-sm text-muted-foreground"><span>{when(p.updatedAt)}</span><span>{words ? some(words, "word") : p.drafts.length ? some(p.drafts.length, "draft") : ""}</span><ArrowRight className="ar-go ml-auto h-10 w-10 shrink-0 rounded-full p-2.5" aria-hidden="true" /></span>
              </button>
              <button type="button" onClick={() => setGoing(p)} aria-label={`Delete ${p.brief.title}`} className="absolute bottom-5 right-4 flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
            </li>
          );
        })}
      </ul>
      {!all && pieces.length > FIRST && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-12 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">Show all {pieces.length}</button>}
      {going && <Confirm title="Delete this piece?" action="Delete it" onClose={() => setGoing(null)} onConfirm={() => { deletePiece(going.id); setGoing(null); }}>“{going.brief.title}” and all its drafts will be gone from this browser. What you put in your word bank stays.</Confirm>}
    </section>
  );
}
