import { PageHeader } from "@/components/layout/page-header";
import { useListSimulations } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Clock, ArrowRight, Search, ChevronDown, ChevronUp,
  Briefcase, Users, TrendingUp, Flame, Handshake,
  Globe, Mic, Coffee, Zap, SlidersHorizontal, X
} from "lucide-react";
import { useState, useMemo } from "react";

const CATEGORIES: Array<{
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
}> = [
  { key: "interview",     label: "Interviews & Career",              icon: Briefcase,   color: "text-orange-500",  bg: "bg-orange-500/10" },
  { key: "workplace",     label: "Workplace Communication",          icon: Users,       color: "text-blue-500",    bg: "bg-blue-500/10" },
  { key: "leadership",    label: "Leadership & Management",          icon: TrendingUp,  color: "text-purple-500",  bg: "bg-purple-500/10" },
  { key: "conflict",      label: "Conflict & Difficult Conversations", icon: Flame,     color: "text-red-500",     bg: "bg-red-500/10" },
  { key: "negotiation",   label: "Negotiation & Persuasion",         icon: Handshake,  color: "text-yellow-500",  bg: "bg-yellow-500/10" },
  { key: "networking",    label: "Networking & Social Situations",   icon: Globe,      color: "text-green-500",   bg: "bg-green-500/10" },
  { key: "presentation",  label: "Presentations & Public Speaking",  icon: Mic,        color: "text-pink-500",    bg: "bg-pink-500/10" },
  { key: "casual",        label: "Casual / Everyday Conversations",  icon: Coffee,     color: "text-teal-500",    bg: "bg-teal-500/10" },
  { key: "high_stakes",   label: "High Stakes & Pressure",           icon: Zap,        color: "text-amber-500",   bg: "bg-amber-500/10" },
];

const DIFFICULTY_OPTIONS = ["beginner", "intermediate", "advanced"] as const;
const DURATION_OPTIONS = [
  { label: "≤ 8 min",  max: 8 },
  { label: "10–12 min", min: 10, max: 12 },
  { label: "15+ min",  min: 15 },
];

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner:     "bg-green-500/15 text-green-500 border-green-500/20",
  intermediate: "bg-yellow-500/15 text-yellow-500 border-yellow-500/20",
  advanced:     "bg-red-500/15 text-red-500 border-red-500/20",
};

type Sim = {
  id: number;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimatedMinutes: number;
  tags: string[];
};

const DIFFICULTY_TEXT: Record<string, string> = {
  beginner: "text-success",
  intermediate: "text-secondary",
  advanced: "text-primary",
};

function SimCard({ sim }: { sim: Sim }) {
  return (
    <Link
      href={`/simulations/${sim.id}`}
      className="group flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors duration-200 hover:border-primary"
    >
      <div className="flex items-center justify-between text-sm">
        <span className={`font-semibold capitalize ${DIFFICULTY_TEXT[sim.difficulty] ?? ""}`}>{sim.difficulty}</span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {sim.estimatedMinutes} min
        </span>
      </div>
      <h3 className="mt-4 text-xl font-bold leading-snug text-balance">{sim.title}</h3>
      <p className="mt-2 flex-1 text-sm text-muted-foreground text-pretty">{sim.description}</p>
      <div className="mt-6 flex items-center justify-between gap-4">
        <span className="text-sm text-muted-foreground">{sim.tags.join(", ")}</span>
        <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </div>
    </Link>
  );
}

function CategorySection({
  category,
  sims,
  defaultOpen = true,
}: {
  category: typeof CATEGORIES[0];
  sims: Sim[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!sims.length) return null;

  return (
    <section className="space-y-4">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between group"
      >
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl ${category.bg} flex items-center justify-center`}>
            <category.icon className={`w-4.5 h-4.5 ${category.color}`} />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-bold group-hover:text-primary transition-colors">
              {category.label}
            </h2>
            <p className="text-xs text-muted-foreground">{sims.length} scenario{sims.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center ${open ? "bg-primary/10" : "bg-muted"}`}>
            {open
              ? <ChevronUp className="w-3.5 h-3.5 text-primary" />
              : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            }
          </div>
        </div>
      </button>

      {open && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sims.map(sim => <SimCard key={sim.id} sim={sim} />)}
        </div>
      )}

      {!open && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sims.slice(0, 5).map(sim => (
            <span key={sim.id} className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border">
              {sim.title}
            </span>
          ))}
          {sims.length > 5 && (
            <span className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground border border-border">
              +{sims.length - 5} more
            </span>
          )}
        </div>
      )}
    </section>
  );
}

export default function Simulations() {
  const { data: simulations = [], isLoading } = useListSimulations();

  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [diffFilter, setDiffFilter] = useState<string | null>(null);
  const [durFilter, setDurFilter] = useState<number | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Collect all unique tags
  const allTags = useMemo(() => {
    const s = new Set<string>();
    simulations.forEach(sim => sim.tags.forEach(t => s.add(t)));
    return [...s].sort();
  }, [simulations]);

  const filtered = useMemo(() => {
    return (simulations as Sim[]).filter(sim => {
      if (search) {
        const q = search.toLowerCase();
        const match =
          sim.title.toLowerCase().includes(q) ||
          sim.description.toLowerCase().includes(q) ||
          sim.tags.some(t => t.toLowerCase().includes(q)) ||
          sim.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (diffFilter && sim.difficulty !== diffFilter) return false;
      if (tagFilter && !sim.tags.includes(tagFilter)) return false;
      if (durFilter !== null) {
        const opt = DURATION_OPTIONS[durFilter];
        if (opt.min !== undefined && sim.estimatedMinutes < opt.min) return false;
        if (opt.max !== undefined && sim.estimatedMinutes > opt.max) return false;
      }
      return true;
    });
  }, [simulations, search, diffFilter, tagFilter, durFilter]);

  const hasActiveFilters = !!diffFilter || !!tagFilter || durFilter !== null;
  const totalResults = filtered.length;

  const clearAll = () => {
    setSearch("");
    setDiffFilter(null);
    setTagFilter(null);
    setDurFilter(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-8 pb-12">
        <div className="space-y-2">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Simulations"
        description={`${simulations.length} conversations to rehearse, from job interviews to crisis calls. Pick one, talk it through, and get scored.`}
      />

      {/* Search + filter bar */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search scenarios, skills, or topics..."
              className="pl-10 h-11 bg-card border-border rounded-xl"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(f => !f)}
            className="h-11 px-4 gap-2 rounded-xl"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="w-5 h-5 bg-primary-foreground text-primary text-[11px] font-bold rounded-full flex items-center justify-center">
                {[diffFilter, tagFilter, durFilter !== null ? 1 : null].filter(Boolean).length}
              </span>
            )}
          </Button>
        </div>

        {showFilters && (
          <div className="flex flex-col gap-3 p-4 bg-card border border-border rounded-xl">
            {/* Difficulty filter */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Difficulty</p>
              <div className="flex gap-2 flex-wrap">
                {DIFFICULTY_OPTIONS.map(d => (
                  <button
                    key={d}
                    onClick={() => setDiffFilter(diffFilter === d ? null : d)}
                    className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                      diffFilter === d
                        ? DIFFICULTY_COLORS[d]
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration filter */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration</p>
              <div className="flex gap-2 flex-wrap">
                {DURATION_OPTIONS.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => setDurFilter(durFilter === i ? null : i)}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                      durFilter === i
                        ? "bg-primary/10 text-primary border-primary/40"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tag filter */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Skill Tag</p>
              <div className="flex gap-1.5 flex-wrap max-h-20 overflow-y-auto">
                {allTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                    className={`text-[11px] px-2.5 py-1 rounded-full border font-medium transition-all ${
                      tagFilter === tag
                        ? "bg-secondary/20 text-secondary border-secondary/40"
                        : "border-border text-muted-foreground hover:border-secondary/40 hover:text-secondary"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilters && (
              <button onClick={clearAll} className="self-start text-xs text-muted-foreground hover:text-destructive flex items-center gap-1 mt-1 transition-colors">
                <X className="w-3 h-3" />
                Clear all filters
              </button>
            )}
          </div>
        )}

        {/* Active filter chips */}
        {(hasActiveFilters || search) && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">{totalResults} result{totalResults !== 1 ? "s" : ""}</span>
            {diffFilter && (
              <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full border font-medium ${DIFFICULTY_COLORS[diffFilter]}`}>
                {diffFilter}
                <button onClick={() => setDiffFilter(null)}><X className="w-2.5 h-2.5" /></button>
              </span>
            )}
            {tagFilter && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full bg-secondary/15 text-secondary border border-secondary/25 font-medium">
                {tagFilter}
                <button onClick={() => setTagFilter(null)}><X className="w-2.5 h-2.5" /></button>
              </span>
            )}
            {durFilter !== null && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 font-medium">
                <Clock className="w-2.5 h-2.5" />
                {DURATION_OPTIONS[durFilter].label}
                <button onClick={() => setDurFilter(null)}><X className="w-2.5 h-2.5" /></button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {search || hasActiveFilters ? (
        /* Flat search results */
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center">
              <Search className="w-10 h-10 text-muted-foreground/80" />
              <p className="text-muted-foreground">No scenarios match your filters.</p>
              <Button variant="outline" size="sm" onClick={clearAll}>Clear filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(sim => <SimCard key={sim.id} sim={sim as Sim} />)}
            </div>
          )}
        </div>
      ) : (
        /* Categorized view */
        <div className="space-y-10">
          {CATEGORIES.map((cat, i) => {
            const catSims = (simulations as Sim[]).filter(s => s.category === cat.key);
            return (
              <CategorySection
                key={cat.key}
                category={cat}
                sims={catSims}
                defaultOpen={i < 2}
              />
            );
          })}

          {/* Any uncategorized scenarios */}
          {(() => {
            const knownKeys = new Set(CATEGORIES.map(c => c.key));
            const other = (simulations as Sim[]).filter(s => !knownKeys.has(s.category));
            if (!other.length) return null;
            return (
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
                    <Zap className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Other Scenarios</h2>
                    <p className="text-xs text-muted-foreground">{other.length} scenarios</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {other.map(sim => <SimCard key={sim.id} sim={sim} />)}
                </div>
              </section>
            );
          })()}
        </div>
      )}
    </div>
  );
}
