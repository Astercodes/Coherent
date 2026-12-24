import type { LucideIcon } from "lucide-react";
import type { Resource, TranscriptSegment } from "../data";

export type MarkColor = "yellow" | "blue" | "green" | "pink" | "orange";
export type Highlight = { id: number; text: string; color: MarkColor };
export type Mined = {
  id: number; vaultItemId: number | null; type: string; name: string; content: string;
  explanation: string; formula: string; timestampSeconds: number | null;
};
export type LedgerNote = { id: number; content: string; tags: string[]; createdAt: string };
export type Analysis = {
  summary?: string; communicationScore?: number; toneAnalysis?: string; structuralBreakdown?: string; powerPhrases?: string[];
  patterns?: { name: string; description: string; formula: string }[];
  persuasion?: { technique: string; example: string; effect: string }[];
};

export type Tab = "script" | "analysis" | "ledger" | "mined" | "drill" | "marks";
export type TabLook = { id: Tab; label: string; hue: string; icon: LucideIcon };

export const MARKS: Record<MarkColor, { label: string; hue: string }> = {
  yellow: { label: "Phrase", hue: "#FFD84D" },
  blue: { label: "Structure", hue: "#7DB5FF" },
  green: { label: "Connector", hue: "#6FE39A" },
  pink: { label: "Story", hue: "#FF9CCB" },
  orange: { label: "Tone shift", hue: "#FFA765" },
};
export const MARK_COLORS = Object.keys(MARKS) as MarkColor[];

export type Source =
  | { kind: "youtube" | "vimeo" | "spotify"; src: string }
  | { kind: "audio" | "video" | "pdf"; src: string }
  | { kind: "link"; src: string };

/** What the reader can show for a resource besides its text. A link comes before an uploaded recording. */
export function sourceOf({ url, fileUrl, type }: Resource): Source | null {
  if (fileUrl && /\.pdf$/i.test(fileUrl)) return { kind: "pdf", src: fileUrl };
  if (url) {
    const youtube = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)?.[1];
    if (youtube) return { kind: "youtube", src: `https://www.youtube.com/embed/${youtube}?rel=0&modestbranding=1&enablejsapi=1` };
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];
    if (vimeo) return { kind: "vimeo", src: `https://player.vimeo.com/video/${vimeo}` };
    const spotify = url.match(/open\.spotify\.com\/(track|episode|album|playlist|show)\/([A-Za-z0-9]+)/);
    if (spotify) return { kind: "spotify", src: `https://open.spotify.com/embed/${spotify[1]}/${spotify[2]}` };
    if (/\.(mp3|m4a|ogg|wav|aac)(\?|$)/i.test(url)) return { kind: "audio", src: url };
  }
  if (fileUrl && /\.(mp3|m4a|ogg|wav|aac|flac)$/i.test(fileUrl)) return { kind: "audio", src: fileUrl };
  if (fileUrl && /\.(mp4|mov|avi|mkv|webm)$/i.test(fileUrl)) return { kind: type === "audio" ? "audio" : "video", src: fileUrl };
  return url ? { kind: "link", src: url } : null;
}

export const hasContent = (r: Resource) => !!(r.description || r.url || r.transcript || r.fileUrl);
export type Clip = TranscriptSegment & { id: number };
