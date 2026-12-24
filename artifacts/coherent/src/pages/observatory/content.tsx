import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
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

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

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
    pieces.push(<mark key={m.start} title={m.label} className="ob-mark" style={{ "--hue": kindLook(m.type).hue, "--i": pieces.length / 2 } as CSSProperties}>{text.slice(m.start, m.end)}</mark>);
    at = m.end;
  }
  pieces.push(text.slice(at));

  return <div ref={ref} className="ob-paper max-w-[62ch] cursor-text select-text whitespace-pre-wrap break-words text-lg font-medium leading-[1.7]">{pieces}</div>;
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

export function AudioPlayer({ url, onTime }: { url: string; onTime: (t: number) => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const seek = (t: number) => { if (ref.current) ref.current.currentTime = t; setNow(t); };
  const toggle = () => { if (playing) ref.current?.pause(); else void ref.current?.play().catch(() => {}); };

  return (
    <div className="rounded-3xl bg-[#FFC72C] p-5">
      <audio
        ref={ref} src={url}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => { setNow(e.currentTarget.currentTime); onTime(e.currentTarget.currentTime); }}
        onDurationChange={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      />
      <div className="flex items-center gap-4">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-white transition-transform hover:scale-105">
          {playing ? <Pause className="h-7 w-7" fill="currentColor" /> : <Play className="ml-1 h-7 w-7" fill="currentColor" />}
        </button>
        <div className="min-w-0 flex-1">
          <input type="range" aria-label="Position" min={0} max={length || 100} step="0.1" value={now} onChange={(e) => seek(parseFloat(e.target.value))} className="h-6 w-full cursor-pointer accent-[#0D0D0D]" />
          <div className="flex items-center justify-between font-bold tabular-nums">
            <span>{clock(now)}</span>
            <span className="flex gap-1">
              <button type="button" className="ob-less" onClick={() => seek(Math.max(0, now - 10))}>Back 10 s</button>
              <button type="button" className="ob-less" onClick={() => seek(Math.min(length, now + 10))}>On 10 s</button>
            </span>
            <span>{clock(length)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
