import { useState } from "react";
import { cn } from "@/lib/utils";
import { REWRITES } from "./content";
import { Choices, OpenApp, button } from "./ui";
import { CoherenceWave } from "./wave";

export function Hero() {
  const [active, setActive] = useState(0);
  const { before, after, pattern } = REWRITES[active];

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-[1360px] px-5 pt-14 md:px-10 md:pt-24">
        <h1 className="max-w-5xl text-[clamp(2.75rem,8.5vw,7rem)] font-bold leading-[0.94] tracking-[-0.035em] text-balance">
          Practice the conversation before it counts.
        </h1>
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p className="max-w-2xl text-lg text-muted-foreground text-pretty md:text-xl">
            Coherent is one place to study how good communicators do it, keep the lines worth keeping, rehearse with AI that pushes back, and see yourself improve.
          </p>
          <div className="flex shrink-0 flex-wrap gap-3">
            <OpenApp className="bg-primary text-background hover:bg-primary/85" />
            <a href="#how" className={cn(button, "border border-border hover:bg-card")}>See how it works</a>
          </div>
        </div>
      </div>

      <div className="mt-16 md:mt-20">
        <Choices
          label="Choose a situation"
          options={REWRITES.map((r) => r.situation)}
          active={active}
          onChange={setActive}
          on="bg-foreground text-background"
          off="bg-card text-muted-foreground hover:text-foreground"
          className="mx-auto max-w-[1360px] px-5 md:px-10"
        />

        <CoherenceWave seed={active} className="mt-2 h-44 w-full md:h-64" />

        <div className="mx-auto grid max-w-[1360px] gap-8 px-5 pb-20 md:grid-cols-2 md:gap-16 md:px-10 md:pb-28" aria-live="polite">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">What comes out</p>
            <p className="mt-2 text-xl leading-snug text-muted-foreground text-pretty md:text-2xl">“{before}”</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-secondary">After practice, with the {pattern} pattern</p>
            <p className="mt-2 text-xl font-semibold leading-snug text-pretty md:text-2xl">“{after}”</p>
          </div>
        </div>
      </div>
    </section>
  );
}
