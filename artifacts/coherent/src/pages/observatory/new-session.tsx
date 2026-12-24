import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { FileDrop, FormError, IconChoice, Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { errorMessage, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { SOURCES, type SessionSummary, type SourceType } from "./look";

const TYPES = (Object.keys(SOURCES) as SourceType[]).map((id) => ({ id, ...SOURCES[id] }));

export function NewSession({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: number) => void }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<SourceType>("text");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      if (type === "file" && file) {
        const { id } = await uploadFile(file, { quiet: true });
        const r = await postJson("/api/observatory/upload", { fileId: id, title: title.trim() || file.name }, { quiet: true });
        return ((await r.json()) as { session: SessionSummary }).session;
      }
      const r = await postJson("/api/observatory/sessions", {
        title: title.trim(),
        sourceType: type,
        sourceUrl: url.trim() || undefined,
        sourceText: text.trim() || undefined,
      }, { quiet: true });
      return (await r.json()) as SessionSummary;
    },
    onSuccess: (session) => onCreated(session.id),
    onError: () => {}, // Shown in the form.
  });

  const ready = title.trim() && (type !== "file" || file);
  const submit = (e: FormEvent) => { e.preventDefault(); if (ready && !create.isPending) create.mutate(); };
  const media = type === "video" || type === "audio";

  return (
    <Modal open={open} onClose={onClose} title="New study session" hue="#B98CFF" paper>
      <form onSubmit={submit} className="space-y-6 p-6 md:p-8">
        <Labelled label="What are you studying?">
          <input className="ar-field" placeholder="Simon Sinek: How great leaders inspire action" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Labelled>
        <IconChoice legend="Kind of content" name="session-type" options={TYPES} value={type} onChange={(t) => { setType(t); create.reset(); }} />
        {media && (
          <Labelled label="Link">
            <input className="ar-field" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder={type === "video" ? "https://youtube.com/watch?v=" : "https://"} value={url} onChange={(e) => setUrl(e.target.value)} />
          </Labelled>
        )}
        {type === "file" ? (
          <div>
            <p className="mb-2 font-bold">Document <span className="ml-1 text-[15px] font-semibold text-black/65">PDF, DOCX or TXT, up to 25 MB</span></p>
            <FileDrop accept=".pdf,.docx,.doc,.txt,.md" what="a document" file={file} onPick={(f) => { setFile(f); if (!title.trim()) setTitle(f.name.replace(/\.[^/.]+$/, "")); }} />
          </div>
        ) : (
          <Labelled label={media ? "Transcript" : "Text"} hint="The labs work from this">
            <textarea className="ar-field h-32 resize-none" placeholder="Paste the full text, a transcript or the key passages" value={text} onChange={(e) => setText(e.target.value)} />
          </Labelled>
        )}
        <FormError>{create.error && errorMessage(create.error)}</FormError>
        <button type="submit" className="ar-enter group" disabled={!ready || create.isPending}>
          {create.isPending
            ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {type === "file" ? "Reading the file…" : "Opening it…"}</>
            : <>Start the session <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></>}
        </button>
      </form>
    </Modal>
  );
}
