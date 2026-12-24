import type { CSSProperties } from "react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";

const PILES = [
  { x: 18, books: [["#FF6A4A", 118, 0], ["#5AA2FF", 132, -8], ["#FFFFFF", 104, 10], ["#B98CFF", 124, 2]] },
  { x: 402, books: [["#B98CFF", 126, 0], ["#FF7AB8", 108, 12], ["#FFC72C", 134, -6], ["#FF6A4A", 96, 16], ["#5AA2FF", 116, 4], ["#FFFFFF", 88, 14]] },
] as const;

/** Someone deep in a book, between two piles that grow. Their eyes follow the lines and the page turns. */
export function Reading({ className }: { className?: string }) {
  return (
    <div className={cn("lb-reading", className)} aria-hidden="true">
      <svg viewBox="0 0 560 330" className="absolute inset-0 h-full w-full overflow-visible">
        {PILES.map((pile, p) => pile.books.map(([color, width, dx], i) => (
          <g key={`${p}-${i}`} className="lb-drop" style={{ "--i": i * 2 + p } as CSSProperties}>
            <rect x={pile.x + dx} y={330 - (i + 1) * 30} width={width} height="28" rx="4" fill={color} />
            <rect x={pile.x + dx + 14} y={330 - (i + 1) * 30} width="7" height="28" fill="#0D0D0D" />
            <rect x={pile.x + dx + width - 24} y={330 - (i + 1) * 30} width="7" height="28" fill="#0D0D0D" />
          </g>
        )))}
      </svg>
      <Person color="#FFC72C" index={2} emotion="engaged" bust className="lb-reader" />
      <svg viewBox="0 0 560 330" className="absolute inset-0 h-full w-full overflow-visible">
        <path d="M176 330V246q52-22 104 6v78z" fill="#0D0D0D" />
        <path d="M384 330V246q-52-22-104 6v78z" fill="#0D0D0D" />
        <path d="M186 322v-82q48-20 94 6v76z" fill="#fff" />
        <path d="M374 322v-82q-48-20-94 6v76z" fill="#fff" />
        <path className="lb-page" d="M374 322v-82q-48-20-94 6v76z" fill="#E9EEF5" />
        <g className="lb-hand" fill="#FFC72C"><rect x="166" y="276" width="34" height="24" rx="12" /><rect x="360" y="276" width="34" height="24" rx="12" /></g>
      </svg>
    </div>
  );
}
