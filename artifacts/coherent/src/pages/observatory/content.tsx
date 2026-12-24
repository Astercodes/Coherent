import { useRef, type CSSProperties, type ReactNode } from "react";
import { kindLook } from "@/components/practice/kinds";
import { useTextSelection, type Spot } from "@/components/practice/selection";
import type { MinedItem } from "./mine";

export type Layer = "raw" | "patterns" | "phrases" | "structures" | "tone";
export type Highlight = { text: string; type: string; reason: string };

export const LAYERS: { id: Layer; label: string; shows: string[] }[] = [
  { id: "raw", label: "Plain", shows: [] },
  { id: "patterns", label: "Patterns", shows: ["pattern"] },
  { id: "phrases", label: "Phrases", shows: ["phrase", "connector"] },
  { id: "structures", label: "Structure", shows: ["structure"] },
  { id: "tone", label: "Tone", shows: ["tone_shift"] },
];

/** The text on its sheet, with what was mined or spotted marked in the colour of its kind. */
export function Words({ text, highlights, layer, mined, onSelect }: {
  text: string; highlights: Highlight[]; layer: Layer; mined: MinedItem[]; onSelect: (text: string, spot: Spot | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useTextSelection(ref, onSelect);

  const marks: { start: number; end: number; type: string; label: string }[] = [];
  if (layer !== "raw") {
    const shows = LAYERS.find((l) => l.id === layer)?.shows ?? [];
    const lower = text.toLowerCase();
    for (const item of mined) {
      const start = lower.indexOf(item.content.toLowerCase().slice(0, 40));
      if (item.content && start !== -1) marks.push({ start, end: Math.min(text.length, start + item.content.length), type: item.type, label: item.name });
    }
    for (const h of highlights) {
      const start = h.text && shows.includes(h.type) ? text.indexOf(h.text) : -1;
      if (start !== -1) marks.push({ start, end: start + h.text.length, type: h.type, label: h.reason });
    }
    marks.sort((a, b) => a.start - b.start);
  }

  const pieces: ReactNode[] = [];
  let at = 0;
  for (const m of marks) {
    if (m.start < at) continue; // Two finds can overlap. The first one keeps the words.
    pieces.push(text.slice(at, m.start));
    pieces.push(<mark key={m.start} title={m.label} className="wb-mark" style={{ "--hue": kindLook(m.type).hue, "--i": pieces.length / 2 } as CSSProperties}>{text.slice(m.start, m.end)}</mark>);
    at = m.end;
  }
  pieces.push(text.slice(at));

  return <div ref={ref} className="wb-paper max-w-[62ch] cursor-text select-text whitespace-pre-wrap break-words text-lg font-medium leading-[1.7]">{pieces}</div>;
}

const youtubeId = (url: string) => url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];

export function VideoPlayer({ url, onTime }: { url: string; onTime: (t: number) => void }) {
  const id = youtubeId(url);
  if (id) {
    return (
      <iframe
        className="aspect-video w-full rounded-3xl"
        title="Video"
        src={`https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return <video className="w-full rounded-3xl bg-black" controls onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)} src={url} />;
}
