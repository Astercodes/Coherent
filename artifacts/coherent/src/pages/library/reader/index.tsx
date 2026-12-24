import { useCallback, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Dumbbell, Gauge, Gem, Highlighter, Loader2, NotebookPen, ScrollText, X } from "lucide-react";
import { floatAt, useTextSelection, type Spot } from "@/components/practice/selection";
import { clock } from "@/components/practice/workbench";
import { apiFetch } from "@/lib/api";
import { send, type Resource, type TranscriptSegment } from "../data";
import { PDFViewerPanel } from "../PDFViewerPanel";
import { DrillPanel, useDrill } from "./drill";
import { EMPTY_DRAFT, LedgerPanel } from "./ledger";
import { AnalysisPanel, MarksPanel, MinedPanel, ScriptPanel } from "./panels";
import { AddContent, Marked, Player } from "./sheet";
import { MARKS, MARK_COLORS, hasContent, sourceOf, type Analysis, type Clip, type Highlight, type LedgerNote, type MarkColor, type Mined, type Tab, type TabLook } from "./study";

const TABS: TabLook[] = [
  { id: "script", label: "Script", hue: "#5AA2FF", icon: ScrollText },
  { id: "analysis", label: "Analysis", hue: "#B98CFF", icon: Gauge },
  { id: "ledger", label: "Ledger", hue: "#FFC72C", icon: NotebookPen },
  { id: "mined", label: "Mined", hue: "#FF6A4A", icon: Gem },
  { id: "drill", label: "Drill", hue: "#4ADE80", icon: Dumbbell },
  { id: "marks", label: "Marks", hue: "#FF7AB8", icon: Highlighter },
];
const POP = { width: 356, height: 128 };

/** A list that belongs to the open resource, and a way to change it without loading it again. */
function useList<T>(id: number, name: string) {
  const client = useQueryClient();
  const key = ["library-reader", id, name];
  const { data = [] } = useQuery<T[]>({ queryKey: key, queryFn: async () => (await apiFetch(`/api/library/resources/${id}/${name}`)).json() as Promise<T[]> });
  return [data, (change: (list: T[]) => T[]) => client.setQueryData<T[]>(key, (list) => change(list ?? []))] as const;
}

/** A book, open: the content on a white sheet, and the tools for working on it beside it. */
export function Reader({ resource: opened, shelfName, opening, onClose, onStudy }: {
  resource: Resource; shelfName: string; opening: boolean; onClose: () => void; onStudy: () => void;
}) {
  const [resource, setResource] = useState(opened);
  const { id } = resource;
  const [tab, setTab] = useState<Tab>("script");
  const [time, setTime] = useState(0);
  const [selection, setSelection] = useState<{ text: string; spot: Spot | null }>({ text: "", spot: null });
  const [clips, setClips] = useState<Clip[]>([]);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [writing, setWriting] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const drill = useDrill();

  const [highlights, setHighlights] = useList<Highlight>(id, "highlights");
  const [mined, setMined] = useList<Mined>(id, "mined");
  const [ledger, setLedger] = useList<LedgerNote>(id, "ledger");

  const sheet = useRef<HTMLElement>(null);
  const aside = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);

  const select = useCallback((text: string, spot: Spot | null) => setSelection({ text, spot }), []);
  useTextSelection(sheet, select, 3);
  const clearSelection = () => { window.getSelection()?.removeAllRanges(); select("", null); };
  /** On a phone the tools sit under the page, so they come into view when the page sends you to them. */
  const show = (next: Tab) => {
    setTab(next);
    if (window.innerWidth < 1024) requestAnimationFrame(() => aside.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const source = sourceOf(resource);
  const segments = resource.transcriptSegments ?? [];
  const text = resource.transcript || resource.description;
  const playable = !!source && source.kind !== "pdf" && source.kind !== "link";

  const seek = (t: number) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "seekTo", args: [t, true] }), "*");
    const player = video.current ?? audio.current;
    if (player) { player.currentTime = t; void player.play().catch(() => {}); }
  };

  const mark = useMutation({
    mutationFn: (color: MarkColor) => send<Highlight>("POST", `resources/${id}/highlights`, { text: selection.text, color }),
    onSuccess: (h) => { setHighlights((l) => [h, ...l]); clearSelection(); setTab("marks"); },
  });
  const unmark = useMutation({
    mutationFn: (hid: number) => send("DELETE", `highlights/${hid}`),
    onSuccess: (_, hid) => setHighlights((l) => l.filter((h) => h.id !== hid)),
  });
  const mine = useMutation({
    mutationFn: (words: string) => send<Mined>("POST", `resources/${id}/mine`, { text: words, resourceTitle: resource.title }),
    onSuccess: (item) => { setMined((l) => [item, ...l]); setFresh(item.id); },
  });
  const startMining = (words: string) => { if (mine.isPending) return; clearSelection(); show("mined"); mine.mutate(words); };

  const script = useMutation({
    mutationFn: () => send<{ transcript: string; segments?: TranscriptSegment[] }>("POST", `resources/${id}/transcript`, { url: resource.url, title: resource.title, description: resource.description }),
    onSuccess: (d) => setResource((r) => ({ ...r, transcript: d.transcript, transcriptSegments: d.segments?.length ? d.segments : r.transcriptSegments })),
  });
  const analyse = useMutation({ mutationFn: () => send<Analysis>("POST", `resources/${id}/analysis`) });

  const note = useMutation({
    mutationFn: (n: { content: string; tags: string[] }) => send<LedgerNote>("POST", `resources/${id}/ledger`, n),
    onSuccess: (n) => { setLedger((l) => [n, ...l]); setDraft(EMPTY_DRAFT); setWriting(false); },
  });
  const unnote = useMutation({
    mutationFn: (nid: number) => send("DELETE", `ledger/${nid}`),
    onSuccess: (_, nid) => setLedger((l) => l.filter((n) => n.id !== nid)),
  });

  const counts: Partial<Record<Tab, number>> = { ledger: ledger.length, mined: mined.length, marks: highlights.length };
  const current = TABS.find((t) => t.id === tab)!;
  const notes = resource.notes && <div className="mx-auto max-w-[62ch] rounded-3xl bg-secondary p-5"><h3 className="font-bold">Your notes</h3><p className="mt-1 whitespace-pre-wrap font-medium leading-snug">{resource.notes}</p></div>;

  return (
    <DialogPrimitive.Root open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => { if (selection.text) { e.preventDefault(); clearSelection(); } }}
          className="lb-reader-in fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-background p-3 text-foreground outline-none md:p-5 lg:overflow-hidden"
        >
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <DialogPrimitive.Close className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted transition-colors hover:bg-[#343434]" aria-label="Close the book"><X className="h-5 w-5" /></DialogPrimitive.Close>
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="line-clamp-2 break-words text-xl font-bold leading-tight tracking-tight md:text-2xl">{resource.title}</DialogPrimitive.Title>
              <p className="line-clamp-1 font-medium text-white/75">{[resource.source, shelfName].filter(Boolean).join(", ")}</p>
            </div>
            <button type="button" onClick={onStudy} disabled={opening} className="group flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-6 font-bold text-[#0D0D0D] transition-colors hover:bg-secondary sm:w-auto">
              {opening ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening…</> : <>Study in the Observatory <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></>}
            </button>
          </header>

          <div className="grid shrink-0 gap-3 lg:min-h-0 lg:flex-1 lg:shrink lg:grid-cols-[minmax(0,1fr)_25.5rem]">
            <section ref={sheet} aria-label="Content" className="flex max-h-[60dvh] min-h-0 flex-col overflow-hidden rounded-[2rem] bg-white text-[#0D0D0D] lg:max-h-none">
              {!hasContent(resource) ? (
                <div className="min-h-0 flex-1 overflow-y-auto"><AddContent resource={resource} onAdded={(change) => setResource((r) => ({ ...r, ...change }))} /></div>
              ) : source?.kind === "pdf" ? (
                <><div className="h-[60dvh] min-h-0 lg:h-auto lg:flex-1"><PDFViewerPanel url={source.src} /></div>{notes && <div className="max-h-40 shrink-0 overflow-y-auto p-3">{notes}</div>}</>
              ) : (
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 md:p-10">
                  {source && <Player source={source} title={resource.title} players={{ frame, video, audio }} onTime={setTime} />}
                  {playable && !segments.length && !resource.transcript && (
                    <button type="button" className="wb-less min-h-13!" disabled={script.isPending} onClick={() => { show("script"); script.mutate(); }}>
                      {script.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} {script.isPending ? "Writing it out…" : "Get the script"}
                    </button>
                  )}
                  {text && <Marked text={text} highlights={highlights} />}
                  {notes}
                </div>
              )}
            </section>

            <aside ref={aside} aria-label="Tools" className="flex min-h-0 scroll-mt-3 flex-col gap-2">
              <nav aria-label="Tools" className="grid shrink-0 grid-cols-6 gap-0.5 rounded-3xl bg-card p-1.5">
                {TABS.map(({ id: tid, label, hue, icon: Icon }) => (
                  <button key={tid} type="button" aria-pressed={tab === tid} onClick={() => setTab(tid)} className="wb-tab" style={{ "--hue": hue } as CSSProperties}>
                    <span className="wb-tab-disc relative text-[#0D0D0D]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {!!counts[tid] && <span className="absolute -right-2.5 -top-2 min-w-5 rounded-full bg-white px-1 text-center text-xs font-bold leading-5 tabular-nums">{counts[tid]}</span>}
                    </span>
                    {label}
                  </button>
                ))}
              </nav>
              <div key={tab} className="ar-flood min-h-64 flex-1 rounded-[2rem] p-6 lg:overflow-y-auto text-[#0D0D0D]" style={{ "--hue": current.hue } as CSSProperties}>
                {tab === "script" && (
                  <ScriptPanel
                    segments={segments} time={time} loading={script.isPending} hasText={!!text && !playable} onGenerate={() => script.mutate()} onSeek={seek} onMine={startMining}
                    onNote={(words, at) => { setDraft((d) => ({ ...d, text: `[${clock(at)}] ${words}` })); setWriting(true); setTab("ledger"); }}
                    onClip={(picked) => { setClips((l) => [...picked.map((s, i) => ({ ...s, id: Date.now() + i })), ...l]); setTab("drill"); }}
                  />
                )}
                {tab === "analysis" && <AnalysisPanel analysis={analyse.data ?? null} loading={analyse.isPending} ready={!!text} onAnalyse={() => analyse.mutate()} />}
                {tab === "ledger" && <LedgerPanel notes={ledger} draft={draft} saving={note.isPending} writing={writing} onWriting={setWriting} onDraft={setDraft} onSave={(content, tags) => note.mutate({ content, tags })} onDelete={(nid) => unnote.mutate(nid)} />}
                {tab === "mined" && <MinedPanel items={mined} mining={mine.isPending ? mine.variables : ""} freshId={fresh} onPractice={(item) => { drill.start(item); setTab("drill"); }} />}
                {tab === "drill" && <DrillPanel drill={drill} items={mined} clips={clips} segments={segments} playable={playable} onSeek={seek} onDropClip={(cid) => setClips((l) => l.filter((c) => c.id !== cid))} />}
                {tab === "marks" && <MarksPanel highlights={highlights} onDelete={(hid) => unmark.mutate(hid)} />}
              </div>
            </aside>
          </div>

          {selection.text && selection.spot && (
            <div role="group" aria-label="With the selection" className="wb-pop fixed z-50 rounded-3xl bg-[#0D0D0D] p-2 text-white shadow-2xl" style={{ width: POP.width, ...floatAt(selection.spot, POP.width, POP.height) }}>
              <div className="flex gap-1">
                <button type="button" onClick={() => startMining(selection.text)} disabled={mine.isPending} className="min-h-12 flex-1 rounded-2xl bg-primary font-bold text-[#0D0D0D] transition-colors hover:enabled:bg-secondary">{mine.isPending ? "Mining…" : "Mine to Vault"}</button>
                <button type="button" onClick={clearSelection} aria-label="Clear the selection" className="flex h-12 w-12 items-center justify-center rounded-2xl transition-colors hover:bg-white/15"><X className="h-5 w-5" /></button>
              </div>
              <div className="mt-1 grid grid-cols-5 gap-1" role="group" aria-label="Highlight as">
                {MARK_COLORS.map((c) => (
                  <button key={c} type="button" disabled={mark.isPending} onClick={() => mark.mutate(c)} className="min-h-14 rounded-2xl px-0.5 text-[13px] font-bold leading-tight text-[#0D0D0D] transition-transform hover:enabled:-translate-y-0.5" style={{ background: MARKS[c].hue }}>{MARKS[c].label}</button>
                ))}
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
