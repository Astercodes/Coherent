import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, X } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { AudioPlayer } from "@/components/practice/audio-player";
import { floatAt, useTextSelection, type Spot } from "@/components/practice/selection";
import { BackButton } from "@/components/practice/ui";
import { apiFetch, postJson } from "@/lib/api";
import { PDFViewerPanel } from "@/pages/library/PDFViewerPanel";
import { LAYERS, VideoPlayer, Words, type Highlight, type Layer } from "./content";
import { Glyph } from "./glyph";
import { LabScreen } from "./labs";
import { LABS, type LabId, type SessionSummary } from "./look";
import { MinePanel, NotesPanel, type MinedItem, type Note } from "./mine";
import "@/components/practice/practice.css";
import "./observatory.css";

type Session = SessionSummary & {
  sourceUrl: string | null; sourceText: string | null; sourceFileName: string | null;
  activeLayer: Layer; minedItems: MinedItem[]; notes: Note[];
};

type Tab = "mining" | "notes" | LabId;
const TABS: { id: Tab; label: string; hue: string }[] = [
  { id: "mining", label: "Mine", hue: "#FF6A4A" },
  { id: "notes", label: "Notes", hue: "#FFFFFF" },
  ...LABS.map((l) => ({ id: l.id, label: l.tab, hue: l.hue })),
];

/** A PDF draws its own page, so it only reports what is selected. */
function PdfSheet({ url, onSelect }: { url: string; onSelect: (text: string, spot: Spot | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useTextSelection(ref, onSelect);
  return <div ref={ref} className="h-full"><PDFViewerPanel url={url} /></div>;
}

export default function ObservatorySession() {
  const id = parseInt(useParams<{ id: string }>().id ?? "0", 10);
  const [, navigate] = useLocation();
  const client = useQueryClient();

  const [layer, setLayer] = useState<Layer>("raw");
  const [tab, setTab] = useState<Tab>("mining");
  const [selection, setSelection] = useState<{ text: string; spot: Spot | null }>({ text: "", spot: null });
  const [time, setTime] = useState(0);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [justMined, setJustMined] = useState(0);
  const panel = useRef<HTMLDivElement>(null);

  const { data: session, isLoading } = useQuery<Session>({
    queryKey: ["observatory-session", id],
    queryFn: async () => (await apiFetch(`/api/observatory/sessions/${id}`, { quiet: true })).json() as Promise<Session>,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["observatory-session", id] });
    void client.invalidateQueries({ queryKey: ["observatory-sessions"] });
  };
  const patch = (body: object) => apiFetch(`/api/observatory/sessions/${id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });

  useEffect(() => { if (session?.activeLayer) setLayer(session.activeLayer); }, [session?.activeLayer]);

  // Keeps your place in a recording.
  const timeRef = useRef(time);
  timeRef.current = time;
  const isMedia = !!session && session.sourceType !== "text";
  useEffect(() => {
    if (!isMedia) return;
    let last = 0;
    const timer = setInterval(() => {
      if (timeRef.current > 0 && timeRef.current !== last) {
        last = timeRef.current;
        void patch({ lastPosition: last }).catch(() => {});
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [id, isMedia]);

  useEffect(() => {
    if (!justMined) return;
    const timer = setTimeout(() => setJustMined(0), 3000);
    return () => clearTimeout(timer);
  }, [justMined]);

  const stamp = () => (time > 0 ? time : undefined);
  const mine = useMutation({
    mutationFn: async (text: string) => (await postJson(`/api/observatory/sessions/${id}/mine`, { text, timestampSeconds: stamp() })).json() as Promise<{ savedToVault: number }>,
    onSuccess: (data) => {
      refresh();
      clearSelection();
      setJustMined(data.savedToVault);
      setTab("mining");
    },
  });
  const addNote = useMutation({
    mutationFn: async (content: string) => { await postJson(`/api/observatory/sessions/${id}/notes`, { content, timestampSeconds: stamp() }); },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (path: string) => { await apiFetch(`/api/observatory/sessions/${id}/${path}`, { method: "DELETE" }); },
    onSuccess: refresh,
  });
  const complete = useMutation({ mutationFn: async () => { await patch({ status: "completed" }); }, onSuccess: refresh });
  const detect = useMutation({
    mutationFn: async (text: string) => (await postJson(`/api/observatory/sessions/${id}/auto-detect`, { text })).json() as Promise<{ highlights?: Highlight[] }>,
    onSuccess: (data) => {
      setHighlights(data.highlights ?? []);
      if (data.highlights?.length) setLayer("patterns");
    },
  });

  const select = useCallback((text: string, spot: Spot | null) => setSelection({ text, spot }), []);
  const clearSelection = () => { window.getSelection()?.removeAllRanges(); select("", null); };
  const openTab = (next: Tab) => { setTab(next); panel.current?.scrollTo(0, 0); };

  if (isLoading) {
    return <div className="flex h-full flex-col items-center justify-center gap-5" role="status"><Glyph id="observation" className="h-24 w-24 animate-pulse rounded-full bg-[#B98CFF] p-3" /><p className="text-lg font-bold">Opening the session…</p></div>;
  }
  if (!session) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight">This session isn't here</h1>
        <p className="max-w-sm text-lg font-medium text-white/75">It may have been deleted.</p>
        <Link href="/observatory" className="ar-enter w-auto! px-8">Back to the Observatory</Link>
      </div>
    );
  }

  const { sourceType, sourceUrl, sourceText } = session;
  const words = sourceText && <Words text={sourceText} highlights={highlights} layer={layer} mined={session.minedItems} onSelect={select} />;
  const pdf = sourceType === "file" && sourceUrl;
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const context = selection.text || undefined;

  return (
    <div className="flex flex-col gap-3 pb-8 lg:h-full lg:pb-0">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <BackButton onClick={() => navigate("/observatory")}><span className="sr-only sm:not-sr-only">Observatory</span></BackButton>
        <h1 className="line-clamp-2 min-w-0 flex-1 break-words text-xl font-bold leading-tight tracking-tight md:text-2xl">{session.title}</h1>
        <div className="flex w-full gap-2 sm:w-auto">
          <button type="button" onClick={() => complete.mutate()} disabled={complete.isPending || session.status === "completed"} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-muted px-5 text-[15px] font-bold transition-colors hover:enabled:bg-[#343434]">
            {complete.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
            {session.status === "completed" ? "Completed" : "Complete"}
          </button>
          <Link href="/arena" className="group flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-[15px] font-bold text-[#0D0D0D] transition-colors hover:bg-secondary">
            Practice in Arena <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_25.5rem]">
        {/* ── What you're studying ── */}
        <section aria-label="Content" className="flex max-h-[62dvh] min-h-0 flex-col overflow-hidden rounded-[2rem] bg-white text-[#0D0D0D] lg:max-h-none">
          {sourceType === "text" && sourceText && (
            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-black/[0.07] p-3 md:px-5">
              <div className="flex flex-wrap gap-1" role="group" aria-label="What to highlight">
                {LAYERS.map((l) => (
                  <button key={l.id} type="button" aria-pressed={layer === l.id} onClick={() => { setLayer(l.id); void patch({ activeLayer: l.id }).catch(() => {}); }} className="min-h-11 rounded-full px-3.5 text-[15px] font-bold transition-colors hover:bg-black/[0.07] aria-pressed:bg-[#0D0D0D] aria-pressed:text-white">
                    {l.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => detect.mutate(sourceText)} disabled={detect.isPending} className="flex min-h-11 items-center gap-2 rounded-full bg-secondary px-5 text-[15px] font-bold transition-transform hover:enabled:scale-[1.03] sm:ml-auto">
                {detect.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {detect.isPending ? "Looking…" : "Spot them for me"}
              </button>
            </div>
          )}
          {pdf ? <PdfSheet url={sourceUrl} onSelect={(text) => text && select(text, null)} /> : (
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 md:p-10">
              {sourceType === "video" && sourceUrl && <VideoPlayer url={sourceUrl} onTime={setTime} />}
              {sourceType === "audio" && sourceUrl && <AudioPlayer url={sourceUrl} onTime={setTime} />}
              {sourceType === "file" && <p className="font-bold">Text from {session.sourceFileName ?? "your document"}</p>}
              {words || (
                <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
                  {sourceUrl ? "There's no transcript here, so pause and type the lines worth keeping in Mine." : "This session has no content yet. The labs will work from its title."}
                </p>
              )}
            </div>
          )}
        </section>

        {/* ── What you do with it ── */}
        <aside aria-label="Labs" className="flex min-h-0 flex-col gap-2">
          <nav aria-label="Labs" className="grid shrink-0 grid-cols-6 gap-0.5 rounded-3xl bg-card p-1.5">
            {TABS.map((t) => (
              <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => openTab(t.id)} className="wb-tab" style={{ "--hue": t.hue } as CSSProperties}>
                <span className="wb-tab-disc"><Glyph id={t.id} className="h-6 w-6" /></span>
                {t.label}
              </button>
            ))}
          </nav>
          <div ref={panel} key={tab} className="ar-flood min-h-0 flex-1 overflow-y-auto rounded-[2rem] p-6 text-[#0D0D0D]" style={{ "--hue": current.hue } as CSSProperties}>
            {tab === "mining" ? (
              <MinePanel
                items={session.minedItems} highlights={highlights} selected={selection.text}
                canSelect={!!sourceText || !!pdf} canType={sourceType !== "text"} mining={mine.isPending}
                onMine={(text) => mine.mutate(text)} onClear={clearSelection} onDelete={(mid) => remove.mutate(`mined/${mid}`)}
              />
            ) : tab === "notes" ? (
              <NotesPanel notes={session.notes} at={time} adding={addNote.isPending} onAdd={(text, done) => addNote.mutate(text, { onSuccess: done })} onDelete={(nid) => remove.mutate(`notes/${nid}`)} />
            ) : (
              <LabScreen id={tab} sessionId={id} context={context} onClearContext={clearSelection} />
            )}
          </div>
        </aside>
      </div>

      {selection.text && selection.spot && (
        <div className="wb-pop fixed z-50 flex w-52 items-center gap-1 rounded-full bg-primary p-1 text-[#0D0D0D] shadow-2xl" style={floatAt(selection.spot, 208, 52)}>
          <button type="button" onClick={() => mine.mutate(selection.text)} disabled={mine.isPending} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full font-bold transition-colors hover:enabled:bg-black/10">
            {mine.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {mine.isPending ? "Mining…" : "Mine this"}
          </button>
          <button type="button" onClick={clearSelection} className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/10" aria-label="Clear the selection"><X className="h-5 w-5" /></button>
        </div>
      )}
      {justMined > 0 && (
        <p role="status" className="wb-pop fixed inset-x-0 bottom-6 z-50 mx-auto flex w-fit items-center gap-2 rounded-full bg-[#4ADE80] px-6 py-3.5 font-bold text-[#0D0D0D] shadow-2xl">
          <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> {justMined} saved to your Vault
        </p>
      )}
    </div>
  );
}
