import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Person } from "@/components/practice/person";
import { useBusy } from "@/components/practice/workbench";
import { faceFor, KIND_LOOK, WRITER_COLORS } from "./look";
import { useRoom } from "./room";
import { changePiece, keepTools, toolId, useKept } from "./saved";
import { KeepButton, ToolCard } from "./tool";
import type { Kind, Model, Piece, Tool } from "./types";
import { cut, marksIn } from "./words";

export const structureOf = (m: Model): Tool => ({
  kind: "structure", name: m.structure.name, quote: "", meaning: m.structure.why, use: "", example: "", parts: m.parts.map(({ name, does }) => ({ name, does })),
});

const FILTERS: Kind[] = ["structure", "pattern", "phrase", "word"];

/** The writer's piece, taken apart. */
export function Study({ piece, index, onWrite }: { piece: Piece; index: number; onWrite: () => void }) {
  const writer = piece.writers[index];
  const model = piece.models[index];
  const tools = model?.tools;
  const first = writer.name.split(" ")[0];
  const { ask, halt } = useRoom();
  const [busy, run] = useBusy();
  const [failed, setFailed] = useState(false);
  const [off, setOff] = useState<Kind[]>([]);
  const [open, setOpen] = useState<Tool | null>(null);
  const kept = useKept();

  const load = () => run(async () => {
    setFailed(false);
    try {
      let written = model;
      if (!written) {
        const d = await ask<Model>("model", { brief: piece.brief, writer });
        if (!d) { setFailed(true); return; }
        written = d;
        changePiece(piece.id, (p) => ({ models: { ...p.models, [index]: d } }));
      }
      const found = await ask<{ tools: Tool[] }>("tools", { brief: piece.brief, model: written });
      const whole = written;
      if (found) changePiece(piece.id, (p) => ({ models: { ...p.models, [index]: { ...whole, tools: found.tools } } }));
      else setFailed(true);
    } catch (error) { setFailed(true); throw error; }
  });
  const started = useRef(false);
  useEffect(() => {
    if (started.current || tools) return;
    started.current = true;
    void load();
  }, []);

  const face = <Person color={WRITER_COLORS[index % 3]} index={index + 1} emotion={faceFor(writer.face)} className="h-14 w-14" />;
  if (!model) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center" role="status">
        <Person color={WRITER_COLORS[index % 3]} index={index + 1} emotion={failed ? "confused" : "resolute"} className={failed ? "h-28 w-28" : "wr-at-work h-28 w-28"} />
        <p className="mt-8 text-3xl font-bold tracking-tight md:text-5xl">{failed ? `${first}'s piece didn't come through` : `${first} is writing`}</p>
        {failed ? <button type="button" className="ar-enter mt-6 max-w-xs" onClick={load}>Try again</button> : <p className="mt-3 max-w-md text-lg text-muted-foreground">{writer.voice}</p>}
        {halt}
      </div>
    );
  }

  const structure = structureOf(model);
  const all = [structure, ...(tools ?? [])];
  const shows = (k: Kind) => !off.includes(k);
  const from = `${writer.name}, “${model.title}”`;
  const marked = (tools ?? []).filter((t) => shows(t.kind));
  const allKept = all.every((t) => kept.some((k) => k.id === toolId(t)));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {face}
        <p className="min-w-0 flex-1 basis-60 leading-snug"><b className="block text-xl tracking-tight">{writer.name}</b><span className="text-muted-foreground">{writer.voice}</span></p>
        <button type="button" className="wr-go" onClick={onWrite}>Write my own <ArrowRight className="h-5 w-5" aria-hidden="true" /></button>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <article className="wr-sheet wr-sheet-study ar-rise">
          <h1 className="font-serif text-3xl font-bold leading-tight text-balance md:text-4xl">{model.title}</h1>
          <div className="mt-6 space-y-6" data-parts={shows("structure") || undefined}>
            {model.parts.map((part, i) => (
              <section key={i} className="wr-part">
                {shows("structure") && <header><b className="wr-number">{i + 1}</b><span><b>{part.name}</b> {part.does}</span></header>}
                <p className="wr-prose">
                  {cut(part.text, marksIn(part.text, marked)).map((run, j) => {
                    if (!run.on.length) return run.text;
                    const pattern = run.on.find((t) => t.kind === "pattern");
                    const small = run.on.find((t) => t.kind !== "pattern");
                    return (
                      // A real button can't run over the end of a line.
                      <span key={j} role="button" tabIndex={0} onClick={() => setOpen(run.on[0])} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(run.on[0]); } }} className="wr-tap" title={run.on[0].name}
                        style={{ "--under": pattern ? KIND_LOOK.pattern.hue : "transparent", "--back": small ? KIND_LOOK[small.kind].hue : "transparent" } as CSSProperties}>{run.text}</span>
                    );
                  })}
                </p>
              </section>
            ))}
          </div>
        </article>

        <aside className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold tracking-tight">What to take</h2>
            {tools && <button type="button" className="wr-chip" disabled={allKept} onClick={() => keepTools(all, from)}>{allKept ? "All kept" : "Keep all"}</button>}
          </div>
          {FILTERS.map((kind) => {
            const look = KIND_LOOK[kind];
            const mine = all.filter((t) => t.kind === kind);
            return (
              <section key={kind} className="wr-take-group" style={{ "--hue": look.hue } as CSSProperties}>
                <button type="button" className="wr-toggle" aria-pressed={shows(kind)} onClick={() => setOff(shows(kind) ? [...off, kind] : off.filter((k) => k !== kind))}><i aria-hidden="true" />{kind === "structure" ? look.one : look.many}<span>{shows(kind) ? "On the page" : "Hidden"}</span></button>
                {mine.length > 0 ? (
                  <ul>{mine.map((t) => <li key={toolId(t)}><button type="button" onClick={() => setOpen(t)}><b>{t.name}</b><span>{t.meaning}</span></button><KeepButton tool={t} from={from} /></li>)}</ul>
                ) : failed && !busy ? <button type="button" className="wr-chip mt-1" onClick={load}>Try again</button>
                  : <p className="flex items-center gap-2 py-2 text-muted-foreground" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Marking the page</p>}
              </section>
            );
          })}
        </aside>
      </div>
      <button type="button" className="ar-enter mt-8" onClick={onWrite}>Write my own <ArrowRight className="h-5 w-5" aria-hidden="true" /></button>
      {open && <ToolCard tool={open} from={from} ask={ask} onClose={() => setOpen(null)} />}
      {halt}
    </div>
  );
}
