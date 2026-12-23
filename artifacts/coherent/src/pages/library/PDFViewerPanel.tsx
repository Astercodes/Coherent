import { useState, useCallback } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import {
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Loader2, FileX, RotateCcw,
} from "lucide-react";
// Vite ?url tells it to copy the worker to the build output and return its public URL
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PDFViewerPanelProps {
  url: string;
}

export function PDFViewerPanel({ url }: PDFViewerPanelProps) {
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [pageInput, setPageInput] = useState("1");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDocLoadSuccess = useCallback(({ numPages: n }: { numPages: number }) => {
    setNumPages(n);
    setLoaded(true);
  }, []);

  const onDocLoadError = useCallback((err: Error) => {
    setError(err.message || "Failed to load PDF");
    setLoaded(true);
  }, []);

  function goTo(p: number) {
    const clamped = Math.max(1, Math.min(numPages || 1, p));
    setPage(clamped);
    setPageInput(String(clamped));
  }

  function handlePageInputBlur() {
    const n = parseInt(pageInput, 10);
    goTo(isNaN(n) ? page : n);
  }

  function zoom(delta: number) {
    setScale(s => {
      const next = Math.round((s + delta) * 10) / 10;
      return Math.max(0.5, Math.min(3.0, next));
    });
  }

  return (
    <div className="flex flex-col h-full" style={{ background: "#F5F5F5" }}>

      {/* ── Toolbar ── */}
      <div
        className="flex items-center gap-2 px-4 py-2 shrink-0 select-none"
        style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}
      >
        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => goTo(page - 1)}
            disabled={!loaded || page <= 1}
            className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors disabled:opacity-35 hover:bg-gray-100"
          >
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          </button>

          <div className="flex items-center gap-1.5">
            <input
              value={pageInput}
              onChange={e => setPageInput(e.target.value)}
              onBlur={handlePageInputBlur}
              onKeyDown={e => { if (e.key === "Enter") handlePageInputBlur(); }}
              disabled={!loaded || !!error}
              className="w-10 text-center border border-gray-300 rounded-lg py-0.5 text-xs bg-white focus:outline-none focus:border-[#FF4D2E] disabled:opacity-50"
              style={{ color: "#1F2937" }}
            />
            <span className="text-xs text-gray-400">/ {numPages || "—"}</span>
          </div>

          <button
            onClick={() => goTo(page + 1)}
            disabled={!loaded || page >= numPages}
            className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors disabled:opacity-35 hover:bg-gray-100"
          >
            <ChevronRight className="w-4 h-4 text-gray-600" />
          </button>
        </div>

        <div className="h-4 w-px bg-gray-200 mx-1" />

        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => zoom(-0.1)}
            disabled={scale <= 0.5}
            className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors disabled:opacity-35 hover:bg-gray-100"
          >
            <ZoomOut className="w-3.5 h-3.5 text-gray-600" />
          </button>

          <span className="text-xs font-mono text-gray-500 min-w-[42px] text-center">
            {Math.round(scale * 100)}%
          </span>

          <button
            onClick={() => zoom(0.1)}
            disabled={scale >= 3.0}
            className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors disabled:opacity-35 hover:bg-gray-100"
          >
            <ZoomIn className="w-3.5 h-3.5 text-gray-600" />
          </button>

          <button
            onClick={() => setScale(1.1)}
            title="Reset zoom"
            className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors hover:bg-gray-100"
          >
            <RotateCcw className="w-3 h-3 text-gray-400" />
          </button>
        </div>

        <div className="flex-1" />

        {/* Page count badge */}
        {numPages > 0 && (
          <span className="text-[11px] font-semibold text-gray-400">
            {numPages} {numPages === 1 ? "page" : "pages"}
          </span>
        )}
      </div>

      {/* ── PDF Content ── */}
      <div
        className="flex-1 overflow-auto flex flex-col items-center py-6 gap-4"
        style={{ background: "#E8E8E8" }}
      >
        {error ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center px-8">
            <div className="h-16 w-16 rounded-2xl flex items-center justify-center bg-red-50 border border-red-100">
              <FileX className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-700">Could not load PDF</p>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">{error}</p>
            </div>
          </div>
        ) : (
          <Document
            file={url}
            onLoadSuccess={onDocLoadSuccess}
            onLoadError={onDocLoadError}
            loading={
              <div className="flex flex-col items-center gap-3 py-20">
                <Loader2 className="w-8 h-8 text-[#FF4D2E] animate-spin" />
                <p className="text-sm text-gray-500">Loading PDF…</p>
              </div>
            }
          >
            {loaded && !error && (
              <Page
                pageNumber={page}
                scale={scale}
                renderTextLayer={true}
                renderAnnotationLayer={true}
                className="shadow-xl"
              />
            )}
          </Document>
        )}
      </div>
    </div>
  );
}
