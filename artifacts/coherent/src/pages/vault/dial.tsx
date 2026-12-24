import { useRef, useState, type CSSProperties } from "react";
import { Asterisk } from "lucide-react";
import type { Kind } from "@/components/practice/kinds";
import { KIND_LIST, itemLook } from "./look";

export type Turn = Kind | "all";
const STOPS: Turn[] = ["all", ...KIND_LIST];
const look = (stop: Turn) => (stop === "all" ? { many: "Everything", hue: "#FFFFFF", icon: Asterisk } : itemLook(stop));

/** The combination dial on the safe. Each stop is a kind of item, and the knob spins round to the one you choose. */
export function Dial({ value, onChange, count }: { value: Turn; onChange: (stop: Turn) => void; count: (stop: Turn) => number }) {
  const [hinted, setHinted] = useState<Turn | null>(null);
  const angle = useRef(0);
  // The short way round, carried on from wherever the knob already is.
  const step = (((STOPS.indexOf(value) * 45 - angle.current) % 360) + 540) % 360 - 180;
  angle.current += step;
  const shown = hinted ?? value;
  const { many, hue } = look(shown);
  return (
    <div className="vt-door">
      <i className="vt-hinge" /><i className="vt-hinge" />
      <fieldset className="vt-dial" style={{ "--turn": `${angle.current}deg`, "--hue": look(value).hue } as CSSProperties}>
        <legend className="sr-only">What to show</legend>
        <svg viewBox="0 0 400 400" className="vt-ticks" aria-hidden="true"><circle cx="200" cy="200" r="191" pathLength="80" /></svg>
        <span className="vt-knob" aria-hidden="true" />
        <span className="vt-read" aria-live="polite" key={shown} style={{ color: hinted && hinted !== value ? hue : undefined }}>
          <b>{count(shown)}</b>
          <span>{many}</span>
        </span>
        {STOPS.map((stop, i) => {
          const { many: label, hue: color, icon: Icon } = look(stop);
          return (
            <label key={stop} className="vt-stop" title={label} style={{ "--a": `${i * 45}deg`, "--hue": color, "--i": i } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === "mouse") setHinted(stop); }} onPointerLeave={() => setHinted(null)}>
              <input type="radio" name="vault-dial" className="sr-only" checked={value === stop} onChange={() => onChange(stop)} />
              <span className="sr-only">{label}</span>
              <Icon className="h-[46%] w-[46%]" strokeWidth={2.5} aria-hidden="true" />
            </label>
          );
        })}
      </fieldset>
    </div>
  );
}
