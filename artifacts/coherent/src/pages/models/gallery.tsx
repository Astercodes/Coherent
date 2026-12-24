import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Person, type Expression } from "@/components/practice/person";
import { cn } from "@/lib/utils";

/** The nail and the wire a frame hangs from. */
export function Wire() {
  return <svg viewBox="0 0 100 26" className="md-wire" aria-hidden="true"><path d="M2 26 50 4l48 22" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="50" cy="4" r="4" fill="currentColor" /></svg>;
}

export function Canvas({ hue, className, children }: { hue: string; className?: string; children: ReactNode }) {
  return <span className={cn("md-canvas block", className)} style={{ "--hue": hue } as CSSProperties}>{children}</span>;
}

const FACES: Expression[] = ["engaged", "impressed", "resolute", "laughing", "skeptical", "nodding"];

/** A visitor in front of a portrait. Whatever the portrait does, the visitor does a moment later. */
export function Copying({ className }: { className?: string }) {
  const [shown, setShown] = useState(0);
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setShown((n) => n + 1), 2600);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setCopied(shown), 750);
    return () => clearTimeout(t);
  }, [shown]);
  const hung = (i: number, style: CSSProperties) => ({ "--i": i, ...style }) as CSSProperties;
  return (
    <div className={cn("md-gallery", className)} aria-hidden="true">
      <div className="md-hung" style={hung(1, { left: "0%", top: "0%", width: "25%" })}><Wire /><Canvas hue="#5AA2FF" className="aspect-[4/5]"><Person bust color="#FFC72C" index={1} emotion="resolute" /></Canvas></div>
      <div className="md-hung" style={hung(0, { left: "29%", top: "0%", width: "45%" })}>
        <Wire />
        <Canvas hue="#FFC72C" className="aspect-[5/6]"><Person bust color="#FF6A4A" index={3} emotion={FACES[shown % FACES.length]} /></Canvas>
      </div>
      <div className="md-hung" style={hung(2, { left: "78%", top: "0%", width: "21%" })}><Wire /><Canvas hue="#2DD4BF" className="aspect-square"><Person bust color="#FFFFFF" index={4} emotion="engaged" /></Canvas></div>
      <div className="md-visitor" style={{ "--gx": -0.7, "--gy": -0.5 } as CSSProperties}><Person bust color="#5AA2FF" index={2} emotion={FACES[copied % FACES.length]} /></div>
    </div>
  );
}
