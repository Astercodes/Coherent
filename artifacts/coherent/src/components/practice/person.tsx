import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import "./practice.css";

export type EmotionState = "neutral" | "engaged" | "skeptical" | "confused" | "impressed" | "bored" | "hostile" | "nodding";
/** Everything a face can do. The last two are for people being themselves, not reacting to you. */
export type Expression = EmotionState | "resolute" | "laughing";

const INK = "#0D0D0D";

type Face = {
  /** Eye height. */
  eye: number;
  /** Height and tilt of the left and right brow. */
  brows: [number, number, number, number];
  /** Left corner, right corner, and the upper and lower lip. */
  mouth: [number, number, number, number];
};

const FACES: Record<Expression, Face> = {
  neutral: { eye: 4.6, brows: [33, 0, 33, 0], mouth: [59, 59, 59, 59] },
  engaged: { eye: 6, brows: [28, -4, 28, 4], mouth: [57, 57, 63, 63] },
  nodding: { eye: 4.4, brows: [31, -6, 31, 6], mouth: [56, 56, 66, 66] },
  skeptical: { eye: 3.6, brows: [35, 10, 26, 10], mouth: [61, 57, 58, 58] },
  confused: { eye: 5.4, brows: [30, -16, 30, 16], mouth: [60, 60, 54, 64] },
  impressed: { eye: 6.6, brows: [26, -8, 26, 8], mouth: [55, 55, 56, 74] },
  bored: { eye: 1.6, brows: [35, 0, 35, 0], mouth: [61, 61, 60, 60] },
  hostile: { eye: 4, brows: [35, 20, 35, -20], mouth: [63, 63, 54, 54] },
  resolute: { eye: 5, brows: [33, 11, 33, -11], mouth: [58, 58, 60, 60] },
  laughing: { eye: 1.8, brows: [29, -8, 29, 8], mouth: [54, 54, 57, 78] },
};

/** The face someone walks in with, read from how the scene describes them. */
export function restingFace(personality: string): EmotionState {
  const p = personality.toLowerCase();
  if (/aggressive|hostile|angry|furious|combative|blunt|intimidat|frustrat|attack|defensive/.test(p)) return "hostile";
  if (/skeptic|sceptic|probing|probe|tactical|resist|protective|firm|sharp|doubt|critical|red flags|guarded|distrust/.test(p)) return "skeptical";
  if (/distract|bored|impatient|quiet|tired|disengaged/.test(p)) return "bored";
  if (/overwhelm|panick|confus|anxious|nervous|upset|hurt|struggl|emotional|dismissed/.test(p)) return "confused";
  if (/warm|friendly|support|encourag|charm|empath|curious|enthusias|kind|open/.test(p)) return "engaged";
  return "neutral";
}

/** Head outlines, so people differ by more than colour. */
const HEADS = [
  <circle cx="50" cy="46" r="32" />,
  <rect x="19" y="15" width="62" height="62" rx="20" />,
  <rect x="22" y="10" width="56" height="70" rx="28" />,
  <path d="M18 46a32 32 0 0 1 64 0v14a18 18 0 0 1-18 18H36a18 18 0 0 1-18-18z" />,
  <path d="M50 12c9 0 13 5 20 9s13 9 13 25-6 21-13 25-11 9-20 9-13-5-20-9-13-9-13-25 6-21 13-25 11-9 20-9z" />,
];

/**
 * One of the people in the room. Their face shows the emotion, and `--gx` / `--gy` (-1 to 1)
 * on any parent turn it. `bust` adds shoulders.
 */
export function Person({ color, index = 0, emotion = "neutral", bust = false, speaking = false, className, style }: {
  color: string; index?: number; emotion?: Expression; bust?: boolean; speaking?: boolean; className?: string; style?: CSSProperties;
}) {
  const face = FACES[emotion] ?? FACES.neutral;
  const [ly, lr, ry, rr] = face.brows;
  const [left, right, upper, lower] = face.mouth;
  return (
    <svg
      viewBox={bust ? "0 0 100 128" : "12 8 76 76"}
      aria-hidden="true"
      className={cn("ar-person shrink-0 overflow-visible", className)}
      data-emotion={emotion}
      data-speaking={speaking || undefined}
      style={{ "--blink": `${(index * 1.37) % 4.6}s`, ...style } as CSSProperties}
    >
      {bust && (
        <g>
          <path d="M4 140v-22c0-22 18-36 46-36s46 14 46 36v22z" fill={`color-mix(in srgb, ${color} 58%, ${INK})`} />
          <path d="M34 84l16 20 16-20z" fill={`color-mix(in srgb, ${color} 30%, white)`} />
        </g>
      )}
      <g className="ar-head">
        <g fill={color}>{HEADS[index % HEADS.length]}</g>
        <g className="ar-face">
          <g className="ar-eyes" fill={INK}>
            <ellipse cx="38" cy="44" rx="4.2" ry={face.eye} />
            <ellipse cx="62" cy="44" rx="4.2" ry={face.eye} />
          </g>
          <g stroke={INK} strokeWidth="3.4" strokeLinecap="round">
            <path className="ar-brow" d="M-6 0H6" style={{ transform: `translate(38px, ${ly}px) rotate(${lr}deg)` }} />
            <path className="ar-brow" d="M-6 0H6" style={{ transform: `translate(62px, ${ry}px) rotate(${rr}deg)` }} />
          </g>
          <g className="ar-mouth">
            <path
              d={`M40 ${left}Q50 ${upper} 60 ${right}Q50 ${lower} 40 ${left}Z`}
              fill={INK} stroke={INK} strokeWidth="3.4" strokeLinejoin="round"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
