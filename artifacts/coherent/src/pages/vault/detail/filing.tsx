import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2, Plus } from "lucide-react";
import { post, useCollections, useFiling, useMembership, type Collection } from "../data";
import { colorHue, emojiFor } from "../look";

/** Which collections an item is in, and the ones the AI would start for it. */
export function Filing({ itemId }: { itemId: number }) {
  const [open, setOpen] = useState(false);
  const { data: collections = [] } = useCollections();
  const membership = useMembership(itemId, collections);
  const { toggle, create } = useFiling(itemId);
  const { data: ideas = [], isFetching } = useQuery({
    queryKey: ["vault-suggested-names", itemId],
    queryFn: async () => (await post<{ suggestedNames: string[] }>(`items/${itemId}/suggest-collections`)).suggestedNames ?? [],
    enabled: open,
    staleTime: Infinity,
  });
  const fresh = ideas.filter((name) => !collections.some((c) => c.name.toLowerCase() === name.toLowerCase()));
  const busy = toggle.isPending || create.isPending || membership.isLoading;

  const chip = (c: Collection) => {
    const isIn = membership.in.has(c.id);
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
        <span className="flex-1 text-lg font-bold">Collections{membership.in.size > 0 && `, in ${membership.in.size}`}</span>
        <ChevronDown className="h-5 w-5 transition-transform" aria-hidden="true" />
      </button>
      {open && (
        <div className="ar-rise space-y-5 px-5 pb-5">
          {collections.length > 0 && <div className="flex flex-wrap gap-2">{collections.map(chip)}</div>}
          <div aria-busy={isFetching}>
            <h4 className="font-bold">Start a new one</h4>
            {isFetching ? <p className="mt-2 flex items-center gap-2 font-semibold"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Thinking of names…</p> : (
              <div className="mt-2 flex flex-wrap gap-2">
                {fresh.map((name) => (
                  <button key={name} type="button" className="vt-file" data-new disabled={busy} onClick={() => create.mutate(name)}>
                    <span aria-hidden="true">{emojiFor(name)}</span> {name}
                    {create.isPending && create.variables === name ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                  </button>
                ))}
                {!fresh.length && <p className="font-semibold">No more ideas for this one.</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
