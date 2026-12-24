import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Camera, Download, Plus, RotateCcw, Square, Trash2, X } from "lucide-react";
import { kindLook } from "@/components/practice/kinds";
import { Person } from "@/components/practice/person";
import { clock } from "@/components/practice/workbench";
import { readStored, store } from "@/lib/stored";
import { cn } from "@/lib/utils";
import type { FullModel } from "../data";
import { portrait, roomHue, toneFace } from "../look";
import { canShadow, youTubeId } from "./media";

type Clip = { id: string; videoTitle: string; start: string; end: string; savedAt: string };
type Take = { id: string; videoTitle: string; clipStart: string; clipEnd: string; duration: number; recordedAt: string };

const STEPS = [
  ["Pick a short part", "30 to 60 seconds is enough."],
  ["Watch it once", "Only listen for pace, pauses and weight."],
  ["Speak along with it", "Match the rhythm, not just the words."],
  ["Record yourself", "Then compare the two screens."],
  ["Steal one thing", "Use one pattern in a sentence of your own."],
];

/** "1:30" or "90" as seconds. */
function seconds(text: string) {
  const parts = text.trim().split(":").map(Number);
  if (parts.some(Number.isNaN) || parts.length > 2) return 0;
  return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0];
}
const day = (date: string) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** Camera, recorder and the last take. Nothing leaves the browser. */
function useCamera(onStop: (duration: number) => void) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [take, setTake] = useState<{ url: string; type: string } | null>(null);
  const [time, setTime] = useState(0);
  const [refused, setRefused] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopped = useRef(onStop);
  stopped.current = onStop;

  useEffect(() => {
    if (!stream) return;
    const began = Date.now();
    const t = setInterval(() => setTime(Math.floor((Date.now() - began) / 1000)), 250);
    return () => { clearInterval(t); stream.getTracks().forEach((track) => track.stop()); };
  }, [stream]);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);

  const start = async () => {
    setRefused(false);
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const chunks: Blob[] = [];
      const began = Date.now();
      const rec = new MediaRecorder(next);
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        setTake({ url: URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })), type: rec.mimeType });
        setStream(null);
        stopped.current(Math.round((Date.now() - began) / 1000));
      };
      recorder.current = rec;
      rec.start();
      setTake(null);
      setTime(0);
      setStream(next);
    } catch { setRefused(true); }
  };
  return { stream, take, time, refused, start, stop: () => recorder.current?.stop(), discard: () => setTake(null) };
}

export function Shadow({ model, chosen, onChoose, onAdd, onPatterns }: {
  model: FullModel; chosen: number | null; onChoose: (id: number) => void; onAdd: () => void; onPatterns: () => void;
}) {
  const clipsKey = `shadow-clips-${model.slug}`;
  const takesKey = `shadow-history-${model.slug}`;
  const videos = model.content.filter(canShadow);
  const video = videos.find((v) => v.id === chosen) ?? videos[0];
  const [part, setPart] = useState<"full" | "clip">("full");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [clips, setClips] = useState<Clip[]>(() => readStored(clipsKey, []));
  const [takes, setTakes] = useState<Take[]>(() => readStored(takesKey, []));
  const view = useRef<HTMLVideoElement>(null);
  const cut = part === "clip";

  const saveClips = (next: Clip[]) => { setClips(next); store(clipsKey, next); };
  const saveTakes = (next: Take[]) => { setTakes(next); store(takesKey, next); };
  const camera = useCamera((duration) => saveTakes([
    { id: crypto.randomUUID(), videoTitle: video?.title ?? "", clipStart: cut ? from : "", clipEnd: cut ? to : "", duration, recordedAt: new Date().toISOString() }, ...takes,
  ].slice(0, 30)));
  useEffect(() => { if (view.current) view.current.srcObject = camera.stream; }, [camera.stream]);

  const hue = { "--hue": roomHue(model.category) } as CSSProperties;
  const first = model.name.split(" ")[0];

  if (!video) return (
    <div className="ar-flood flex flex-col items-center rounded-[2rem] px-6 pt-12 text-center text-[#0D0D0D]" style={hue}>
      <h2 className="text-4xl font-bold leading-none tracking-tight text-balance md:text-5xl">Nothing to shadow yet</h2>
      <p className="mt-4 max-w-md text-lg font-semibold leading-snug">Add a YouTube video of {model.name}. You'll watch them on one screen and yourself on the other.</p>
      <button type="button" className="ar-enter mt-6 w-auto! bg-[#0D0D0D]! px-8 text-white! hover:bg-white! hover:text-[#0D0D0D]!" onClick={onAdd}><Plus className="h-5 w-5" aria-hidden="true" /> Add a video</button>
      <Person bust {...portrait(model)} emotion="engaged" className="-mb-3 mt-8 h-56" />
    </div>
  );

  const params = new URLSearchParams({ rel: "0", modestbranding: "1" });
  if (cut && seconds(from) > 0) params.set("start", String(seconds(from)));
  if (cut && seconds(to) > seconds(from)) params.set("end", String(seconds(to)));

  return (
    <div className="space-y-3 lg:space-y-4" style={hue}>
      <section className="ar-flood rounded-[2rem] p-4 text-[#0D0D0D] md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 px-1 pb-5 md:px-2">
          <h2 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Be the mirror</h2>
          {videos.length > 1 && (
            <select aria-label="Video" className="ar-field max-w-md min-w-0 basis-64 grow bg-white! py-3!" value={video.id} onChange={(e) => { onChoose(Number(e.target.value)); setPart("full"); setFrom(""); setTo(""); }}>
              {videos.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
            </select>
          )}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <figure>
            <iframe key={`${video.id}-${params}`} src={`https://www.youtube.com/embed/${youTubeId(video.url)}?${params}`} title={video.title} allow="autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-3xl bg-[#0D0D0D]" />
            <figcaption className="flex min-h-12 items-center justify-between gap-3 px-2 pt-2 text-lg font-bold"><span>{first}</span>{cut && (from || to) && <span className="tabular-nums">{from || "0:00"} to {to || "the end"}</span>}</figcaption>
          </figure>
          <figure>
            <div className="relative aspect-video overflow-hidden rounded-3xl bg-[#0D0D0D] text-white">
              {camera.take ? <video key={camera.take.url} src={camera.take.url} controls playsInline className="h-full w-full object-cover" /> : <video ref={view} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />}
              {!camera.stream && !camera.take && (
                <div className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden">
                  <Person bust color="#FFFFFF" index={2} emotion={toneFace(model.toneProfile?.primary, "engaged")} className="h-[78%] opacity-25" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
                    {camera.refused && <p role="alert" className="font-semibold leading-snug">Your browser blocked the camera. Allow it for this site, then try again.</p>}
                    <button type="button" onClick={camera.start} className="flex min-h-14 items-center gap-2.5 rounded-full bg-white px-7 text-lg font-bold text-[#0D0D0D] transition-colors hover:bg-secondary"><Camera className="h-5 w-5" aria-hidden="true" /> {camera.refused ? "Try again" : "Record yourself"}</button>
                  </div>
                </div>
              )}
              {camera.stream && <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-bold tabular-nums text-[#0D0D0D]"><i className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0D0D0D]" /> {clock(camera.time)}</span>}
              {camera.stream && <button type="button" onClick={camera.stop} className="absolute bottom-3 left-1/2 flex min-h-13 -translate-x-1/2 items-center gap-2.5 rounded-full bg-white px-7 text-lg font-bold text-[#0D0D0D] hover:bg-secondary"><Square className="h-4 w-4" fill="currentColor" aria-hidden="true" /> Stop</button>}
            </div>
            <figcaption className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-2 pt-2 text-lg font-bold">
              <span>You</span>
              {camera.take && (
                <span className="flex gap-1.5">
                  <button type="button" className="wb-less" onClick={camera.discard}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Again</button>
                  <a className="wb-less" href={camera.take.url} download={`shadow-recording.${camera.take.type.includes("mp4") ? "mp4" : "webm"}`}><Download className="h-4 w-4" aria-hidden="true" /> Download</a>
                </span>
              )}
            </figcaption>
          </figure>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-3xl bg-white/45 p-2">
          <div className="flex rounded-full bg-[#0D0D0D]/10 p-1" role="group" aria-label="How much of it">
            {(["full", "clip"] as const).map((id) => <button key={id} type="button" aria-pressed={part === id} onClick={() => setPart(id)} className={cn("min-h-11 rounded-full px-5 font-bold transition-colors", part === id && "bg-[#0D0D0D] text-white")}>{id === "full" ? "All of it" : "One part"}</button>)}
          </div>
          {cut ? (
            <>
              {([["From", from, setFrom, "0:30"], ["To", to, setTo, "1:30"]] as const).map(([label, value, set, hint]) => (
                <label key={label} className="flex items-center gap-2 pl-2 font-bold">{label}<input inputMode="numeric" placeholder={hint} value={value} onChange={(e) => set(e.target.value)} className="min-h-11 w-20 rounded-2xl bg-white text-center font-bold tabular-nums outline-none placeholder:text-black/55 focus-visible:shadow-[0_0_0_3px_#0D0D0D]" /></label>
              ))}
              {from.trim() && to.trim() && <button type="button" className="wb-less" onClick={() => saveClips([{ id: crypto.randomUUID(), videoTitle: video.title, start: from, end: to, savedAt: new Date().toISOString() }, ...clips])}>Save this part</button>}
            </>
          ) : <p className="px-3 py-2 font-semibold">New to this? Slow the video to 0.75× in its settings.</p>}
          {clips.length > 0 && (
            <ul className="flex w-full flex-wrap gap-1.5 px-1 pb-1">
              {clips.map((c) => (
                <li key={c.id} className="flex items-center rounded-full bg-white font-bold">
                  <button type="button" title={c.videoTitle} onClick={() => { const v = videos.find((x) => x.title === c.videoTitle); if (v) onChoose(v.id); setPart("clip"); setFrom(c.start); setTo(c.end); }} className="min-h-11 rounded-full pl-4 pr-1 tabular-nums hover:underline">{c.start} to {c.end}</button>
                  <button type="button" onClick={() => saveClips(clips.filter((x) => x.id !== c.id))} aria-label={`Remove the part from ${c.start}`} className="flex h-11 w-10 items-center justify-center rounded-full hover:bg-black/10"><X className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <section className="rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">How to shadow</h2>
          <ol className="mt-5 space-y-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--hue)] text-lg font-bold">{i + 1}</span><p className="font-medium leading-snug"><b className="block text-lg">{title}</b>{text}</p></li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-[#0D0D0D] p-5 text-lg font-bold leading-snug text-white">After three rounds, close the video and say it from memory. Keep the feeling, not the exact words.</p>
        </section>
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Watch for these</h2>
          {model.patterns.length === 0 && <p className="mt-3 text-white/80">No patterns yet. Add some under Assets.</p>}
          <ul className="mt-5 space-y-5">
            {model.patterns.slice(0, 6).map((p) => <li key={p.id}><p className="text-xl font-bold leading-tight" style={{ color: kindLook(p.type).hue }}>{p.name}</p><p className="mt-1 line-clamp-3 font-medium leading-snug">{p.content}</p></li>)}
          </ul>
          {model.patterns.length > 6 && <button type="button" onClick={onPatterns} className="mt-5 min-h-11 font-bold underline underline-offset-4">{model.patterns.length - 6} more</button>}
        </section>
      </div>

      {takes.length > 0 && (
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Your takes <span className="tabular-nums text-white/70">{takes.length}</span></h2>
          <ul className="mt-3 divide-y divide-white/10">
            {takes.map((t) => (
              <li key={t.id} className="flex items-center gap-4 py-2.5">
                <span className="w-14 shrink-0 text-xl font-bold tabular-nums">{clock(t.duration)}</span>
                <span className="min-w-0 flex-1"><span className="line-clamp-1 font-bold">{t.videoTitle}</span><span className="font-medium text-white/75">{day(t.recordedAt)}{t.clipStart && t.clipEnd && `, ${t.clipStart} to ${t.clipEnd}`}</span></span>
                <button type="button" onClick={() => saveTakes(takes.filter((x) => x.id !== t.id))} aria-label="Remove this take from the list" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-muted"><Trash2 className="h-5 w-5" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
