import { useDeferredValue, useState, type CSSProperties } from "react";
import { FAMILIES, LENSES, type FamilyId, type Lens } from "@workspace/lenses";
import { Check, Search } from "lucide-react";
import { Modal } from "@/components/practice/modal";
import { Point } from "@/components/practice/workbench";
import { FAMILY_HUES } from "./look";
import { LensDisc } from "./parts";
import type { Thought } from "./saved";

/** Every lens. The ones you've used are lit. */
export function Collection({ thoughts, picked, onToggle }: { thoughts: Thought[]; picked: string[]; onToggle: (id: string) => void }) {
  const [family, setFamily] = useState<FamilyId | null>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Lens | null>(null);
  const wanted = useDeferredValue(search).trim().toLowerCase();
  const used = new Set(thoughts.flatMap((t) => t.looks.filter((l) => l.reply).map((l) => l.id)));
  const groups = FAMILIES.filter((f) => !family || f.id === family)
    .map((f) => ({ ...f, lenses: LENSES.filter((l) => l.family === f.id && (!wanted || `${l.name} ${l.idea} ${l.ask}`.toLowerCase().includes(wanted))) }))
    .filter((f) => f.lenses.length);

  return (
    <section id="models" className="scroll-mt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{LENSES.length} ways to look at it</h2>
          <p className="mt-2 max-w-xl text-lg font-medium leading-snug text-muted-foreground">{used.size ? `You've used ${used.size}. They're lit.` : "Mental models and frameworks from every field. The ones you use light up."}</p>
        </div>
        <label className="flex min-h-12 w-full items-center gap-3 rounded-full bg-card px-5 focus-within:outline-3 focus-within:outline-secondary sm:w-72">
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <input type="search" aria-label="Search the models" placeholder="Search" className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      <div className="mt-5 flex flex-wrap gap-1" role="group" aria-label="Kinds of model">
        <button type="button" className="wb-toggle" aria-pressed={!family} onClick={() => setFamily(null)}>All</button>
        {FAMILIES.map((f) => <button key={f.id} type="button" className="wb-toggle" aria-pressed={family === f.id} onClick={() => setFamily(f.id)}>{f.name}</button>)}
      </div>
      {groups.length === 0 && <p className="px-2 py-10 text-lg font-semibold">No model matches “{search}”.</p>}
      <div className="mt-6 space-y-4">
        {groups.map((f) => (
          <div key={f.id} className="rounded-[2rem] bg-card p-4 md:p-6" style={{ "--hue": FAMILY_HUES[f.id] } as CSSProperties}>
            <h3 className="px-2 text-2xl font-bold tracking-tight text-[var(--hue)]">{f.name}</h3>
            <p className="px-2 font-medium text-muted-foreground">{f.about}</p>
            <ul className="mt-4 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-5">
              {f.lenses.map((lens) => (
                <li key={lens.id}>
                  <button type="button" className="pr-lens" data-used={used.has(lens.id) || undefined} data-picked={picked.includes(lens.id) || undefined} onClick={() => setOpen(lens)}>
                    <LensDisc lens={lens} />
                    <span>{lens.name}</span>
                    {used.has(lens.id) && <span className="sr-only">, used</span>}
                    {picked.includes(lens.id) && <><Check className="pr-tick" strokeWidth={4} aria-hidden="true" /><span className="sr-only">, chosen</span></>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {open && (
        <Modal open onClose={() => setOpen(null)} hue={FAMILY_HUES[open.family]} label={FAMILIES.find((f) => f.id === open.family)!.name} title={open.name} paper>
          <div className="space-y-5 p-6 text-lg font-medium leading-snug md:p-8">
            <p className="text-xl font-bold leading-snug tracking-tight text-pretty">{open.idea}</p>
            <Point title="It asks"><p>{open.ask}</p></Point>
            <Point title="For example"><p>{open.example}</p></Point>
            <Point title="Where it misleads"><p>{open.trap}</p></Point>
            <button type="button" className="ar-enter" onClick={() => {
              const adding = !picked.includes(open.id);
              onToggle(open.id);
              setOpen(null);
              if (adding) setTimeout(() => document.getElementById("prism-question")?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
            }}>{picked.includes(open.id) ? "Don't use it" : "Use it on my question"}</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
