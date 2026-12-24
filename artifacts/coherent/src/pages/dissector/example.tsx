import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { KINDS, type Kind } from "@/components/practice/kinds";

/** One message, reading top to bottom, cut into the six kinds of thing the Dissector looks for. */
const PARTS: { kind: Kind; text: string; what: string }[] = [
  { kind: "pattern", text: "I can see how hard you've worked", what: "10 named techniques" },
  { kind: "connector", text: "and that is exactly why", what: "How ideas are joined" },
  { kind: "tone_shift", text: "I want to be direct.", what: "Where the mood changes" },
  { kind: "vocabulary", text: "This pace is unsustainable.", what: "Words that carry weight" },
  { kind: "structure", text: "If we move the date,", what: "Sentences to refill" },
  { kind: "phrase", text: "we all do better work.", what: "Lines worth reusing" },
];

export function Example({ working }: { working: boolean }) {
  return (
    <ul
      className={cn("ds-parts flex h-full flex-col overflow-hidden rounded-[2rem]", working && "ds-working")}
      aria-label="An example message, taken apart"
    >
      {PARTS.map(({ kind, text, what }, i) => (
        <li key={kind} className="ds-part" style={{ "--hue": KINDS[kind].hue, "--i": i } as CSSProperties}>
          <span className="text-[1.375rem] font-bold leading-tight tracking-tight md:text-[1.625rem]">{text}</span>
          <span className="mt-1 text-[15px] font-semibold leading-tight"><b className="font-extrabold">{KINDS[kind].one}</b><span className="ml-2.5">{what}</span></span>
        </li>
      ))}
    </ul>
  );
}
