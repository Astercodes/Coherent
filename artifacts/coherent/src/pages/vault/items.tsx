import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Search, Star, X } from "lucide-react";
import { Link } from "wouter";
import { Ghosts, Grid, type ItemActions } from "./card";
import { post, useItems, useStats, type Item } from "./data";
import { Dial, type Turn } from "./dial";
import { KIND_LIST, itemLook } from "./look";

export type Filter = { kind: Turn; favorites: boolean };

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <select aria-label={label} className="vt-select" data-on={!!value || undefined} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}
    </select>
  );
}

/** The safe: turn the dial to a kind, or say what you need. */
export function Items({ filter, onFilter, ...actions }: { filter: Filter; onFilter: (filter: Filter) => void } & ItemActions) {
  const { data: all = [], isLoading } = useItems();
  const { data: stats } = useStats();
  const [query, setQuery] = useState("");
  const [tone, setTone] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [formality, setFormality] = useState("");
  const search = useMutation({ mutationFn: (q: string) => post<Item[]>("search", { q }) });
  const { mutate, reset } = search;

  useEffect(() => {
    reset();
    const q = query.trim();
    if (q.length < 3) return;
    const t = setTimeout(() => mutate(q), 600);
    return () => clearTimeout(t);
  }, [query, mutate, reset]);

  // Results carry their own copy of an item, so take the current one from the list.
  const found = useMemo(() => search.data?.flatMap((r) => all.find((i) => i.id === r.id) ?? []), [search.data, all]);
  const shown = (found ?? all).filter((i) =>
    (filter.kind === "all" || i.type === filter.kind) && (!filter.favorites || i.isFavorite)
    && (!tone || i.tone === tone) && (!difficulty || i.difficulty === difficulty) && (!formality || i.formality === formality));
  const tones = useMemo(() => [...new Set(all.map((i) => i.tone).filter(Boolean))], [all]);
  const count = (kind: Turn) => (kind === "all" ? all.length : all.filter((i) => i.type === kind).length);
  const narrowed = !!(tone || difficulty || formality || query);
  const clear = () => { setQuery(""); setTone(""); setDifficulty(""); setFormality(""); };
  const many = filter.kind === "all" ? "items" : itemLook(filter.kind).many.toLowerCase();

  return (
    <>
      <section className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#FFC72C]">
        <div className="grid gap-8 p-6 md:p-10 lg:grid-cols-[1fr_minmax(0,27rem)] lg:gap-12">
          <header className="flex min-w-0 flex-col" style={{ containerType: "inline-size" } as CSSProperties}>
            <h1 className="vt-title font-bold">Vault</h1>
            <p className="mt-5 max-w-md text-lg font-semibold leading-snug text-pretty">Everything you've kept. Drill one until it comes out on its own.</p>
            {stats && (
              <p className="mt-4 flex flex-wrap gap-x-5 text-lg font-bold tabular-nums">
                <span>{stats.totalVaultItems} kept</span><span>{stats.neverPracticedCount} not drilled</span>
              </p>
            )}
            <form className="mt-auto pt-8" onSubmit={(e) => { e.preventDefault(); if (query.trim()) mutate(query.trim()); }}>
              <label className="flex min-h-15 items-center gap-3 rounded-full bg-white pl-5 pr-2 focus-within:shadow-[0_0_0_4px_#0D0D0D]">
                {search.isPending ? <Loader2 className="h-6 w-6 shrink-0 animate-spin" aria-hidden="true" /> : <Search className="h-6 w-6 shrink-0" aria-hidden="true" />}
                <input type="search" aria-label="Search by meaning" placeholder="Disagree politely" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:text-black/62" />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>}
              </label>
              <p className="mt-3 pl-1 font-semibold" role="status">{search.isPending ? "Looking for what you mean…" : found ? `${found.length} that fit` : "Say what you need. It searches by meaning."}</p>
            </form>
          </header>
          <Dial value={filter.kind} onChange={(kind) => onFilter({ ...filter, kind })} count={count} />
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter">
        {(["all", ...KIND_LIST] as Turn[]).map((kind) => (
          <button key={kind} type="button" className="vt-chip" aria-pressed={filter.kind === kind} onClick={() => onFilter({ ...filter, kind })} style={{ "--hue": kind === "all" ? "#FFFFFF" : itemLook(kind).hue } as CSSProperties}>
            {kind === "all" ? "Everything" : itemLook(kind).many} <span className="tabular-nums opacity-75">{count(kind)}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="vt-chip" aria-pressed={filter.favorites} onClick={() => onFilter({ ...filter, favorites: !filter.favorites })} style={{ "--hue": "#FFC72C" } as CSSProperties}>
          <Star className="h-4 w-4 fill-current" aria-hidden="true" /> Favorites <span className="tabular-nums opacity-75">{all.filter((i) => i.isFavorite).length}</span>
        </button>
        <Pick label="Any tone" value={tone} onChange={setTone} options={tones} />
        <Pick label="Any level" value={difficulty} onChange={setDifficulty} options={["beginner", "intermediate", "advanced"]} />
        <Pick label="Any formality" value={formality} onChange={setFormality} options={["formal", "informal", "hybrid"]} />
        {narrowed && <button type="button" className="vt-chip bg-transparent!" onClick={clear}><X className="h-4 w-4" aria-hidden="true" /> Clear</button>}
      </div>

      <div className="mt-8" aria-busy={isLoading || search.isPending}>
        {isLoading ? <Ghosts /> : shown.length ? <Grid key={`${filter.kind}${filter.favorites}`} items={shown} {...actions} /> : (
          <div className="py-14 text-center">
            <p className="text-3xl font-bold tracking-tight text-balance">{narrowed ? "Nothing fits all of that" : filter.favorites ? "No favorites here yet" : `No ${many} yet`}</p>
            {narrowed ? <button type="button" className="ar-enter mx-auto mt-6 w-auto! px-8" onClick={clear}>Clear the filters</button>
              : filter.favorites ? <p className="mt-3 text-lg">Tap the star on anything you want close by.</p>
              : <><p className="mt-3 text-lg">Take a text apart and keep what you like.</p><Link href="/dissector" className="ar-enter mx-auto mt-6 w-fit! px-8">Open Dissector</Link></>}
          </div>
        )}
      </div>
    </>
  );
}
