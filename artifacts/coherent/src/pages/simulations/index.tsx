import { useMemo, useState } from "react";
import { useListSimulations } from "@workspace/api-client-react";
import { Person } from "@/components/practice/person";
import { Skeleton } from "@/components/ui/skeleton";
import { Area, SimGrid } from "./areas";
import { DURATIONS, Filters, NO_FILTERS, type FilterState } from "./filters";
import { Hero } from "./hero";
import { CATEGORIES, categoryLook } from "./look";
import "./simulations.css";

export default function Simulations() {
  const { data: simulations = [], isLoading } = useListSimulations();
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [filters, setFilters] = useState<FilterState>(NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const allTags = useMemo(() => [...new Set(simulations.flatMap((sim) => sim.tags))].sort(), [simulations]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const duration = filters.duration === null ? null : DURATIONS[filters.duration];
    return simulations.filter((sim) =>
      (!q || [sim.title, sim.description, sim.category, ...sim.tags].some((text) => text.toLowerCase().includes(q))) &&
      (!filters.difficulty || sim.difficulty === filters.difficulty) &&
      (!filters.tag || sim.tags.includes(filters.tag)) &&
      (!duration || (sim.estimatedMinutes >= (duration.min ?? 0) && sim.estimatedMinutes <= (duration.max ?? Infinity))),
    );
  }, [simulations, search, filters]);

  const narrowed = Boolean(search || filters.difficulty || filters.tag || filters.duration !== null);
  const clearAll = () => { setSearch(""); setFilters(NO_FILTERS); };

  if (isLoading) {
    return (
      <div className="space-y-4 pb-12" aria-busy="true" aria-label="Loading">
        <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
          <Skeleton className="h-[420px] rounded-[2rem] bg-card lg:h-[540px]" />
          <Skeleton className="h-[420px] rounded-[2rem] bg-card lg:h-[540px]" />
        </div>
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-22 rounded-3xl bg-card" />)}
      </div>
    );
  }

  const known = new Set(CATEGORIES.map((c) => c.key));
  return (
    <div className="space-y-6 pb-12">
      <Hero simulations={simulations} search={search} onSearch={setSearch} />

      <Filters
        filters={filters}
        onChange={setFilters}
        tags={allTags}
        open={showFilters}
        onToggle={() => setShowFilters((o) => !o)}
        results={narrowed ? filtered.length : null}
        onClear={clearAll}
      />

      {!narrowed ? (
        <div className="space-y-3">
          {CATEGORIES.map((category, i) => (
            <Area key={category.key} category={category} sims={simulations.filter((s) => s.category === category.key)} defaultOpen={i < 2} />
          ))}
          <Area category={categoryLook()} sims={simulations.filter((s) => !known.has(s.category))} defaultOpen />
        </div>
      ) : filtered.length > 0 ? (
        <SimGrid sims={filtered} />
      ) : (
        <div className="flex flex-col items-center py-14 text-center">
          <Person color="#FFC72C" emotion="confused" className="h-20 w-20" />
          <p className="mt-5 text-xl font-bold">Nobody here matches that</p>
          <button type="button" onClick={clearAll} className="mt-2 min-h-11 font-semibold text-primary hover:underline">Clear search and filters</button>
        </div>
      )}
    </div>
  );
}
