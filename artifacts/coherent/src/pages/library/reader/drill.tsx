import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { kindLook } from "@/components/practice/kinds";
import { Do, Field, Less, Score, clock, useBusy } from "@/components/practice/workbench";
import { postJson } from "@/lib/api";
import type { TranscriptSegment } from "../data";
import { Head, ROUND } from "./panels";
import type { Clip, Mined } from "./study";

type Scenario = { scenario: string; instruction: string };
type Result = { score: number; feedback: string; encouragement: string };

/** One drill on a mined item. The reader holds it, so it's still there after a look at another tab. */
export function useDrill() {
  const [item, setItem] = useState<Mined | null>(null);
  const [scene, setScene] = useState<Scenario | null>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, run] = useBusy();

  const ask = async <T,>(on: Mined, body: object) => (await postJson(`/api/vault/items/${on.vaultItemId}/drill`, body)).json() as Promise<T>;
  const start = (on: Mined) => {
    if (busy) return;
    setItem(on); setScene(null); setAnswer(""); setResult(null);
    void run(async () => setScene(await ask<Scenario>(on, { mode: "generate" })));
  };
  const submit = () => run(async () => {
    if (item && scene && answer.trim()) setResult(await ask<Result>(item, { mode: "evaluate", scenario: scene.scenario, response: answer }));
  });
  const retry = () => { setResult(null); setAnswer(""); };
  const leave = () => { setItem(null); setScene(null); retry(); };
  return { item, scene, answer, setAnswer, result, busy, start, submit, retry, leave };
}
type Drill = ReturnType<typeof useDrill>;

function DrillRun({ drill }: { drill: Drill }) {
  const { item, scene, result, busy } = drill;
  if (!item) return null;
  return (
    <div className="space-y-5">
      <Head title={item.name} />
      {result ? (
        <>
          <Score value={result.score}><p>{result.feedback}</p><p className="font-bold">{result.encouragement}</p></Score>
          <Do onClick={drill.retry}>Try it again</Do>
        </>
      ) : scene ? (
        <>
          <p className="ar-open rounded-3xl bg-[#0D0D0D] p-5 text-lg font-bold leading-snug text-white">{scene.scenario}</p>
          <p className="font-semibold leading-snug">{scene.instruction}</p>
          <Field label="Your answer" rows={5} placeholder="What do you say?" value={drill.answer} onChange={(e) => drill.setAnswer(e.target.value)} />
          <Do busy={busy} busyLabel="Listening to it…" disabled={!drill.answer.trim()} onClick={drill.submit}>Say it</Do>
        </>
      ) : <Do busy={busy} busyLabel="Setting the scene…" onClick={() => drill.start(item)}>Set the scene again</Do>}
      <Less onClick={drill.leave} disabled={busy}>Back to all drills</Less>
    </div>
  );
}

const FORMATS = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"];

/** Play a line, then record yourself saying it the same way. The take never leaves the browser. */
function Shadow({ segments, onSeek }: { segments: TranscriptSegment[]; onSeek: (t: number) => void }) {
  const view = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [take, setTake] = useState<{ url: string; type: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [refused, setRefused] = useState(false);
  const line = picked === null ? null : segments[picked];

  useEffect(() => {
    if (view.current) view.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);

  const openCamera = async () => {
    setRefused(false);
    try { setStream(await navigator.mediaDevices.getUserMedia({ video: true, audio: true })); } catch { setRefused(true); }
  };
  const record = () => {
    if (!stream) return;
    const type = FORMATS.find((f) => MediaRecorder.isTypeSupported(f)) ?? "";
    const chunks: Blob[] = [];
    const next = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    next.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    next.onstop = () => { setRecording(false); setTake({ url: URL.createObjectURL(new Blob(chunks, { type: next.mimeType })), type: next.mimeType }); };
    recorder.current = next;
    next.start();
    setTake(null);
    setRecording(true);
    if (line) onSeek(line.start);
  };

  return (
    <section className="space-y-3">
      <h3 className="text-xl font-bold tracking-tight">Shadow a line</h3>
      <p className="font-semibold leading-snug">Play it, then record yourself saying it with the same pace and tone.</p>
      {segments.length ? (
        <select aria-label="Line to shadow" className="wb-field" value={picked ?? ""} onChange={(e) => { const i = e.target.value === "" ? null : Number(e.target.value); setPicked(i); if (i !== null) onSeek(segments[i].start); }}>
          <option value="">Choose a line</option>
          {segments.map((s, i) => <option key={i} value={i}>{clock(s.start)} {s.text.slice(0, 55)}</option>)}
        </select>
      ) : <p className="font-semibold">Get the script first to choose a line.</p>}
      {line && <div className="rounded-3xl bg-white p-5"><p className="text-lg font-bold leading-snug">“{line.text.trim()}”</p><Less className="mt-3" onClick={() => onSeek(line.start)}>Play it again</Less></div>}

      <div className="relative aspect-video overflow-hidden rounded-3xl bg-[#0D0D0D] text-white">
        <video ref={view} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        {!stream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
            {refused && <p className="font-semibold leading-snug">Your browser blocked the camera. Allow it for this site, then try again.</p>}
            <button type="button" onClick={openCamera} className="flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-bold text-[#0D0D0D] transition-colors hover:bg-secondary"><Camera className="h-5 w-5" aria-hidden="true" /> {refused ? "Try again" : "Turn on the camera"}</button>
          </div>
        )}
        {recording && <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-primary px-3.5 py-1.5 font-bold text-[#0D0D0D]"><i className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0D0D0D]" /> Recording</span>}
        {stream && !recording && <button type="button" onClick={() => setStream(null)} aria-label="Turn off the camera" className={`${ROUND} absolute right-2 top-2 bg-black/70 hover:bg-black!`}><X className="h-5 w-5" /></button>}
      </div>
      {stream && (recording ? <Do onClick={() => recorder.current?.stop()}>Stop</Do> : <Do onClick={record}>{take ? "Record it again" : "Record"}</Do>)}
      {take && (
        <div className="ar-rise space-y-2">
          <h4 className="font-bold">Your take</h4>
          <video src={take.url} controls playsInline className="w-full rounded-3xl bg-black" />
          <a className="wb-less w-fit" href={take.url} download={`shadow-${line ? clock(line.start).replace(":", "-") : "clip"}.${take.type.includes("mp4") ? "mp4" : "webm"}`}>Download it</a>
        </div>
      )}
    </section>
  );
}

export function DrillPanel({ drill, items, clips, segments, playable, onSeek, onDropClip }: {
  drill: Drill; items: Mined[]; clips: Clip[]; segments: TranscriptSegment[]; playable: boolean; onSeek: (t: number) => void; onDropClip: (id: number) => void;
}) {
  if (drill.item) return <DrillRun drill={drill} />;
  const ready = items.filter((i) => i.vaultItemId);
  return (
    <div className="space-y-7">
      <div className="space-y-4">
        <Head title="Drill">{ready.length ? "Pick something you mined. You get a scene to use it in, and a score." : "Mine something from the page first. Then practice using it here."}</Head>
        <ul className="space-y-2">
          {ready.map((item) => (
            <li key={item.id}><button type="button" className="wb-pick" onClick={() => drill.start(item)}><span className="text-[15px] font-bold opacity-75">{kindLook(item.type).one}</span><span className="block text-lg font-bold leading-tight">{item.name}</span></button></li>
          ))}
        </ul>
      </div>
      {clips.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xl font-bold tracking-tight">Saved clips</h3>
          <ul className="space-y-1">
            {clips.map((c) => (
              <li key={c.id} className="flex items-start gap-1">
                <button type="button" className="lb-time" onClick={() => onSeek(c.start)} aria-label={`Jump to ${clock(c.start)}`}>{clock(c.start)}</button>
                <p className="min-w-0 flex-1 py-2.5 font-semibold leading-snug">{c.text}</p>
                <button type="button" className={ROUND} onClick={() => onDropClip(c.id)} aria-label="Remove this clip"><X className="h-5 w-5" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(segments.length > 0 || playable) && <Shadow segments={segments} onSeek={onSeek} />}
    </div>
  );
}
