import { useDeferredValue, useState, type CSSProperties } from "react";
import { FAMILIES, LENSES, type Lens } from "@workspace/lenses";
import { Check, Search } from "lucide-react";
import { FAMILY_HUES } from "./look";
import { Panel } from "./parts";
import type { Thought } from "./saved";

/** Every model, as an index. The ones you've used are lit. */
export function Collection({ thoughts, picked, onToggle, onChosen }: { thoughts: Thought[]; picked: string[]; onToggle: (id: string) => void; onChosen: () => void }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Lens | null>(null);
  const wanted = useDeferredValue(search).trim().toLowerCase();
  const used = new Set(thoughts.flatMap((t) => t.looks.filter((l) => l.reply).map((l) => l.id)));
  const groups = FAMILIES.map((f) => ({ ...f, lenses: LENSES.filter((l) => l.family === f.id && (!wanted || `${l.name} ${l.idea} ${l.ask}`.toLowerCase().includes(wanted))) })).filter((f) => f.lenses.length);
  const choose = (lens: Lens) => {
    const adding = !picked.includes(lens.id);
    onToggle(lens.id);
    setOpen(null);
    if (adding) setTimeout(onChosen, 200);
  };

  return (
    <section id="models" className="pr-section">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h2 className="pr-head">{LENSES.length} ways to see it</h2>
          <p className="pr-body mt-3">{used.size ? `You've used ${used.size}. They stay lit.` : "Open one to see what it asks. The ones you use stay lit."}</p>
        </div>
        <label className="pr-search"><Search className="h-[18px] w-[18px] shrink-0 opacity-60" aria-hidden="true" /><input type="search" aria-label="Search the models" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      {groups.length === 0 && <p className="pr-body mt-12">No model matches “{search}”.</p>}
      <div className="pr-index">
        {groups.map((f) => (
          <div key={f.id} style={{ "--hue": FAMILY_HUES[f.id] } as CSSProperties}>
            <h3>{f.name}</h3>
            <ul>
              {f.lenses.map((lens) => (
                <li key={lens.id}>
                  <button type="button" data-used={used.has(lens.id) || undefined} data-picked={picked.includes(lens.id) || undefined} onClick={() => setOpen(lens)}>
                    {lens.name}
                    {picked.includes(lens.id) ? <><Check className="ml-1.5 inline h-4 w-4" strokeWidth={3} aria-hidden="true" /><span className="sr-only">, chosen</span></> : used.has(lens.id) && <span className="sr-only">, used</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {open && (
        <Panel title={open.name} hue={FAMILY_HUES[open.family]} onClose={() => setOpen(null)}>
          <p className="mt-3 text-lg font-medium leading-snug text-white/75 text-pretty">{open.idea}</p>
          <p className="pr-panel-ask">{open.ask}</p>
          <dl className="space-y-5 text-[17px] leading-relaxed">
            <div><dt className="font-semibold">For example</dt><dd className="text-white/75">{open.example}</dd></div>
            <div><dt className="font-semibold">Where it misleads</dt><dd className="text-white/75">{open.trap}</dd></div>
          </dl>
          <button type="button" className="pr-go mt-9 w-full" onClick={() => choose(open)}>{picked.includes(open.id) ? "Don't use it" : "Use it on my question"}</button>
        </Panel>
      )}
    </section>
  );
}
