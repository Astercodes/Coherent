import { useDeferredValue, useState, type CSSProperties } from "react";
import { FAMILIES, LENSES, type FamilyId, type Lens } from "@workspace/lenses";
import { Check, Mic, Search } from "lucide-react";
import { Link } from "wouter";
import { useKnown } from "./drill/data";
import { iconOf } from "./icons";
import { FAMILY_HUES } from "./look";
import { Panel } from "./parts";
import type { Thought } from "./saved";

/** How many cards a column shows until you open it. */
const FIRST = 5;

function Card({ lens, used, picked, onOpen }: { lens: Lens; used: boolean; picked: boolean; onOpen: () => void }) {
  const Icon = iconOf(lens.id);
  return (
    <li>
      <button type="button" className="pr-card" data-used={used || undefined} data-picked={picked || undefined} onClick={onOpen}>
        <span className="pr-card-icon"><Icon aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">{lens.name}</span>
        {picked ? <><Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" /><span className="sr-only">, chosen</span></> : used && <span className="sr-only">, used</span>}
      </button>
    </li>
  );
}

/** Every model, as a board with a column for each family. The ones you've used are lit. */
export function Collection({ thoughts, picked, onToggle, onChosen }: { thoughts: Thought[]; picked: string[]; onToggle: (id: string) => void; onChosen: () => void }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Lens | null>(null);
  const [whole, setWhole] = useState<FamilyId[]>([]);
  const wanted = useDeferredValue(search).trim().toLowerCase();
  const known = useKnown();
  const used = new Set([...thoughts.flatMap((t) => t.looks.filter((l) => l.reply).map((l) => l.id)), ...Object.keys(known).filter((id) => known[id].got)]);
  const groups = FAMILIES.map((f) => ({ ...f, lenses: LENSES.filter((l) => l.family === f.id && (!wanted || `${l.name} ${l.idea} ${l.ask}`.toLowerCase().includes(wanted))) })).filter((f) => f.lenses.length);
  const choose = (lens: Lens) => {
    const adding = !picked.includes(lens.id);
    onToggle(lens.id);
    setOpen(null);
    if (adding) setTimeout(onChosen, 200);
  };

  return (
    <section id="models" className="pr-section pr-models">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="max-w-[42rem]">
          <h2 className="pr-head">{LENSES.length} models and frameworks</h2>
          <p className="pr-body mt-4">Prism puts your thinking to the test. Bring something you're trying to work out and give your first answer. A few of these models then question it, two of them argue over it, and you see how far your mind moved.</p>
          <p className="pr-body mt-3 text-white!">You catch what you missed before it costs you, you can explain why you chose what you chose, and you pick up ways of thinking to use on the next one.</p>
        </div>
        <label className="pr-search"><Search className="h-[18px] w-[18px] shrink-0 opacity-60" aria-hidden="true" /><input type="search" aria-label="Search the models" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      {groups.length === 0 && <p className="pr-body mt-12">No model matches “{search}”.</p>}
      <div className="pr-board">
        {groups.map((f) => {
          const all = Boolean(wanted) || whole.includes(f.id);
          const shown = all ? f.lenses : f.lenses.slice(0, FIRST);
          return (
            <div key={f.id} className="pr-column" style={{ "--hue": FAMILY_HUES[f.id] } as CSSProperties}>
              <h3>{f.name}<span>{f.lenses.length}</span></h3>
              <ul>{shown.map((lens) => <Card key={lens.id} lens={lens} used={used.has(lens.id)} picked={picked.includes(lens.id)} onOpen={() => setOpen(lens)} />)}</ul>
              {!wanted && f.lenses.length > FIRST && (
                <button type="button" className="pr-column-more" aria-expanded={all} onClick={() => setWhole((w) => (all ? w.filter((id) => id !== f.id) : [...w, f.id]))}>{all ? "Show fewer" : `${f.lenses.length - FIRST} more`}</button>
              )}
            </div>
          );
        })}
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
          <Link href={`/prism/drill?model=${open.id}`} className="pr-quiet mt-2 flex w-full items-center justify-center gap-2"><Mic className="h-[18px] w-[18px]" aria-hidden="true" />Drill me on it</Link>
        </Panel>
      )}
    </section>
  );
}
