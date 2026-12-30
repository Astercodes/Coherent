import { useEffect, useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { useLocation } from "wouter";
import { BackButton } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { Feedback } from "./feedback";
import { deskOf } from "./briefs";
import { deskLook } from "./look";
import { changePiece } from "./saved";
import { Study } from "./study";
import { STEPS, type Piece, type Step } from "./types";
import { Write } from "./write";
import { Writers } from "./writers";

const NAMES: Record<Step, string> = { writers: "Writers", study: "Study", write: "Write", feedback: "Feedback" };

/** One piece of writing, from meeting the writers to hearing about your draft. */
export function PieceScreen({ piece }: { piece: Piece }) {
  const [, go] = useLocation();
  const { hue } = deskLook(piece.deskId);
  const desk = deskOf(piece.deskId);
  const at = STEPS.indexOf(piece.step);
  const goTo = (step: Step) => changePiece(piece.id, () => ({ step }));
  const ready: Record<Step, boolean> = {
    writers: true, study: piece.chosen !== null, write: piece.chosen !== null && Boolean(piece.models[piece.chosen]), feedback: piece.drafts.length > 0,
  };

  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(piece.step);
  useEffect(() => {
    if (shown.current === piece.step) return;
    shown.current = piece.step;
    top.current?.closest("main")?.scrollTo(0, 0);
    top.current?.focus({ preventScroll: true });
  }, [piece.step]);

  return (
    <div ref={top} tabIndex={-1} className="outline-none" style={{ "--hue": hue } as CSSProperties}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <BackButton onClick={() => go(desk ? `/writing/desk/${desk.id}` : "/writing")} className="text-muted-foreground hover:text-foreground">{desk?.name ?? "All desks"}</BackButton>
        <nav className="wr-steps" aria-label="Steps">
          {STEPS.map((s, i) => <button key={s} type="button" disabled={!ready[s]} aria-current={s === piece.step ? "step" : undefined} onClick={() => goTo(s)} className={cn(i < at && "wr-step-done")}>{i < at && ready[s] && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}{NAMES[s]}</button>)}
        </nav>
      </div>
      {piece.step === "writers" || piece.chosen === null ? <Writers piece={piece} />
        : piece.step === "study" || !piece.models[piece.chosen] ? <Study key={piece.chosen} piece={piece} index={piece.chosen} onWrite={() => goTo("write")} />
        : piece.step === "write" || !piece.drafts.length ? <Write key={piece.chosen} piece={piece} index={piece.chosen} model={piece.models[piece.chosen]} />
        : <Feedback piece={piece} onStep={goTo} />}
    </div>
  );
}
