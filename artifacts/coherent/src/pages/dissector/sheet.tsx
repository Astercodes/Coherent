import { useMemo, useState, type CSSProperties } from "react";
import { cutText } from "./cut";
import { KINDS, type Kind } from "@/components/practice/kinds";
import type { Analysis, Detail } from "./look";

/** The original words, with everything that was found coloured in where it was found. */
export function TextSheet({ result, onOpen }: { result: Analysis; onOpen: (detail: Detail) => void }) {
  const [only, setOnly] = useState<Kind | null>(null);
  const { pieces, found } = useMemo(() => cutText(result.inputText, result, only), [result, only]);
  let mark = 0;

  return (
    <section className="rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">The text, taken apart</h2>
        {found.size > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show one kind">
            {(Object.keys(KINDS) as Kind[]).filter((k) => found.has(k)).map((k) => (
              <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(only === k ? null : k)} className="ds-key" style={{ "--hue": KINDS[k].hue } as CSSProperties} data-off={(only && only !== k) || undefined}>
                {KINDS[k].many}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-6 max-h-[38rem] overflow-y-auto rounded-lg" tabIndex={0} role="region" aria-label="The original text">
        {/* The same finds are listed as buttons below, so clicking the text is a shortcut. */}
        <p key={only ?? "all"} className="max-w-[62ch] whitespace-pre-wrap break-words text-xl font-medium leading-[1.75] md:text-2xl md:leading-[1.75]">
          {pieces.map(({ text, detail }, i) => detail
            ? <mark key={i} className="ds-mark" title={KINDS[detail.kind].one} onClick={() => onOpen(detail)} style={{ "--hue": KINDS[detail.kind].hue, "--i": Math.min(mark++, 24) } as CSSProperties}>{text}</mark>
            : text)}
        </p>
      </div>
    </section>
  );
}
