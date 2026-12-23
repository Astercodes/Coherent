import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Link } from "wouter";
import type { Simulation } from "@workspace/api-client-react";
import { categoryLook, counterpart, moodFor } from "./look";
import { Stage } from "./stage";

/** Shows one person after another, each with the conversation they are waiting to have. */
function NextUp({ simulations }: { simulations: Simulation[] }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || simulations.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A step that shares no factor with the usual 100 visits every area and, in time, everyone.
    const t = setInterval(() => setAt((i) => (i + 37) % simulations.length), 4200);
    return () => clearInterval(t);
  }, [held, simulations.length]);

  const sim = simulations[at % simulations.length];
  if (!sim) return <div className="h-[420px] rounded-[2rem] bg-secondary lg:h-auto" />;
  const { hue, label } = categoryLook(sim.category);

  return (
    <Link
      href={`/simulations/${sim.id}`}
      className="group relative block rounded-[2rem] lg:min-h-[540px] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Stage hue={hue} {...counterpart(sim.id, sim.category)} emotion={moodFor(sim.difficulty)} difficulty="beginner" speaking={held} className="h-[420px] rounded-[2rem] [--clear:130px] lg:absolute! lg:inset-0 lg:h-auto">
        <div key={sim.id} className="ar-rise relative flex items-start justify-between gap-4 p-6 md:p-8">
          <span>
            <span className="block text-sm font-bold">{label}</span>
            <span className="mt-1.5 block text-2xl font-bold leading-[1.05] tracking-tight text-balance md:text-3xl">{sim.title}</span>
          </span>
          <ArrowRight className="h-12 w-12 shrink-0 rounded-full bg-[#0D0D0D] p-3 text-white transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </div>
      </Stage>
    </Link>
  );
}

export function Hero({ simulations, search, onSearch }: { simulations: Simulation[]; search: string; onSearch: (value: string) => void }) {
  return (
    <header className="grid gap-4 lg:grid-cols-[7fr_5fr]">
      <div className="sm-tail relative rounded-[2rem] bg-primary text-[#0D0D0D]">
        <div className="flex h-full flex-col justify-between gap-8 p-6 md:p-10" style={{ containerType: "inline-size" } as CSSProperties}>
          <h1 className="sm-title font-bold">Simulations</h1>
          <div>
            <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
              {simulations.length} conversations to rehearse, from job interviews to crisis calls. Pick one, talk it through, and get scored.
            </p>
            <div className="relative mt-6 max-w-lg">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search simulations"
                placeholder="Search scenarios or skills"
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                className="h-14 w-full rounded-full bg-white pl-13 pr-14 text-base font-semibold text-[#0D0D0D] outline-none placeholder:text-[#0D0D0D]/60 focus-visible:ring-4 focus-visible:ring-[#0D0D0D]"
              />
              {search && (
                <button type="button" onClick={() => onSearch("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/10">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <NextUp simulations={simulations} />
    </header>
  );
}
