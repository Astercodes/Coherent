import { useMemo, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { AudioPlayer } from "@/components/practice/audio-player";
import { FileDrop, IconChoice } from "@/components/practice/form";
import { useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { send, type Resource } from "../data";
import { CONTENT, FILES } from "../forms";
import { MARKS, type Highlight, type Source } from "./study";

export type Players = { frame: RefObject<HTMLIFrameElement | null>; video: RefObject<HTMLVideoElement | null>; audio: RefObject<HTMLAudioElement | null> };

/** The recording or link itself. */
export function Player({ source, title, players, onTime }: { source: Source; title: string; players: Players; onTime: (t: number) => void }) {
  switch (source.kind) {
    case "youtube":
    case "vimeo":
      return <iframe ref={players.frame} src={source.src} title={title} className="aspect-video w-full rounded-3xl bg-black" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />;
    case "spotify":
      return <iframe src={source.src} title={title} height="232" className="w-full rounded-2xl" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />;
    case "audio":
      return <AudioPlayer url={source.src} player={players.audio} onTime={onTime} />;
    case "video":
      return <video ref={players.video} src={source.src} controls playsInline className="aspect-video w-full rounded-3xl bg-black" onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)} />;
    default:
      return (
        <a href={source.src} target="_blank" rel="noopener noreferrer" className="flex w-fit max-w-full items-center gap-3 rounded-full bg-[#0D0D0D] px-6 py-3.5 font-bold text-white transition-colors hover:bg-primary hover:text-[#0D0D0D]">
          <ExternalLink className="h-5 w-5 shrink-0" aria-hidden="true" /> <span className="truncate">{source.src.replace(/^https?:\/\/(www\.)?/, "")}</span>
        </a>
      );
  }
}

/** The text with every highlight painted in. Where two overlap, the longer one wins. */
export function Marked({ text, highlights }: { text: string; highlights: Highlight[] }) {
  const pieces = useMemo(() => {
    const found: { start: number; end: number; mark: Highlight }[] = [];
    for (const mark of [...highlights].sort((a, b) => b.text.length - a.text.length)) {
      if (!mark.text.trim()) continue;
      for (let at = text.indexOf(mark.text); at !== -1; at = text.indexOf(mark.text, at + mark.text.length)) {
        const end = at + mark.text.length;
        if (!found.some((f) => at < f.end && end > f.start)) found.push({ start: at, end, mark });
      }
    }
    found.sort((a, b) => a.start - b.start);
    const out: ReactNode[] = [];
    let at = 0;
    for (const { start, end, mark } of found) {
      out.push(text.slice(at, start), (
        <mark key={start} className="wb-mark" title={MARKS[mark.color].label} style={{ "--hue": MARKS[mark.color].hue, "--i": 0 } as CSSProperties}>{text.slice(start, end)}</mark>
      ));
      at = end;
    }
    out.push(text.slice(at));
    return out;
  }, [text, highlights]);
  return <div className="wb-paper mx-auto max-w-[62ch] cursor-text select-text whitespace-pre-wrap break-words text-lg font-medium leading-[1.7]">{pieces}</div>;
}

/** Shown when a book has nothing inside yet. */
export function AddContent({ resource, onAdded }: { resource: Resource; onAdded: (change: Partial<Resource>) => void }) {
  const [mode, setMode] = useState<(typeof CONTENT)[number]["id"]>("upload");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [busy, run] = useBusy();

  const pickFile = (file: File) => run(async () => {
    const { id } = await uploadFile(file);
    const read = await (await postJson(`/api/library/resources/${resource.id}/upload`, { fileId: id })).json() as { content: string; transcript: string; fileUrl: string | null };
    onAdded({ transcript: read.transcript || null, transcriptSegments: null, fileUrl: read.fileUrl, description: resource.description.trim() || read.content.slice(0, 500) });
  });
  const save = (change: Partial<Resource>) => run(async () => {
    await send("PATCH", `resources/${resource.id}`, change);
    onAdded(change);
  });

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-6 p-6 md:p-10">
      <div>
        <h2 className="text-4xl font-bold leading-none tracking-tight">Put something inside</h2>
        <p className="mt-3 text-lg font-semibold leading-snug text-pretty">This one is only a title so far. Add its text, a recording or a link, then highlight it, mine it and practice from it.</p>
      </div>
      <IconChoice legend="Where it comes from" name="add-content" options={CONTENT} value={mode} onChange={(m) => setMode(m)} />
      {mode === "upload" && (
        <FileDrop accept={FILES} what="a PDF, DOCX, TXT, MP3 or MP4" onPick={pickFile} busy={busy && <span className="flex items-center gap-2 text-lg font-bold"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Reading the file…</span>} />
      )}
      {mode === "link" && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (url.trim()) void save({ url: url.trim() }); }}>
          <input aria-label="Link" className="ar-field" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="YouTube, Vimeo, Spotify or any page" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="submit" className="ar-enter" disabled={busy || !url.trim()}>{busy ? "Saving…" : "Add the link"}</button>
        </form>
      )}
      {mode === "paste" && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void save({ description: text.trim() }); }}>
          <textarea aria-label="Text" className="ar-field h-56 resize-none" placeholder="Paste a transcript, an article or a speech" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="ar-enter" disabled={busy || text.trim().length < 10}>{busy ? "Saving…" : "Add the text"}</button>
        </form>
      )}
    </div>
  );
}
