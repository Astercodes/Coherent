import { useRef, useState, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { clock } from "./workbench";

/** `player` is the audio element itself, for pages that jump to a moment in it. */
export function AudioPlayer({ url, onTime, player }: { url: string; onTime: (t: number) => void; player?: RefObject<HTMLAudioElement | null> }) {
  const own = useRef<HTMLAudioElement>(null);
  const ref = player ?? own;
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
              <button type="button" className="wb-less whitespace-nowrap px-3.5!" aria-label="Back 10 seconds" onClick={() => seek(Math.max(0, now - 10))}>− 10 s</button>
              <button type="button" className="wb-less whitespace-nowrap px-3.5!" aria-label="Forward 10 seconds" onClick={() => seek(Math.min(length, now + 10))}>+ 10 s</button>
            </span>
            <span>{clock(length)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
