import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Person, type Expression } from "@/components/practice/person";
import { useWatchPointer } from "@/components/practice/ui";
import { KIND_LOOK } from "./look";
import type { Kind } from "./types";

/** The same news from four invented writers. A marked run is text, its kind, and what to call it. */
type Run = string | [string, Kind, string];
const TAKES: { name: string; style: string; color: string; face: Expression; runs: Run[] }[] = [
  { name: "Ines Okafor", style: "Plain", color: "#FFC72C", face: "resolute", runs: ["The bakery closes on Friday. ", ["Forty years, two ovens, one family.", "pattern", "Three counts, falling"]] },
  { name: "Tomás Lindqvist", style: "Warm", color: "#FF7AB8", face: "engaged", runs: ["For forty years our street has ", ["woken to", "phrase", "woken to …"], " the smell of bread. ", ["On Saturday it will need an alarm clock.", "pattern", "Picture, then a turn"]] },
  { name: "Maud Achterberg", style: "Dry", color: "#3DDC9F", face: "skeptical", runs: ["The bakery is closing, ", ["which is a pity, because", "phrase", "which is a pity, because …"], " it was the only thing on our street that ", ["rose", "word", "One word, two meanings"], " before noon."] },
  { name: "Ravi Castellanos", style: "Formal", color: "#FF6A4A", face: "neutral", runs: [["It is with regret that", "phrase", "It is with regret that …"], " we announce the ", ["closure", "word", "Exact noun"], " of the bakery, which has served this street for forty years."] },
];

/** A sheet of paper that each writer takes a turn at. */
export function FourWriters() {
  const [at, setAt] = useState(1);
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useWatchPointer(ref);
  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((i) => (i + 1) % TAKES.length), 6500);
    return () => clearInterval(t);
  }, [held]);
  const take = TAKES[at];
  const marks = take.runs.filter((r) => typeof r !== "string");
  let n = 0;
  return (
    <div ref={ref} className="wr-stage" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="wr-sheet wr-sheet-hero">
        <p className="text-[15px] font-bold text-black/60">One piece of news, four writers</p>
        <p key={at} className="wr-take">
          {take.runs.map((run, i) => {
            const [text, kind] = typeof run === "string" ? [run] : run;
            const words = text.split(/(?<= )/).map((w) => <span key={n} className="wr-word" style={{ "--n": n++ } as CSSProperties}>{w}</span>);
            return kind ? <mark key={i} className="wr-mark" style={{ "--hue": KIND_LOOK[kind].hue } as CSSProperties}>{words}</mark> : <Fragment key={i}>{words}</Fragment>;
          })}
        </p>
        <ul key={`k${at}`} className="wr-legend">
          {marks.map((m) => <li key={m[0]} className="ar-rise" style={{ "--hue": KIND_LOOK[m[1] as Kind].hue, "--i": n * 1.4 } as CSSProperties}><b>{KIND_LOOK[m[1] as Kind].one}</b> {m[2]}</li>)}
        </ul>
      </div>
      <div className="wr-bench" role="radiogroup" aria-label="Who writes it">
        {TAKES.map((t, i) => (
          <button key={t.name} type="button" role="radio" aria-checked={i === at} aria-label={`${t.name}, ${t.style}`} onClick={() => { setAt(i); setHeld(true); }}>
            <Person bust color={t.color} index={i + 1} emotion={i === at ? t.face : "bored"} />
            <span>{t.style}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
