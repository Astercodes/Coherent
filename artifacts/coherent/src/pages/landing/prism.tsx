import { useState } from "react";
import { Choices, FeatureLink, SectionTitle } from "./ui";

/** One question on its way through three of the hundred models. */
const LENSES = [
  { name: "Inversion", hue: "#5AA2FF", asks: "If you wanted to hate that new job within a year, what would you do?", moved: 64 },
  { name: "Base Rates", hue: "#FFC72C", asks: "Of the people you know who made this move, how many would do it again?", moved: 41 },
  { name: "Regret Minimisation", hue: "#FF8A3D", asks: "At eighty, which would bother you more: that it failed, or that you never tried?", moved: 73 },
];

export function PrismSection() {
  const [active, setActive] = useState(0);
  const lens = LENSES[active];
  return (
    <section id="prism" className="scroll-mt-16 bg-[#4ADE80] px-5 py-20 text-background md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="Good words need good thinking behind them. Bring Prism a question and answer it first. Then mental models such as First Principles, Inversion and Base Rates try to change your mind.">
          Find out if you're right before you say it.
        </SectionTitle>
        <div className="mt-14 grid overflow-hidden rounded-3xl bg-background text-foreground lg:grid-cols-[2fr_3fr]">
          <div className="border-b border-border p-6 md:p-10 lg:border-b-0 lg:border-r">
            <p className="text-muted-foreground">The question</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">Should I leave a safe job for one I'd love?</p>
            <p className="mt-6 text-muted-foreground">Your first answer</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">“Yes. You only live once.”</p>
            <p className="mt-6 text-muted-foreground">How sure you were</p>
            <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums">85</p>
          </div>
          <div className="flex flex-col p-6 md:p-10" aria-live="polite">
            <Choices label="Mental model" options={LENSES.map((l) => l.name)} active={active} onChange={setActive} on="bg-foreground text-background" off="bg-card text-muted-foreground hover:text-foreground" />
            <p className="mt-8 text-3xl font-bold leading-[1.08] tracking-tight text-balance md:min-h-[3.3em] md:text-4xl" style={{ color: lens.hue }}>{lens.asks}</p>
            <div className="mt-auto pt-10">
              <div className="flex items-baseline justify-between gap-4"><span className="font-semibold">How sure you are after that</span><span className="text-2xl font-bold tabular-nums">{lens.moved}</span></div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${lens.moved}%`, background: lens.hue }} /></div>
              <p className="mt-3 text-sm text-muted-foreground">An example. You set the numbers yourself.</p>
            </div>
          </div>
        </div>
        <div className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-3">
          <div className="border-t-2 border-background pt-3"><h3 className="text-2xl font-bold tracking-tight">Models that argue</h3><p className="mt-2 text-lg font-medium text-pretty">Two of them disagree about your answer, out loud. You hear both and make the ruling.</p></div>
          <div className="border-t-2 border-background pt-3"><h3 className="text-2xl font-bold tracking-tight">A picture of your mind moving</h3><p className="mt-2 text-lg font-medium text-pretty">See which model moved you, the one belief it all rests on, and where your reasoning slipped, in your own words.</p></div>
          <div className="border-t-2 border-background pt-3"><h3 className="text-2xl font-bold tracking-tight">A date to look back</h3><p className="mt-2 text-lg font-medium text-pretty">Choose a day, and Prism asks how it turned out. That's how you learn when to trust yourself.</p></div>
        </div>
        <p className="mt-10"><FeatureLink href="/prism">Send a question through</FeatureLink></p>
      </div>
    </section>
  );
}
