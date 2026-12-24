import { useRef, type CSSProperties } from "react";
import { Person } from "@/components/practice/person";
import { useWatchPointer } from "@/components/practice/ui";
import { faceOf, type Skill, type SkillKey } from "./look";

/** Your skills, standing in a row. Each one's shoulders reach its score. Press one and it tells you where that came from. */
export function Lineup({ skills, value, onChange }: { skills: Skill[]; value: SkillKey | null; onChange: (key: SkillKey | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useWatchPointer(ref);
  return (
    <div ref={ref} className="in-lineup" role="group" aria-label="Your scores">
      <div className="in-floor" style={{ "--top": Math.max(...skills.map((s) => s.score)) } as CSSProperties}>
        {[50, 100].map((mark) => <span key={mark} className="in-mark" style={{ "--at": mark } as CSSProperties} aria-hidden="true">{mark}</span>)}
        {skills.map((skill, i) => (
          <button
            key={skill.key}
            type="button"
            className="in-person"
            style={{ "--score": skill.score, "--color": skill.color, "--i": i } as CSSProperties}
            aria-pressed={value === skill.key}
            aria-label={`${skill.name}: ${skill.score || "no score yet"}`}
            onClick={() => onChange(value === skill.key ? null : skill.key)}
          >
            <span className="in-figure">
              <Person bust color={skill.color} index={i} emotion={faceOf(skill.score)} speaking={value === skill.key} className="in-bust" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="in-body" aria-hidden="true"><rect x="4" width="92" height="100" /></svg>
              {skill.score > 0 && <span className="in-score">{skill.score}</span>}
            </span>
          </button>
        ))}
      </div>
      <div className="in-names" aria-hidden="true">
        {skills.map((s) => <span key={s.key} data-on={value === s.key || undefined}>{s.name}</span>)}
      </div>
    </div>
  );
}
