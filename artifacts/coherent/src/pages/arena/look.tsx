import type { ReactNode } from "react";
import {
  AlertTriangle, BarChart3, Briefcase, Building2, ClipboardList, Coffee, Compass, Flame, Globe2, GraduationCap,
  Handshake, Headphones, HeartHandshake, Lightbulb, Megaphone, MessagesSquare, Mic, Network, Presentation,
  Puzzle, Siren, Sparkles, Star, Swords, Users, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DIFFICULTY_CONFIG, type Difficulty } from "./data";

/** Each room's own colour and mark, by category id. */
const ROOMS: Record<string, { hue: string; icon: LucideIcon }> = {
  pitch: { hue: "#FF8A3D", icon: Presentation },
  meeting: { hue: "#5AA2FF", icon: Users },
  interview: { hue: "#B98CFF", icon: Briefcase },
  negotiation: { hue: "#FFC72C", icon: Handshake },
  conflict: { hue: "#FF6B62", icon: Flame },
  leadership: { hue: "#FFB020", icon: Compass },
  speaking: { hue: "#FF7AB8", icon: Megaphone },
  networking: { hue: "#35D4EE", icon: Network },
  sales: { hue: "#4ADE80", icon: Lightbulb },
  customer: { hue: "#2DD4BF", icon: Headphones },
  casual: { hue: "#FFD35C", icon: Coffee },
  pressure: { hue: "#FF4D2E", icon: Siren },
  presentation: { hue: "#A78BFA", icon: BarChart3 },
  panel: { hue: "#8B95FF", icon: Mic },
  teaching: { hue: "#B4EC51", icon: GraduationCap },
  feedback: { hue: "#FF7D92", icon: ClipboardList },
  collaboration: { hue: "#4CC4FF", icon: Puzzle },
  authority: { hue: "#D5DCE6", icon: Building2 },
  influence: { hue: "#EE7BFF", icon: Sparkles },
  crisis: { hue: "#FF7A1F", icon: AlertTriangle },
  branding: { hue: "#FFE04A", icon: Star },
  debate: { hue: "#FF9C94", icon: MessagesSquare },
  crosscultural: { hue: "#3DDC9F", icon: Globe2 },
  eq: { hue: "#FFD02E", icon: HeartHandshake },
};

export const roomLook = (id?: string) => ROOMS[id ?? ""] ?? { hue: "#FF4D2E", icon: Swords };

/** 80 and up is strong, 60 and up is fair. */
export const scoreColor = (score: number) => (score >= 80 ? "#22C55E" : score >= 60 ? "#FFC72C" : "#FF4D2E");

const LEVELS: Difficulty[] = ["beginner", "intermediate", "advanced", "expert"];
const LEVEL_COLORS = ["#5AA2FF", "#4ADE80", "#FF8A3D", "#FF4D2E"];

export function DifficultyMeter({ level, className }: { level: Difficulty; className?: string }) {
  const at = LEVELS.indexOf(level);
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2 text-sm font-semibold", className)}>
      <span className="flex items-end gap-[3px]" aria-hidden="true">
        {LEVELS.map((l, i) => (
          <span key={l} className="w-1 rounded-full" style={{ height: 6 + i * 3, background: i <= at ? LEVEL_COLORS[at] : "#3a3a3a" }} />
        ))}
      </span>
      {DIFFICULTY_CONFIG[level]?.label}
    </span>
  );
}

export function BackButton({ onClick, children, className }: { onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("ar-back group inline-flex min-h-11 items-center gap-2 rounded-full pr-4 text-[15px] font-semibold", className)}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 12H4M10 6l-6 6 6 6" />
      </svg>
      {children}
    </button>
  );
}
