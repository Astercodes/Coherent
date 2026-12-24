import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { LabId } from "./look";

const INK = "#0D0D0D";

/** A small world for each lab, drawn as what you do there. The parts with `ob-move` move when the parent is hovered. */
const WORLDS: Record<LabId | "mining" | "notes", ReactNode> = {
  // An eye that looks around.
  observation: <><circle cx="24" cy="24" r="20" fill={INK} /><circle cx="24" cy="24" r="12" fill="#fff" /><circle className="ob-move ob-look" cx="24" cy="24" r="6" fill={INK} /></>,
  // A world and its reflection in water.
  reflection: <><path d="M4 23a20 20 0 0 1 40 0z" fill={INK} /><g className="ob-move ob-ripple" fill="#fff"><path d="M4.4 27h39.2a20 20 0 0 1-1.6 5H6z" /><path d="M8.5 35.5h31a20 20 0 0 1-4.5 4.5H13a20 20 0 0 1-4.5-4.5z" /></g></>,
  // A question that keeps coming back.
  socratic: <><path d="M24 4a20 20 0 1 1-9.5 37.6L5 44l2.4-9A20 20 0 0 1 24 4z" fill={INK} /><path className="ob-move ob-tilt" d="M18.5 19a5.5 5.5 0 1 1 8 5c-1.800 1-2.5 2-2.5 4M24 33.2v.1" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>,
  // Ideas in orbit around one another.
  concept: <><circle cx="24" cy="24" r="10" fill={INK} /><g className="ob-move ob-orbit"><circle cx="24" cy="24" r="18" fill="none" stroke={INK} strokeWidth="2.5" /><circle cx="24" cy="6" r="5" fill="#fff" /><circle cx="39.6" cy="33" r="5" fill="#fff" /><circle cx="8.4" cy="33" r="5" fill={INK} /></g></>,
  // Two worlds that meet.
  connection: <><circle className="ob-move ob-left" cx="17" cy="24" r="14" fill={INK} /><circle className="ob-move ob-right" cx="31" cy="24" r="14" fill="#fff" /><path d="M24 11.9a14 14 0 0 1 0 24.2 14 14 0 0 1 0-24.2z" fill={INK} /></>,
  // Three peaks, one harder than the next.
  challenge: <><path d="M2 42 13 26l11 16z" fill={INK} /><path d="M12 42 26 14l14 28z" fill={INK} /><g className="ob-move ob-flag"><path d="M26 14V3" stroke={INK} strokeWidth="2.5" strokeLinecap="round" /><path d="M27 3l12 4.5L27 12z" fill="#fff" /></g><path d="M28 42l9-14 9 14z" fill="#fff" /></>,
  // A world in pieces, coming back together.
  reconstruction: <><path d="M22 22H4A20 20 0 0 1 22 4z" fill={INK} /><path d="M26 26h18a20 20 0 0 1-18 18z" fill={INK} /><path d="M22 26v18A20 20 0 0 1 4 26z" fill={INK} /><path className="ob-move ob-piece" d="M26 22V4a20 20 0 0 1 18 18z" fill="#fff" /></>,
  // Day against night.
  debate: <g className="ob-move ob-turn"><circle cx="24" cy="24" r="20" fill={INK} /><path d="M24 4a20 20 0 0 1 0 40 10 10 0 0 1 0-20 10 10 0 0 0 0-20z" fill="#fff" /><circle cx="24" cy="14" r="3" fill="#fff" /><circle cx="24" cy="34" r="3" fill={INK} /></g>,
  // A ringed world with a spark.
  creation: <><circle cx="24" cy="25" r="13" fill={INK} /><path d="M6 32c-5 7 9 4 21-3S47 13 42 11" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><path className="ob-move ob-spark" d="M10 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={INK} /></>,
  // The stone that stays.
  wisdom: <g className="ob-move ob-tilt"><path d="M12 7h24l9 12-21 24L3 19z" fill={INK} /><path d="M16 19h16l-8 17z" fill="#fff" /></g>,
  // A crystal picked out of the rock.
  mining: <><circle cx="24" cy="24" r="20" fill={INK} /><path className="ob-move ob-spark" d="M24 9l4.2 10.800L39 24l-10.800 4.2L24 39l-4.2-10.800L9 24l10.800-4.2z" fill="#fff" /></>,
  notes: <><path d="M8 4h32v28L28 44H8z" fill={INK} /><path d="M28 44V32h12z" fill="#fff" /><path className="ob-move ob-write" d="M15 14h18M15 22h11" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /></>,
};

export function Glyph({ id, className }: { id: keyof typeof WORLDS; className?: string }) {
  return <svg viewBox="0 0 48 48" className={cn("shrink-0 overflow-visible", className)} aria-hidden="true">{WORLDS[id]}</svg>;
}
