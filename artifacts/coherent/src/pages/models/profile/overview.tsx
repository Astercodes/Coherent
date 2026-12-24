import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { Person } from "@/components/practice/person";
import { cn } from "@/lib/utils";
import type { FullModel } from "../data";
import { portrait, roomHue, toneFace } from "../look";

/** Where someone sits between two ends, as one lit step out of three. */
function Scale({ label, steps, value }: { label: string; steps: string[]; value?: string }) {
  return (
    <div>
      <h3 className="font-bold">{label}</h3>
      <ol className="mt-2 grid grid-cols-3 gap-1">
        {steps.map((step) => (
          <li key={step} aria-current={step === value || undefined} className={cn("flex min-h-12 items-center justify-center rounded-xl text-center text-[15px] font-bold capitalize leading-tight", step === value ? "bg-[#0D0D0D] text-white" : "bg-[#0D0D0D]/10")}>{step}</li>
        ))}
      </ol>
    </div>
  );
}

export function Overview({ model, onAssets }: { model: FullModel; onAssets: () => void }) {
  const tone = model.toneProfile;
  const top = model.patterns[0];
  const who = portrait(model);
  return (
    <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
      <section className="ar-rise rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10 lg:col-span-7">
        <h2 className="text-lg font-bold">How they do it</h2>
        <p className="mt-4 text-2xl font-semibold leading-[1.32] tracking-tight text-pretty md:text-[1.75rem]">{model.overviewText || model.styleSummary}</p>
      </section>

      <section className="ar-rise rounded-[2rem] p-6 text-[#0D0D0D] md:p-8 lg:col-span-5" style={{ "--i": 1, background: roomHue(model.category) } as CSSProperties}>
        <h2 className="sr-only">Tone</h2>
        {(tone?.primary || tone?.secondary) && (
          <ul className="mb-7 grid grid-cols-2 gap-3">
            {[tone.primary, tone.secondary].filter(Boolean).map((word, i) => (
              <li key={word}><Person {...who} emotion={toneFace(word, "engaged")} className="h-20 w-20" /><p className="mt-3 text-2xl font-bold leading-tight tracking-tight">{word}</p><p className="font-semibold">{i ? "underneath" : "first of all"}</p></li>
            ))}
          </ul>
        )}
        <div className="space-y-5">
          <Scale label="Energy" steps={["low", "medium", "high"]} value={tone?.energy} />
          <Scale label="Formality" steps={["informal", "semi-formal", "formal"]} value={tone?.formality} />
        </div>
      </section>

      <section className="ar-rise rounded-[2rem] bg-card p-6 md:p-10 lg:col-span-7" style={{ "--i": 2 } as CSSProperties}>
        <h2 className="text-lg font-bold">Strengths</h2>
        {model.strengths.length ? <ul className="mt-4 space-y-2">{model.strengths.map((s) => <li key={s} className="text-3xl font-bold leading-tight tracking-tight md:text-4xl">{s}</li>)}</ul> : <p className="mt-3 text-white/80">None listed yet.</p>}
      </section>

      <div className="grid content-start gap-3 lg:col-span-5 lg:gap-4">
        <section className="ar-rise rounded-[2rem] bg-card p-6 md:p-8" style={{ "--i": 3 } as CSSProperties}>
          <h2 className="text-lg font-bold">You'd know them by</h2>
          {model.signatureTraits.length ? <ul className="mt-4 flex flex-wrap gap-1.5">{model.signatureTraits.map((t) => <li key={t} className="rounded-full bg-muted px-4 py-2 font-semibold">{t}</li>)}</ul> : <p className="mt-3 text-white/80">No traits listed yet.</p>}
        </section>
        {top && (
          <button type="button" onClick={onAssets} className="group ar-rise rounded-[2rem] bg-primary p-6 text-left text-[#0D0D0D] transition-colors hover:bg-secondary md:p-8" style={{ "--i": 4 } as CSSProperties}>
            <span className="flex items-center justify-between text-lg font-bold">Top technique <ArrowRight className="h-6 w-6 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></span>
            <span className="mt-3 block text-3xl font-bold leading-none tracking-tight">{top.name}</span>
            <span className="mt-3 block font-semibold leading-snug">{top.content}</span>
          </button>
        )}
      </div>
    </div>
  );
}
