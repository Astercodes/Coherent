import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
// Vite ?url copies the worker to the build output and returns its public URL
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const ROUND = "flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:enabled:bg-black/[0.07] disabled:opacity-35";

/** One page of a PDF at a time. At 100% a page is as wide as the sheet. */
export function PDFViewerPanel({ url }: { url: string }) {
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [typed, setTyped] = useState("1");
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const desk = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = desk.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setWidth(Math.min(860, el.clientWidth - 24)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const goTo = (n: number) => {
    const next = Math.max(1, Math.min(pages || 1, Number.isFinite(n) ? n : page));
    setPage(next);
    setTyped(String(next));
    desk.current?.scrollTo(0, 0);
  };
  const zoomBy = (delta: number) => setZoom((z) => Math.max(0.5, Math.min(3, Math.round((z + delta) * 10) / 10)));

  return (
    <div className="flex h-full min-h-0 flex-col text-[#0D0D0D]">
      <div className="flex shrink-0 select-none items-center justify-between gap-2 border-b-2 border-black/[0.07] p-2 font-bold">
        <div className="flex items-center gap-1">
          <button type="button" className={ROUND} aria-label="Previous page" disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft className="h-6 w-6" /></button>
          <input
            aria-label="Page" inputMode="numeric" value={typed} disabled={!pages}
            onChange={(e) => setTyped(e.target.value)} onBlur={() => goTo(parseInt(typed, 10))} onKeyDown={(e) => { if (e.key === "Enter") goTo(parseInt(typed, 10)); }}
            className="h-11 w-14 rounded-xl bg-black/[0.07] text-center tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-black"
          />
          <span className="whitespace-nowrap px-1 tabular-nums">{pages > 0 && `of ${pages}`}</span>
          <button type="button" className={ROUND} aria-label="Next page" disabled={page >= pages} onClick={() => goTo(page + 1)}><ChevronRight className="h-6 w-6" /></button>
        </div>
        <div className="flex items-center">
          <button type="button" className={ROUND} aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => zoomBy(-0.1)}><ZoomOut className="h-5 w-5" /></button>
          <button type="button" className="h-11 w-16 rounded-full tabular-nums transition-colors hover:bg-black/[0.07]" title="Fit the page" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button type="button" className={ROUND} aria-label="Zoom in" disabled={zoom >= 3} onClick={() => zoomBy(0.1)}><ZoomIn className="h-5 w-5" /></button>
        </div>
      </div>

      <div ref={desk} className="min-h-0 flex-1 overflow-auto bg-[#DDE3EB]">
        {failed ? (
          <div className="px-8 py-20 text-center"><p className="text-2xl font-bold tracking-tight">This PDF won't open</p><p className="mt-2 font-medium">The file may be damaged or protected.</p></div>
        ) : (
          <Document
            file={url}
            onLoadSuccess={({ numPages }) => setPages(numPages)}
            onLoadError={() => setFailed(true)}
            loading={<p role="status" className="flex items-center justify-center gap-3 py-24 text-lg font-bold"><Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> Opening the PDF…</p>}
          >
            {pages > 0 && width > 0 && <Page pageNumber={page} width={width * zoom} className="mx-auto my-3 w-fit" />}
          </Document>
        )}
      </div>
    </div>
  );
}
