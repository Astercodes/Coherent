import type { CSSProperties, ReactNode } from "react";
import { Person, type Expression } from "@/components/practice/person";
import { cog } from "@/pages/goals/gears";

export type SceneId = "simulations" | "arena" | "writing" | "missions" | "scenario" | "dissector" | "observatory" | "library" | "models" | "prism" | "vault" | "goals" | "portfolio";

/** Someone in a room. `size` is their width, and `x` and `y` are where their shoulders meet the floor. */
function Someone({ x, y = 120, size, color, index, emotion, talking }: { x: number; y?: number; size: number; color: string; index: number; emotion?: Expression; talking?: boolean }) {
  const height = size * 1.28;
  return (
    <svg x={x - size / 2} y={y - height} width={size} height={height} viewBox="0 0 100 128" overflow="hidden">
      <Person bust color={color} index={index} emotion={emotion} speaking={talking} />
    </svg>
  );
}

const SEATS = [52, 74, 96].flatMap((r, row) =>
  Array.from({ length: 9 + row * 2 }, (_, i) => {
    const a = Math.PI * (1 - (i + 0.5) / (9 + row * 2));
    return { x: 120 + Math.cos(a) * r, y: 118 - Math.sin(a) * r, row, i };
  }));

const BOOKS = [[18, 74], [22, 88], [15, 66], [26, 80], [18, 92], [14, 70], [24, 84]];
const STAR = "M0-9 2.4-2.4 9 0 2.4 2.4 0 9-2.4 2.4-9 0-2.4-2.4Z";
const STARS = [[60, 34], [96, 62], [128, 30], [160, 58], [188, 26]];
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * The picture from each screen, small enough for a window. `--ink`, `--pale` and `--pop` come from the
 * room, so the same drawing works with the light on or off. Parts with a `db-` class move on hover.
 */
export const SCENES: Record<SceneId, (lit: boolean) => ReactNode> = {
  simulations: (lit) => (
    <>
      <Someone x={72} size={82} color="#FFC72C" index={1} emotion={lit ? "engaged" : "bored"} talking={lit} />
      <g className="db-pop">
        <path d="M134 26h70a16 16 0 0 1 16 16v26a16 16 0 0 1-16 16h-54l-20 16 4-19a16 16 0 0 1-16-16V42a16 16 0 0 1 16-16z" fill="var(--pale)" />
        <g fill="var(--ink)">{[0, 1, 2].map((i) => <circle key={i} cx={148 + i * 21} cy="55" r="6" className="db-typing" style={at(i)} />)}</g>
      </g>
    </>
  ),
  arena: (lit) => (
    <>
      {SEATS.map(({ x, y, row, i }) => <circle key={`${row}-${i}`} cx={x} cy={y} r={7.5 + row} fill={(i + row) % 4 === 1 ? "var(--pop)" : (i * 3 + row) % 5 === 0 ? "var(--pale)" : "var(--ink)"} className="db-cheer" style={at(i)} />)}
      <Someone x={120} size={50} color="#FFFFFF" index={2} emotion={lit ? "resolute" : "bored"} />
    </>
  ),
  missions: () => (
    <>
      {[54, 40, 26, 12].map((r, i) => <circle key={r} cx="112" cy="62" r={r} fill={i % 2 ? "var(--pale)" : "var(--ink)"} />)}
      <g className="db-dart"><path d="M114 60 166 26" stroke="var(--pop)" strokeWidth="7" strokeLinecap="round" /><path d="M158 31l8-22 6 13 15 1-21 12z" fill="var(--pop)" /></g>
    </>
  ),
  scenario: (lit) => (
    <>
      <path d="M0 84h62q0 20-14 36H0zM240 84h-62q0 20 14 36h48z" fill="var(--ink)" />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 64 + i * 22.6;
        const rise = [9, 3, 0, 3, 9][i];
        return <rect key={i} x={x} y={74 + rise} width="20.5" height="20" rx="4" fill={i % 2 ? "var(--pop)" : "var(--pale)"} className="db-stone" style={at(i)} />;
      })}
      <g className="db-cross"><Someone x={32} y={85} size={46} color="#FF4D2E" index={1} emotion={lit ? "engaged" : "bored"} /></g>
      <Someone x={208} y={85} size={46} color="#FFC72C" index={3} emotion={lit ? "neutral" : "bored"} />
    </>
  ),
  dissector: () => (
    <>
      {[[34, 24, 60], [100, 24, 40], [146, 24, 62], [34, 48, 44], [84, 48, 70], [34, 72, 84], [160, 48, 48], [124, 72, 50], [34, 96, 58]].map(([x, y, w], i) => {
        const fill = ({ 1: "#FF6A4A", 4: "#5AA2FF", 7: "#FFC72C" } as Record<number, string>)[i];
        return <rect key={i} x={x} y={y} width={w} height="14" rx="4" fill={fill ?? "var(--ink)"} opacity={fill ? 1 : 0.24} className={fill && "db-cut"} style={at(i)} />;
      })}
      <g transform="translate(176 92)" stroke="var(--ink)" fill="none" strokeWidth="7" strokeLinecap="round">
        <g className="db-blade"><path d="M-6-3-44-20" /><circle cx="8" cy="5" r="11" /></g>
        <g className="db-blade-2"><path d="M-6 3-44 12" /><circle cx="10" cy="-19" r="11" /></g>
      </g>
    </>
  ),
  observatory: () => (
    <>
      <circle cx="124" cy="62" r="96" fill="var(--ink)" />
      <path d={`M${STARS.map((s) => s.join(" ")).join("L")}`} fill="none" stroke="var(--pale)" strokeWidth="2.5" strokeOpacity="0.55" pathLength="1" className="db-draw" />
      {STARS.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path d={STAR} fill={["#5AA2FF", "#FFC72C", "#FF7AB8", "#4ADE80", "#FF8A3D"][i]} className="db-star" style={at(i)} /></g>)}
      <g className="db-scope"><path d="M86 112 130 84" stroke="var(--hue)" strokeWidth="20" strokeLinecap="butt" /><path d="M126 88 146 75" stroke="var(--pale)" strokeWidth="28" /></g>
      <path d="M104 104 90 130M106 104l16 26" stroke="var(--pale)" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  library: () => (
    <>
      {BOOKS.map(([w, h], i) => {
        const x = 40 + BOOKS.slice(0, i).reduce((sum, [width]) => sum + width + 3, 0);
        return <g key={i} className="db-book" style={at(i)}><rect x={x} y={108 - h} width={w} height={h} rx="3" fill={["var(--ink)", "#FF6A4A", "var(--pale)", "#FFC72C", "var(--ink)", "#FF7AB8", "#5AA2FF"][i]} /></g>;
      })}
      <rect x="26" y="108" width="188" height="9" rx="4" fill="var(--ink)" />
    </>
  ),
  models: (lit) => (
    <>
      {([[62, "#FFC72C", 4, "resolute"], [122, "#FFFFFF", 0, "engaged"], [182, "#5AA2FF", 3, "laughing"]] as [number, string, number, Expression][]).map(([x, color, index, face], i) => (
        <g key={x} className="db-frame" style={{ ...at(i), transformOrigin: `${x}px 12px` }}>
          <path d={`M${x - 14} 24 ${x} 10l14 14`} fill="none" stroke="var(--ink)" strokeWidth="3" />
          <rect x={x - 26} y="24" width="52" height="80" rx="5" fill="var(--ink)" />
          <rect x={x - 20} y="30" width="40" height="68" rx="2" fill={["#FF6A4A", "#5AA2FF", "#4ADE80"][i]} />
          <Someone x={x} y={98} size={38} color={color} index={index} emotion={lit ? face : "bored"} />
        </g>
      ))}
    </>
  ),
  writing: (lit) => (
    <>
      <path d="M96 14h84v92H96z" fill="var(--ink)" transform="rotate(5 138 60)" />
      <path d="M90 12h84v94H90z" fill="var(--pale)" />
      {[60, 48, 62, 38, 56, 26].map((w, i) => <path key={i} d={`M102 ${28 + i * 12}h${w}`} stroke={i === 1 || i === 4 ? "var(--pop)" : "var(--ink)"} strokeWidth="5" strokeLinecap="round" />)}
      <path d="M158 92 196 40l10 7-38 52-13 6z" fill="var(--ink)" />
      <path d="M0 104h240v16H0z" fill="var(--ink)" />
      <Someone x={46} y={112} size={62} color="#FF7AB8" index={2} emotion={lit ? "engaged" : "bored"} />
    </>
  ),
  prism: (lit) => (
    <>
      <path d="M58 82 114 66" stroke="var(--pale)" strokeWidth="7" strokeLinecap="round" />
      {["#FF5C3D", "#FFC72C", "#5AA2FF", "#FF7AB8", "#B98CFF"].map((hue, i) => <path key={hue} d={`M132 ${58 + i * 5}L250 ${4 + i * 23}V${27 + i * 23}L132 ${63 + i * 5}Z`} fill={hue} className="db-ray" style={at(i)} />)}
      <path d="M126 30 158 100H94Z" fill="var(--ink)" stroke="var(--ink)" strokeWidth="10" strokeLinejoin="round" />
      <Someone x={36} size={56} color="#FFC72C" index={1} emotion={lit ? "impressed" : "bored"} />
    </>
  ),
  vault: () => (
    <>
      <rect x="62" y="6" width="116" height="112" rx="18" fill="var(--ink)" />
      <path d="M56 24h10v22H56zM56 78h10v22H56z" fill="var(--ink)" />
      <circle cx="120" cy="62" r="43" fill="none" stroke="var(--pale)" strokeWidth="6" pathLength="48" strokeDasharray="0.4 1.6" />
      <g className="db-knob"><circle cx="120" cy="62" r="29" fill="var(--hue)" /><path d="M120 62V38" stroke="var(--ink)" strokeWidth="8" strokeLinecap="round" /></g>
    </>
  ),
  goals: () => (
    <>
      <g transform="translate(94 58) scale(.58)"><path d={cog(16)} className="db-gear" fill="var(--ink)" /><circle r="38" fill="var(--pop)" /></g>
      <g transform="translate(169 78) scale(.58)"><g transform="rotate(12)"><path d={cog(10)} className="db-gear-2" fill="var(--ink)" /></g><circle r="20" fill="var(--pale)" /></g>
    </>
  ),
  portfolio: (lit) => (
    <g className="db-pass">
      <path d="M96-10l22 44M144-10l-22 44" stroke="var(--ink)" strokeWidth="8" />
      <rect x="80" y="30" width="80" height="96" rx="12" fill="var(--pale)" />
      <rect x="109" y="35" width="22" height="5" rx="2.5" fill="var(--ink)" />
      <rect x="88" y="46" width="64" height="58" rx="7" fill="var(--pop)" />
      <Someone x={120} y={104} size={44} color="#5AA2FF" index={1} emotion={lit ? "impressed" : "bored"} />
      <rect x="88" y="110" width="38" height="6" rx="3" fill="var(--ink)" />
    </g>
  ),
};
