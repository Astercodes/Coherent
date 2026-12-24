import type { Expression } from "@/components/practice/person";
import type { Model } from "./data";

export type Room = { key: string; label: string; isUser?: boolean };

/** The gallery's rooms. "custom" isn't here: your own models hang in the room they belong to. */
export const ROOMS: Room[] = [
  { key: "politics", label: "Politics" },
  { key: "business", label: "Business" },
  { key: "activism", label: "Activism" },
  { key: "media", label: "Media" },
  { key: "thought_leader", label: "Thought Leaders" },
  { key: "faith", label: "Faith & Spirituality" },
  { key: "parenting", label: "Parenting & Motherhood" },
  { key: "sports", label: "Sports & Athletics" },
  { key: "entertainment", label: "Entertainment & Arts" },
  { key: "health", label: "Health & Wellness" },
  { key: "education", label: "Education" },
  { key: "community", label: "Community & Service" },
];

const HUES: Record<string, string> = {
  politics: "#5AA2FF", business: "#FF8A3D", activism: "#FF6A4A", media: "#B98CFF", thought_leader: "#FFC72C", faith: "#93A5FF",
  parenting: "#FF7AB8", sports: "#4ADE80", entertainment: "#FF8FD0", health: "#2DD4BF", education: "#35D4EE", community: "#B6E34A",
};
export const roomHue = (key: string) => HUES[key] ?? "#D5DCE6";

const CAST: Record<string, string[]> = {
  politics: ["#FFC72C", "#FFFFFF", "#FF8A3D"],
  business: ["#FFFFFF", "#5AA2FF", "#FFC72C"],
  activism: ["#FFC72C", "#FFFFFF", "#7DB6FF"],
  media: ["#FFC72C", "#FFFFFF", "#FF8A3D"],
  thought_leader: ["#FF6A4A", "#5AA2FF", "#FFFFFF", "#FF7AB8"],
};

/** The same person on every screen. They are colours and shapes, not likenesses. */
export function portrait(model: Pick<Model, "id" | "category">) {
  const cast = CAST[model.category] ?? ["#FFFFFF", "#FF6A4A", "#FFC72C"];
  return { color: cast[model.id % cast.length], index: model.id };
}

const MOODS: [RegExp, Expression][] = [
  [/humou?r|laugh|joy|funny|absurd|play|comic/, "laughing"],
  [/defian|resol|declar|demand|assert|blunt|urgent|courag|decision|decide|finality|defend|non-negotiable|destroy|action|commit|intense|determin|prophetic|position|moral|must|stake/, "resolute"],
  [/wonder|surpris|reveal|theatric|vision|dream|possible|insight|discover|extraordinary|aha|counterintuitive|future|next/, "impressed"],
  [/problem|darkness|injustice|suffer|question|analy|curious|skeptic|gap|examin|measured|precise|facts|research|logic|reality|levers/, "skeptical"],
  [/warm|human|personal|story|hope|common|shared|empath|love|open|invite|relat|friend|together|universal|inspir|optimis|lift|purpose|folksy|connect|call to/, "engaged"],
];

/** The face that goes with a word or a step, such as "Defiant" or "Call to action now". */
export function toneFace(words: string | undefined, fallback: Expression = "neutral"): Expression {
  const text = (words ?? "").toLowerCase();
  return MOODS.find(([pattern]) => pattern.test(text))?.[1] ?? fallback;
}

export const patterns = (n: number) => `${n} ${n === 1 ? "pattern" : "patterns"}`;
