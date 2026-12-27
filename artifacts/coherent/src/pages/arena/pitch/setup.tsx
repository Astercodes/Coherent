import { useId, useState, type CSSProperties, type DragEvent } from "react";
import { FileUp, Loader2, MessageCircle, Presentation, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DECK_TYPES, MAX_SLIDES } from "./deck";
import { useSlideUrls, type MaterialControls } from "./use-material";

const TIMES: { minutes: number | null; label: string }[] = [
  { minutes: 3, label: "3 min" }, { minutes: 5, label: "5 min" }, { minutes: 10, label: "10 min" }, { minutes: null, label: "No limit" },
];

const WAYS = [
  { slides: false, label: "Just talk", about: "No slides. Your words carry it.", icon: MessageCircle },
  { slides: true, label: "With slides", about: "They'll ask about what's on them.", icon: Presentation },
];

/** What you present with, and for how long. */
export function PitchSetupPanel({ material, add, remove, change }: MaterialControls) {
  const { withSlides, minutes, deck, busy, problem } = material;
  const [over, setOver] = useState(false);
  const urls = useSlideUrls(deck?.slides);
  const input = useId();

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) void add([...e.dataTransfer.files]);
  };

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How will you present?</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {WAYS.map(({ slides, label, about, icon: Icon }) => (
            <label key={label} className="ar-way" style={{ "--on": "var(--hue)" } as CSSProperties}>
              <input type="radio" name="pitch-slides" className="sr-only" checked={withSlides === slides} onChange={() => change({ withSlides: slides })} />
              <Icon className="mt-0.5 hidden h-6 w-6 shrink-0 sm:block" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-base font-bold leading-tight">{label}</span>
                <span className="mt-1 block text-sm font-medium leading-snug opacity-75">{about}</span>
              </span>
            </label>
          ))}
        </div>

        {withSlides && (deck ? (
          <div className="mt-2 rounded-[1.25rem] bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{deck.name}</p>
                <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                  {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
                  {busy ? `The room is reading your slides: ${busy.done} of ${busy.of}` : `${deck.slides.length} ${deck.slides.length === 1 ? "slide" : "slides"}, read and ready`}
                </p>
              </div>
              <label htmlFor={input} className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-muted px-4 text-sm font-bold transition-colors hover:bg-[#343434]">Replace</label>
              <button type="button" onClick={remove} aria-label="Remove slides" title="Remove slides" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted transition-colors hover:bg-[#343434]">
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
            <ol className="ar-strip mt-4">
              {urls.map((url, i) => (
                <li key={url} data-read={!busy || i < busy.done || undefined}>
                  <img src={url} alt={deck.slides[i]?.title || `Slide ${i + 1}`} title={deck.slides[i]?.title} /><b>{i + 1}</b>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <label
            htmlFor={input}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            className={cn("ar-drop mt-2", over && "ar-drop-over")}
          >
            {busy ? <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" /> : <FileUp className="h-8 w-8 text-[var(--hue)]" aria-hidden="true" />}
            <span className="mt-3 font-bold" role="status">{busy ? `Opening your slides${busy.of ? `: ${busy.done} of ${busy.of}` : "…"}` : "Drop your deck here, or choose a file"}</span>
            <span className="mt-1 text-sm text-muted-foreground">PDF, PowerPoint or pictures, up to {MAX_SLIDES} slides. From Keynote, Canva or Google Slides, download a PDF.</span>
          </label>
        ))}
        <input id={input} type="file" accept={DECK_TYPES} multiple className="sr-only" tabIndex={withSlides ? 0 : -1} aria-label="Slides file"
          onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void add(files); }} />
        {withSlides && problem && <p className="mt-3 font-semibold text-primary" role="alert">{problem}</p>}
      </fieldset>

      <fieldset>
        <legend className="text-xl font-bold tracking-tight">How long do you get?</legend>
        <div className="ar-modes mt-3 !bg-card">
          {TIMES.map(({ minutes: time, label }) => (
            <button key={label} type="button" role="radio" aria-checked={minutes === time} onClick={() => change({ minutes: time })}>{label}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">You present first and they may cut in. Then they ask questions.</p>
      </fieldset>
    </div>
  );
}
