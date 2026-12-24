import type { FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { FileDrop, FormError, IconChoice } from "@/components/practice/form";
import { cn } from "@/lib/utils";
import { MODES, type InputMode } from "./look";

export type Draft = { mode: InputMode; text: string; url: string; conversation: string; file: File | null; audio: File | null };

export const EMPTY_DRAFT: Draft = { mode: "text", text: "", url: "", conversation: "", file: null, audio: null };

export function isReady(draft: Draft) {
  const value = draft[draft.mode];
  return typeof value === "string" ? value.trim().length > 0 : value !== null;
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
        <IconChoice legend="What to dissect" name="source" options={MODES} value={draft.mode} onChange={(mode) => onChange({ mode })} />
        <p id="source-hint" className="mt-3 text-[15px] font-semibold">{mode.hint}</p>
        <div key={mode.id} className="mt-3">
          {mode.id === "text" && (
            <textarea aria-label="Text to dissect" aria-describedby="source-hint" className="ar-field h-44 resize-none" placeholder="Paste it here" value={draft.text} onChange={(e) => onChange({ text: e.target.value })} />
          )}
          {mode.id === "conversation" && (
            <textarea aria-label="Conversation to dissect" aria-describedby="source-hint" className="ar-field h-44 resize-none" placeholder={"Paste the thread here\n\nSam: Can we talk about Friday?\nYou: Of course. What's on your mind?"} value={draft.conversation} onChange={(e) => onChange({ conversation: e.target.value })} />
          )}
          {mode.id === "url" && (
            <div className="h-44"><input aria-label="Link to dissect" aria-describedby="source-hint" inputMode="url" autoCapitalize="none" autoCorrect="off" className="ar-field h-16" placeholder="https://" value={draft.url} onChange={(e) => onChange({ url: e.target.value })} /></div>
          )}
          {mode.id === "file" && <FileDrop accept=".pdf,.doc,.docx,.txt,.md" what="a document" file={draft.file} onPick={(file) => onChange({ file })} />}
          {mode.id === "audio" && <FileDrop accept=".mp3,.wav,.m4a,.ogg,.webm,.flac" what="a recording" file={draft.audio} onPick={(audio) => onChange({ audio })} />}
        </div>
      </fieldset>
      <FormError className="mt-3">{error}</FormError>
      <button type="submit" className={cn("ar-enter mt-3", busy && "opacity-100!")} disabled={busy || !isReady(draft)}>
        {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {mode.busy}</> : "Dissect it"}
      </button>
    </form>
  );
}
