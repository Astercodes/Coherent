import type { CSSProperties } from "react";
import type { HeatmapEntry } from "@workspace/api-client-react";
import { LEVELS, type Skill, type SkillKey } from "./look";

const point = (i: number, value: number) => {
  const a = ((i * 72 - 90) * Math.PI) / 180;
  return { x: Math.cos(a) * value, y: Math.sin(a) * value };
};
const shape = (values: number[]) => values.map((v, i) => { const p = point(i, v); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");

/** The five skills pulled into one shape. An even one means an even balance. */
export function Balance({ skills, ranked, value, onChange }: {
  skills: Skill[]; ranked: HeatmapEntry[]; value: SkillKey | null; onChange: (key: SkillKey) => void;
}) {
  return (
    <section className="grid gap-8 rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10 lg:grid-cols-[5fr_6fr] lg:gap-12">
      <div>
        <h2 className="text-3xl font-bold leading-none tracking-[-0.03em] md:text-4xl">Your balance of skills</h2>
        <svg viewBox="-180 -128 360 226" className="in-radar" role="img" aria-label={skills.map((s) => `${s.name} ${s.score || "no score yet"}`).join(", ")}>
          {[100, 75, 50, 25].map((r) => <polygon key={r} points={shape([r, r, r, r, r])} className="in-ring" />)}
          {skills.map((s, i) => { const p = point(i, 100); return <line key={s.key} x2={p.x} y2={p.y} className="in-spoke" />; })}
          <polygon points={shape(skills.map((s) => s.score))} className="in-shape" />
          {skills.map((s, i) => {
            const dot = point(i, s.score);
            const name = point(i, i === 1 || i === 4 ? 106 : 114);
            const on = value === s.key;
            return (
              <g key={s.key} className="in-vertex" data-on={on || undefined} onClick={() => onChange(s.key)}>
                <circle cx={dot.x} cy={dot.y} r="14" fill="transparent" />
                <circle cx={dot.x} cy={dot.y} r={on ? 8 : 5} className="in-dot" />
                <text x={name.x} y={name.y + 4} textAnchor={i === 1 ? "start" : i === 4 ? "end" : "middle"}>{s.name}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <ol className="self-center">
        {ranked.map((skill, i) => {
          const level = LEVELS[skill.category];
          return (
            <li key={skill.skill} className="py-3.5" style={{ "--i": i } as CSSProperties}>
              <div className="flex items-baseline gap-3">
                <span className="text-lg font-bold">{skill.skill}</span>
                <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold"><i className="h-2.5 w-2.5 rounded-full" style={{ background: level.hue }} />{level.label}</span>
                <span className="w-9 text-right text-xl font-bold tabular-nums">{skill.score}</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#0D0D0D]/10"><div className="ar-fill h-full rounded-full" style={{ width: `${skill.score}%`, background: level.hue }} /></div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
