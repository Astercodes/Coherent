import { File, FileText, Film, Music, Play } from "lucide-react";
import type { Material } from "../data";

export const MATERIAL_TYPES = ["video", "audio", "document", "speech", "interview", "article", "clip"];

export function youTubeId(url: string | null | undefined) {
  return url?.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/)?.[1] ?? null;
}

/** Something you can watch and copy: only YouTube can be cut to a clip. */
export const canShadow = (m: Material) => ["video", "speech", "interview", "clip"].includes(m.sourceType) && !!youTubeId(m.url);

/** How a resource opens inside the app. */
export function mediaOf(m: Material): "youtube" | "video" | "audio" | "pdf" | "none" {
  if (!m.url) return "none";
  if (youTubeId(m.url)) return "youtube";
  const path = m.url.toLowerCase().split("?")[0];
  if (/\.(mp4|mov|webm|m4v|avi)$/.test(path)) return "video";
  if (/\.(mp3|wav|ogg|m4a|aac|opus|flac)$/.test(path)) return "audio";
  return /\.pdf$/.test(path) ? "pdf" : "none";
}

export function MaterialIcon({ type, className }: { type: string; className?: string }) {
  const Icon = ["video", "clip", "interview"].includes(type) ? Film : type === "audio" ? Music : type === "document" ? File : type === "speech" ? Play : FileText;
  return <Icon className={className} aria-hidden="true" />;
}
