import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2, Plus, Search } from "lucide-react";
import { post, useCollections, useFiling, type Collection } from "../data";
import { colorHue, emojiFor } from "../look";

/** Which collections an item is in, and the ones the AI would start for it. */
export function Filing({ itemId }: { itemId: number }) {
  const [open, setOpen] = useState(false);
  const { data: collections = [] } = useCollections();
  const [query, setQuery] = useState("");
  const { toggle, create } = useFiling(itemId);
  const { data: ideas = [], isFetching } = useQuery({
    queryKey: ["vault-suggested-names", itemId],
    queryFn: async () => (await post<{ suggestedNames: string[] }>(`items/${itemId}/suggest-collections`)).suggestedNames ?? [],
    enabled: open,
    staleTime: Infinity,
  });
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const wanted = query.trim();
  const inside = collections.filter((c) => c.itemIds.includes(itemId));
  const outside = collections.filter((c) => !c.itemIds.includes(itemId));
  // There can be a hundred of these, so until you search it only offers the likely ones.
  const offered = wanted
    ? outside.filter((c) => c.name.toLowerCase().includes(wanted.toLowerCase()))
    : outside.filter((c) => c.isPinned || !c.shelf || ideas.some((name) => same(name, c.name)));
  const fresh = [wanted, ...(wanted ? [] : ideas)].filter((name) => name && !collections.some((c) => same(c.name, name)));
  const busy = toggle.isPending || create.isPending;

  const chip = (c: Collection) => {
    const isIn = c.itemIds.includes(itemId);
    const moving = toggle.isPending && toggle.variables.id === c.id;
    return (
      <button key={c.id} type="button" className="vt-file" aria-pressed={isIn} disabled={busy} onClick={() => toggle.mutate({ id: c.id, isIn })} style={{ "--hue": colorHue(c.color) } as CSSProperties}>
        <span aria-hidden="true">{c.emoji}</span> {c.name}
        {moving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : isIn ? <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" /> : <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
      </button>
    );
  };

  return (
    <section className="rounded-3xl bg-[#0D0D0D]/[0.07]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="vt-try min-h-15! px-5!">
        <span className="flex-1 text-lg font-bold">Collections{inside.length > 0 && `, in ${inside.length}`}</span>
        <ChevronDown className="h-5 w-5 transition-transform" aria-hidden="true" />
      </button>
      {open && (
        <div className="ar-rise space-y-5 px-5 pb-5">
          {inside.length > 0 && <div className="flex flex-wrap gap-2">{inside.map(chip)}</div>}
          <label className="flex min-h-13 items-center gap-3 rounded-full bg-white px-5 focus-within:shadow-[0_0_0_3px_#0D0D0D]">
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
            <input type="search" aria-label="Find or name a collection" placeholder="Add it to another one" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent font-semibold outline-none placeholder:text-black/62" />
          </label>
          {offered.length > 0 && <div className="flex flex-wrap gap-2">{offered.map(chip)}</div>}
          {(!wanted || fresh.length > 0) && <div aria-busy={isFetching}>
            <h4 className="font-bold">Start a new one</h4>
            {isFetching && !wanted ? <p className="mt-2 flex items-center gap-2 font-semibold"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Thinking of names…</p> : (
              <div className="mt-2 flex flex-wrap gap-2">
                {fresh.map((name) => (
                  <button key={name} type="button" className="vt-file" data-new disabled={busy} onClick={() => create.mutate(name, { onSuccess: () => setQuery("") })}>
                    <span aria-hidden="true">{emojiFor(name)}</span> {name}
                    {create.isPending && create.variables === name ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                  </button>
                ))}
                {!fresh.length && <p className="font-semibold">No more ideas for this one.</p>}
              </div>
            )}
          </div>}
        </div>
      )}
    </section>
  );
}
