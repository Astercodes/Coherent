import {
  AlertTriangle, BarChart3, Briefcase, Building2, ClipboardList, Coffee, Compass, Flame, Globe2, GraduationCap,
  Handshake, Headphones, HeartHandshake, Lightbulb, Megaphone, MessagesSquare, Mic, Network, Presentation,
  Puzzle, Siren, Sparkles, Star, Swords, Users, type LucideIcon,
} from "lucide-react";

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
