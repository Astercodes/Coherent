import { useId, useState, type CSSProperties } from "react";
import { ArrowRight, Clock, Plus } from "lucide-react";
import { Link } from "wouter";
import type { Simulation } from "@workspace/api-client-react";
import { Person } from "@/components/practice/person";
import { DifficultyMeter } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { categoryLook, counterpart, moodFor, type Category } from "./look";

/** Someone waiting to talk, with what it's about in their speech bubble. */
export function SimCard({ sim, index = 0 }: { sim: Simulation; index?: number }) {
  return (
    <Link
      href={`/simulations/${sim.id}`}
      className="sm-card ar-rise flex flex-col"
      style={{ "--hue": categoryLook(sim.category).hue, "--i": index % 12 } as CSSProperties}
    >
      <span className="sm-card-bubble flex flex-1 flex-col p-5 md:p-6">
        <span className="text-xl font-bold leading-tight tracking-tight text-balance">{sim.title}</span>
        <span className="mt-2 text-[15px] leading-snug opacity-75 text-pretty">{sim.description}</span>
        <span className="mt-auto pt-5 text-sm font-semibold first-letter:uppercase">{sim.tags.join(", ")}</span>
      </span>
      <span className="flex items-center gap-4 pb-2 pt-3">
        <Person {...counterpart(sim.id, sim.category)} emotion={moodFor(sim.difficulty)} className="h-14 w-14" />
        <span className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          <DifficultyMeter level={sim.difficulty} steps={3} />
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="h-4 w-4" aria-hidden="true" />{sim.estimatedMinutes} min</span>
        </span>
        <ArrowRight className="sm-go h-10 w-10 shrink-0 rounded-full p-2.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

export function SimGrid({ sims, id }: { sims: Simulation[]; id?: string }) {
  return (
    <div id={id} className="grid gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
      {sims.map((sim, i) => <SimCard key={sim.id} sim={sim} index={i} />)}
    </div>
  );
}

export function Area({ category, sims, defaultOpen }: { category: Category; sims: Simulation[]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const gridId = useId();
  if (!sims.length) return null;
  const { icon: Icon, hue, label } = category;

  return (
    <section>
      <h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={open ? gridId : undefined}
          className="sm-area flex min-h-22 w-full items-center gap-4 rounded-3xl bg-card px-5 text-left md:gap-5 md:px-7"
          style={{ "--hue": hue } as CSSProperties}
        >
          <Icon className="sm-area-icon h-8 w-8 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span className="min-w-0 flex-1 py-4">
            <span className="block text-xl font-bold leading-tight tracking-tight md:text-2xl">{label}</span>
            <span className="mt-0.5 block truncate text-sm font-medium opacity-75">
              {sims.length} scenario{sims.length !== 1 && "s"}
              {!open && <span className="hidden md:inline">: {sims.slice(0, 3).map((s) => s.title).join(", ")}{sims.length > 3 && ` and ${sims.length - 3} more`}</span>}
            </span>
          </span>
          <span className="hidden gap-1 self-end lg:flex" aria-hidden="true">
            {sims.slice(0, 4).map((sim, i) => (
              <span key={sim.id} className="sm-peek" style={{ "--i": i } as CSSProperties}>
                <Person {...counterpart(sim.id, category.key)} emotion={moodFor(sim.difficulty)} className="h-16 w-16" />
              </span>
            ))}
          </span>
          <Plus className={cn("h-6 w-6 shrink-0 transition-transform duration-300", open && "rotate-45")} aria-hidden="true" />
        </button>
      </h2>
      {open && <div className="pb-8 pt-4"><SimGrid id={gridId} sims={sims} /></div>}
    </section>
  );
}
