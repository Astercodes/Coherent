import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ScenarioSearchResult } from "@workspace/api-client-react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Chain, chainLinks } from "@/components/practice/chain";
import type { EmotionState } from "@/components/practice/person";
import { BackButton, DifficultyMeter } from "@/components/practice/ui";
import { Bridge, STONES, stoneColor } from "./bridge";

/** They come round as you cross. */
const WARMING: EmotionState[] = ["skeptical", "skeptical", "neutral", "engaged", "nodding", "impressed"];

export function Plan({ result, onBack }: { result: ScenarioSearchResult; onBack: () => void }) {
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.closest("main")?.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
    // Once the last stone has landed, set off.
    const t = setTimeout(() => setStep((s) => s || 1), 1300);
    return () => clearTimeout(t);
  }, []);

  const steps = result.stepByStepGuide.map((s) => s.replace(/^step\s*\d+\s*[:.–-]\s*/i, ""));
  const order = chainLinks(result.strategySequence);
  const place = (name: string) => { const i = order.indexOf(name); return i < 0 ? order.length : i; };
  const patterns = [...result.recommendedPatterns].sort((a, b) => place(a.name) - place(b.name));

  return (
    <div ref={ref} tabIndex={-1} className="space-y-4 pb-12 outline-none">
      <div className="grid gap-4 lg:grid-cols-[6fr_5fr]">
        <header className="ar-flood flex flex-col overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#5AA2FF]">
          <div className="p-6 pb-2 md:p-8 md:pb-4">
            <BackButton onClick={onBack} className="-mt-2">Change the situation</BackButton>
            <h1 className="mt-5 text-5xl font-bold leading-[0.9] tracking-[-0.045em] md:text-7xl">Your plan</h1>
            <p className="mt-4 line-clamp-4 break-words text-lg font-semibold leading-snug" title={result.situation}>{result.situation}</p>
            {result.strategySequence && <Chain sequence={result.strategySequence} className="mt-6" />}
          </div>
          <Bridge numbered laid={Math.min(STONES, steps.length)} step={step} theirs={WARMING[Math.min(step, 5)]} yours="engaged" onPick={(s) => { if (s <= steps.length) setStep(s); }} className="mt-auto h-40 md:h-[19rem]" />
        </header>

        <section className="flex flex-col rounded-[2rem] bg-card p-3 md:p-4">
          <h2 className="px-4 pb-2 pt-4 text-2xl font-bold tracking-tight">Step by step</h2>
          <ol className="flex flex-1 flex-col">
            {steps.map((text, i) => (
              <li
                key={i}
                className="sc-step ar-rise"
                data-on={step === i + 1 || undefined}
                style={{ "--hue": stoneColor(i), "--i": i + 3 } as CSSProperties}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setStep(i + 1); }}
                onClick={() => setStep(i + 1)}
              >
                <span className="sc-number" aria-hidden="true">{i + 1}</span>
                <span className="min-w-0 text-pretty">{text}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[5fr_6fr]">
        {result.toneSuggestion && (
          <section className="rounded-[2rem] bg-secondary p-6 text-[#0D0D0D] md:p-8">
            <h2 className="text-lg font-bold">Tone</h2>
            <p className="mt-3 text-3xl font-bold leading-[1.02] tracking-tight text-balance first-letter:uppercase md:text-4xl">{result.toneSuggestion}</p>
          </section>
        )}
        {result.vocabularySuggestions.length > 0 && (
          <section className="rounded-[2rem] bg-primary p-6 text-[#0D0D0D] md:p-8">
            <h2 className="text-lg font-bold">Words to use</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {result.vocabularySuggestions.map((word) => <li key={word} className="rounded-3xl rounded-bl-md bg-white px-5 py-2.5 text-lg font-bold leading-snug">{word}</li>)}
            </ul>
          </section>
        )}
      </div>

      {patterns.length > 0 && (
        <section className="rounded-[2rem] bg-card p-6 md:p-10">
          <h2 className="text-3xl font-bold tracking-tight">Patterns to use</h2>
          <ul className="mt-6 grid gap-8 md:grid-cols-3">
            {patterns.map((pattern) => (
              <li key={pattern.id} className="flex flex-col">
                <h3 className="text-2xl font-bold leading-tight tracking-tight">{pattern.name}</h3>
                <DifficultyMeter level={pattern.difficulty} steps={3} className="mt-2" />
                <p className="mb-5 mt-3 leading-snug text-pretty">{pattern.description}</p>
                <p className="mt-auto rounded-2xl bg-muted px-4 py-3 font-semibold leading-snug text-secondary">{pattern.formula}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/simulations" className="ar-enter group px-6 text-lg! sm:w-fit! sm:px-8 sm:text-xl!">
        Rehearse a similar conversation <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
