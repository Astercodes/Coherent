import { useEffect, useRef } from "react";
import { Redirect, useLocation } from "wouter";
import "@fontsource-variable/newsreader";
import "@/components/practice/practice.css";
import "../arena/arena.css";
import "./writing.css";
import { deskOf } from "./briefs";
import { DeskScreen } from "./desk";
import { WritingHome } from "./home";
import { Kept } from "./kept";
import { PieceScreen } from "./piece";
import { usePieces } from "./saved";
import { SetUp } from "./set-up";

/** The Writers' Room. Every step has its own address, so the browser's back button works. */
export default function Writing() {
  const [location] = useLocation();
  const [area = "", id, more] = location.split("/").slice(2);
  const pieces = usePieces();

  // The keyboard follows you to each new step.
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(location);
  useEffect(() => {
    if (shown.current === location) return;
    shown.current = location;
    ref.current?.focus({ preventScroll: true });
  }, [location]);

  const screen = () => {
    const desk = deskOf(id);
    if (area === "") return <WritingHome />;
    if (area === "kept") return <Kept />;
    if (area === "own") return <SetUp key="own" />;
    if (area === "desk" && desk && !more) return <DeskScreen key={desk.id} desk={desk} />;
    if (area === "desk" && desk && more === "own") return <SetUp key={`${desk.id}-own`} desk={desk} />;
    if (area === "desk" && desk) {
      const card = desk.briefs.find((b) => b.id === more);
      if (card) return <SetUp key={card.id} desk={desk} card={card} />;
    }
    if (area === "piece") {
      const piece = pieces.find((p) => p.id === id);
      if (piece) return <PieceScreen key={piece.id} piece={piece} />;
    }
    return <Redirect to="/writing" replace />;
  };
  return <div ref={ref} tabIndex={-1} className="pb-12 outline-none">{screen()}</div>;
}
