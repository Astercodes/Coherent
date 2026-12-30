import {
  Baby, BarChart3, Briefcase, Bug, Clapperboard, Compass, Drama, Feather, FileText, FlaskConical, GlassWater, GraduationCap, HandCoins, Handshake,
  Headphones, HeartCrack, Landmark, Laugh, ListChecks, ListTree, Mail, MailOpen, Megaphone, MessageCircle, MessagesSquare, MicVocal, Mountain, Newspaper, NotebookPen,
  PenLine, Quote, Rss, Scale, Scroll, ShieldAlert, Star, Tag, Timer, UserRound, WholeWord, Wrench, type LucideIcon,
} from "lucide-react";
import type { Expression } from "@/components/practice/person";
import { KINDS as VAULT_KINDS } from "@/components/practice/kinds";
import type { Kind } from "./types";

/** The colour of the Writers' Room itself: ink. */
export const INK_BLUE = "#4453F4";

const DESKS: Record<string, { hue: string; icon: LucideIcon }> = {
  emails: { hue: "#5AA2FF", icon: Mail }, reports: { hue: "#D5DCE6", icon: BarChart3 }, proposals: { hue: "#FFC72C", icon: Handshake },
  jobs: { hue: "#B98CFF", icon: Briefcase }, feedback: { hue: "#FF7D92", icon: MessageCircle }, projects: { hue: "#2DD4BF", icon: ListChecks },
  customers: { hue: "#6EE7B7", icon: Headphones },
  sales: { hue: "#4ADE80", icon: Tag }, marketing: { hue: "#FF7AB8", icon: Megaphone }, fundraising: { hue: "#FF8A3D", icon: HandCoins },
  newsletters: { hue: "#FFD35C", icon: Rss }, press: { hue: "#FF6B62", icon: ShieldAlert }, social: { hue: "#35D4EE", icon: MessagesSquare },
  essays: { hue: "#9FA8FF", icon: PenLine }, research: { hue: "#4FE0C0", icon: FileText }, admissions: { hue: "#FFB37A", icon: GraduationCap },
  exams: { hue: "#FF9C94", icon: Timer }, science: { hue: "#7FE3A1", icon: FlaskConical }, technical: { hue: "#58C7FF", icon: Bug },
  summaries: { hue: "#F2F0E6", icon: NotebookPen },
  opinion: { hue: "#FF6F4E", icon: Quote }, journalism: { hue: "#B8C4D9", icon: Newspaper }, speeches: { hue: "#FFB020", icon: MicVocal },
  reviews: { hue: "#FFE04A", icon: Star }, guides: { hue: "#A3E635", icon: Compass }, complaints: { hue: "#FF5F6D", icon: Scale }, policy: { hue: "#6CD4FF", icon: Landmark },
  stories: { hue: "#C39BFF", icon: Feather }, dialogue: { hue: "#FF8468", icon: MessagesSquare }, description: { hue: "#7BD88F", icon: Mountain },
  characters: { hue: "#FFA552", icon: UserRound }, poetry: { hue: "#F4A3FF", icon: Scroll }, screen: { hue: "#8B95FF", icon: Clapperboard },
  children: { hue: "#FFD08A", icon: Baby }, humour: { hue: "#FFDE3D", icon: Laugh },
  memoir: { hue: "#E3B778", icon: Drama }, travel: { hue: "#4DC9B0", icon: Compass }, letters: { hue: "#FFC1E3", icon: MailOpen },
  hardwords: { hue: "#8FD0FF", icon: HeartCrack }, tributes: { hue: "#EBD9A0", icon: GlassWater },
};

export const deskLook = (id?: string) => DESKS[id ?? ""] ?? { hue: "#FFC72C", icon: PenLine };

/** What you can take from a piece. The colours are the Vault's. */
export const KIND_LOOK: Record<Kind, { one: string; many: string; hue: string; icon: LucideIcon }> = {
  word: { one: "Word", many: "Words", hue: VAULT_KINDS.vocabulary.hue, icon: WholeWord },
  phrase: { one: "Phrase", many: "Phrases", hue: VAULT_KINDS.phrase.hue, icon: Quote },
  pattern: { one: "Pattern", many: "Patterns", hue: VAULT_KINDS.pattern.hue, icon: Wrench },
  structure: { one: "Structure", many: "Structures", hue: VAULT_KINDS.structure.hue, icon: ListTree },
};

export const WRITER_COLORS = ["#FFC72C", "#FF7AB8", "#3DDC9F"];
const FACES: Expression[] = ["neutral", "engaged", "skeptical", "impressed", "resolute", "laughing"];
export const faceFor = (face: string): Expression => FACES.find((f) => f === face) ?? "engaged";
