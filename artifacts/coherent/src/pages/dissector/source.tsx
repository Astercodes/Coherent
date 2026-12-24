import { useState, type FormEvent } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODES, type InputMode } from "./look";

export type Draft = { mode: InputMode; text: string; url: string; conversation: string; file: File | null; audio: File | null };

export const EMPTY_DRAFT: Draft = { mode: "text", text: "", url: "", conversation: "", file: null, audio: null };

export function isReady(draft: Draft) {
  const value = draft[draft.mode];
  return typeof value === "string" ? value.trim().length > 0 : value !== null;
}

function FilePicker({ audio, file, onPick }: { audio: boolean; file: File | null; onPick: (file: File | null) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className="ds-drop"
      data-over={over || undefined}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onPick(f); }}
    >
      <input
        type="file"
        accept={audio ? ".mp3,.wav,.m4a,.ogg,.webm,.flac" : ".pdf,.doc,.docx,.txt,.md"}
        className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); }}
      />
      {file ? (
        <>
          <Check className="ar-rise h-10 w-10 rounded-full bg-[#0D0D0D] p-2 text-white" strokeWidth={3} aria-hidden="true" />
          <span className="mt-3 max-w-full break-words text-lg font-bold leading-tight">{file.name}</span>
          <span className="mt-1 text-sm font-semibold">{Math.max(1, Math.round(file.size / 1024))} KB. Choose another</span>
        </>
      ) : (
        <>
          <span className="text-xl font-bold leading-tight">Drop {audio ? "a recording" : "a document"} here</span>
          <span className="mt-1 font-semibold underline underline-offset-4">or choose one</span>
        </>
      )}
    </label>
  );
}

/** Where the words come from: typed, linked or uploaded. */
export function Source({ draft, onChange, busy, error, onSubmit }: {
  draft: Draft; onChange: (change: Partial<Draft>) => void; busy: boolean; error: string | null; onSubmit: () => void;
}) {
  const mode = MODES.find((m) => m.id === draft.mode) ?? MODES[0];
  const submit = (e: FormEvent) => { e.preventDefault(); if (isReady(draft) && !busy) onSubmit(); };

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend className="sr-only">What to dissect</legend>
        <div className="grid grid-cols-5 gap-1 rounded-3xl bg-[#0D0D0D]/[0.07] p-1">
          {MODES.map(({ id, label, icon: Icon }) => (
            <label key={id} className="ds-mode">
              <input type="radio" name="source" value={id} checked={draft.mode === id} onChange={() => onChange({ mode: id })} className="sr-only" />
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
        <p id="source-hint" className="mt-3 text-[15px] font-semibold">{mode.hint}</p>
        <div key={mode.id} className="mt-3">
          {mode.id === "text" && (
            <textarea aria-label="Text to dissect" aria-describedby="source-hint" className="ds-field h-44 resize-none" placeholder="Paste it here" value={draft.text} onChange={(e) => onChange({ text: e.target.value })} />
          )}
          {mode.id === "conversation" && (
            <textarea aria-label="Conversation to dissect" aria-describedby="source-hint" className="ds-field h-44 resize-none" placeholder={"Paste the thread here\n\nSam: Can we talk about Friday?\nYou: Of course. What's on your mind?"} value={draft.conversation} onChange={(e) => onChange({ conversation: e.target.value })} />
          )}
          {mode.id === "url" && (
            <div className="h-44"><input aria-label="Link to dissect" aria-describedby="source-hint" inputMode="url" autoCapitalize="none" autoCorrect="off" className="ds-field h-16" placeholder="https://" value={draft.url} onChange={(e) => onChange({ url: e.target.value })} /></div>
          )}
          {mode.id === "file" && <FilePicker audio={false} file={draft.file} onPick={(file) => onChange({ file })} />}
          {mode.id === "audio" && <FilePicker audio file={draft.audio} onPick={(audio) => onChange({ audio })} />}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="ar-rise mt-3 flex items-start gap-2.5 rounded-2xl bg-[#0D0D0D] p-4 font-semibold leading-snug text-white">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /> {error}
        </p>
      )}
      <button type="submit" className={cn("ar-enter mt-3", busy && "opacity-100!")} disabled={busy || !isReady(draft)}>
        {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {mode.busy}</> : "Dissect it"}
      </button>
    </form>
  );
}
