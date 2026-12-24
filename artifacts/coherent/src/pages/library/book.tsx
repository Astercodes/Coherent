import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { TYPES, coverHue, type Resource } from "./data";

const INK = "#0D0D0D";

/** A few shapes for the front of a book. `alt` is whichever of white and black shows up on the cover's colour. */
const ART: ((alt: string) => ReactNode)[] = [
  (alt) => <><circle cx="150" cy="150" r="90" fill={INK} /><circle cx="150" cy="150" r="42" fill={alt} /></>,
  () => <>{[0, 1, 2, 3, 4].map((i) => <rect key={i} y={50 + i * 34} x={i * 22} width="200" height="18" fill={INK} />)}</>,
  (alt) => <><path d="M0 200 70 70l70 130z" fill={INK} /><path d="M80 200l60-90 60 90z" fill={alt} /></>,
  (alt) => <><path d="M60 200a70 70 0 0 1 140 0z" fill={INK} /><circle cx="130" cy="88" r="26" fill={alt} /></>,
  (alt) => <><rect x="70" y="70" width="65" height="65" fill={INK} /><rect x="135" y="70" width="65" height="65" fill={alt} /><rect x="70" y="135" width="65" height="65" fill={alt} /><rect x="135" y="135" width="65" height="65" fill={INK} /></>,
  () => <>{[88, 62, 36].map((r) => <circle key={r} cx="200" cy="200" r={r * 1.6} fill="none" stroke={INK} strokeWidth="17" />)}</>,
  (alt) => <><path d="M200 60v140H60z" fill={INK} /><circle cx="78" cy="98" r="24" fill={alt} /></>,
];

const lengthClass = (title: string) => (title.length > 44 ? "lb-cover-long" : title.length > 22 ? "lb-cover-mid" : "");

/** The front of a book. */
export function Cover({ resource, className, children }: { resource: Resource; className?: string; children?: ReactNode }) {
  const hue = coverHue(resource.id);
  return (
    <span className={cn("lb-cover", className)} style={{ background: hue }}>
      <svg viewBox="0 0 200 200" className="lb-cover-art" aria-hidden="true">{ART[resource.id % ART.length](hue === "#FFFFFF" ? "#FF6A4A" : "#fff")}</svg>
      <span className={cn("lb-cover-title", lengthClass(resource.title))}>{resource.title}</span>
      {resource.source && <span className="mt-1.5 line-clamp-1 font-semibold">{resource.source}</span>}
      {children}
    </span>
  );
}

/** A book seen from the side, on a shelf. A ribbon means it's being read, and a tick means it's finished. */
export function Spine({ resource, index, onOpen }: { resource: Resource; index: number; onOpen: () => void }) {
  const { title, id, type, progressStatus } = resource;
  const lines = Math.min(4, Math.ceil(title.length / 19));
  const { icon: Icon, label } = TYPES[type];
  const status = progressStatus === "in_progress" ? ", in progress" : progressStatus === "completed" ? ", finished" : "";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="lb-spine"
      data-look={id % 4}
      title={title}
      aria-label={`${title}, ${label.toLowerCase()}${status}`}
      style={{ "--hue": coverHue(id), "--w": `${1.75 + lines * 1.25}rem`, "--h": `${12.25 + ((id * 7) % 5) * 0.55}rem`, "--i": Math.min(index, 24) } as CSSProperties}
    >
      {progressStatus === "in_progress" && <span className="lb-ribbon" />}
      <span className="lb-spine-title">{title}</span>
      {progressStatus === "completed"
        ? <Check className="h-5 w-5 shrink-0 rounded-full bg-[#0D0D0D] p-1 text-white" strokeWidth={4} />
        : type !== "document" && <Icon className="h-[1.125rem] w-[1.125rem] shrink-0" />}
    </button>
  );
}
