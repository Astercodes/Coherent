import { HeaderStats, PageHeader } from "@/components/layout/page-header";
import { apiFetch } from "@/lib/api";
import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { Search, Users, Sparkles, ChevronRight, X, Plus, Trash2, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

type ToneProfile = {
  primary: string; secondary: string; arc: string[];
  formality: string; energy: string;
};
type Profile = {
  id: number; name: string; slug: string; category: string;
  styleSummary: string; strengths: string[]; signatureTraits: string[];
  toneProfile: ToneProfile; patternCount: number; contentCount: number;
  isCustom: boolean;
};
type CategoryEntry = { key: string; label: string; isUser?: boolean };

const BUILTIN_CATEGORIES: CategoryEntry[] = [
  { key: "all",           label: "All" },
  { key: "politics",      label: "Politics" },
  { key: "business",      label: "Business" },
  { key: "activism",      label: "Activism" },
  { key: "media",         label: "Media" },
  { key: "thought_leader",label: "Thought Leaders" },
  { key: "faith",         label: "Faith & Spirituality" },
  { key: "parenting",     label: "Parenting & Motherhood" },
  { key: "sports",        label: "Sports & Athletics" },
  { key: "entertainment", label: "Entertainment & Arts" },
  { key: "health",        label: "Health & Wellness" },
  { key: "education",     label: "Education" },
  { key: "community",     label: "Community & Service" },
  { key: "custom",        label: "My Models" },
];

const CATEGORY_COLORS: Record<string, string> = {
  politics:      "bg-blue-500/10 text-blue-400 border-blue-500/20",
  business:      "bg-orange-500/10 text-orange-400 border-orange-500/20",
  activism:      "bg-rose-500/10 text-rose-400 border-rose-500/20",
  media:         "bg-purple-500/10 text-purple-400 border-purple-500/20",
  thought_leader:"bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  faith:         "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  parenting:     "bg-pink-500/10 text-pink-400 border-pink-500/20",
  sports:        "bg-green-500/10 text-green-400 border-green-500/20",
  entertainment: "bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20",
  health:        "bg-teal-500/10 text-teal-400 border-teal-500/20",
  education:     "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  community:     "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  custom:        "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
};

const ENERGY_DOT: Record<string, string> = {
  high: "bg-primary",
  medium: "bg-yellow-400",
  low: "bg-blue-400",
};

const USER_CATS_KEY = "coherent:model-categories";

function loadUserCats(): CategoryEntry[] {
  try { return JSON.parse(localStorage.getItem(USER_CATS_KEY) ?? "[]"); }
  catch { return []; }
}

function saveUserCats(cats: CategoryEntry[]) {
  localStorage.setItem(USER_CATS_KEY, JSON.stringify(cats));
}

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function getCatColor(key: string): string {
  return CATEGORY_COLORS[key] ?? "bg-muted text-muted-foreground border-border";
}

function ProfileCard({ profile, allCategories, onDelete }: { profile: Profile; allCategories: CategoryEntry[]; onDelete?: () => void }) {
  const catColor = getCatColor(profile.category);
  const catLabel = allCategories.find(c => c.key === profile.category)?.label ?? profile.category;
  const energyDot = ENERGY_DOT[profile.toneProfile?.energy ?? "medium"];

  return (
    <div className="relative group">
      <Link href={`/models/${profile.slug}`}>
        <div className="bg-card border border-border rounded-xl p-5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-200 cursor-pointer flex flex-col gap-4">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 border border-primary/20 group-hover:border-primary/40 transition-colors">
              <span className="text-primary font-bold text-lg tracking-tight">{initials(profile.name)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h3 className="font-semibold text-foreground text-base group-hover:text-primary transition-colors">{profile.name}</h3>
                <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full border", catColor)}>{catLabel}</span>
                {profile.isCustom && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full border bg-yellow-500/10 text-yellow-400 border-yellow-500/20">Custom</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{profile.styleSummary}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {profile.strengths.slice(0, 3).map(s => (
              <span key={s} className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full border border-border">{s}</span>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {profile.patternCount} patterns
              </span>
              <span className="flex items-center gap-1.5">
                <span className={cn("w-1.5 h-1.5 rounded-full", energyDot)} />
                {profile.toneProfile?.primary ?? "—"}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>
      </Link>
      {profile.isCustom && onDelete && (
        <button
          onClick={e => { e.preventDefault(); e.stopPropagation(); onDelete(); }}
          className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg border border-rose-500/20"
          title="Delete custom model"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

const BLANK_MODEL = {
  name: "", category: "custom", styleSummary: "",
  strengthsRaw: "", traitsRaw: "", overviewText: "",
};

export default function ProfilesPage() {
  const [, navigate] = useLocation();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [aiSearch, setAiSearch] = useState(false);
  const [aiResults, setAiResults] = useState<(Profile & { matchReason?: string })[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const newCatRef = useRef<HTMLInputElement>(null);

  // User-created categories (persisted in localStorage)
  const [userCategories, setUserCategories] = useState<CategoryEntry[]>(loadUserCats);
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState("");

  // Add model modal
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState(BLANK_MODEL);
  const [adding, setAdding] = useState(false);

  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

  // All categories merged: built-ins + user-added (inserted before "My Models")
  const allCategories: CategoryEntry[] = [
    ...BUILTIN_CATEGORIES.slice(0, -1), // everything except "My Models"
    ...userCategories,
    BUILTIN_CATEGORIES[BUILTIN_CATEGORIES.length - 1], // "My Models" last
  ];

  // Dropdown options for Add Model (exclude "All" and "My Models" filters)
  const categoryOptions = allCategories.filter(c => c.key !== "all" && c.key !== "custom");

  async function loadProfiles() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category === "custom") {
        // filter client-side
      } else if (category !== "all") {
        params.set("category", category);
      }
      if (search) params.set("q", search);
      const res = await apiFetch(`${BASE}/api/models?${params}`);
      const data: Profile[] = await res.json();
      setProfiles(category === "custom" ? data.filter(p => p.isCustom) : data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadProfiles(); }, [category, search]);

  // Focus new category input when shown
  useEffect(() => {
    if (showNewCat) setTimeout(() => newCatRef.current?.focus(), 50);
  }, [showNewCat]);

  function addUserCategory() {
    const label = newCatLabel.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (allCategories.some(c => c.key === key)) return; // duplicate
    const updated = [...userCategories, { key, label, isUser: true }];
    setUserCategories(updated);
    saveUserCats(updated);
    setNewCatLabel("");
    setShowNewCat(false);
    setCategory(key); // auto-select new category
  }

  function removeUserCategory(key: string) {
    const updated = userCategories.filter(c => c.key !== key);
    setUserCategories(updated);
    saveUserCats(updated);
    if (category === key) setCategory("all");
  }

  async function runAiSearch() {
    if (!searchInput.trim() || searchInput.length < 5) return;
    setAiLoading(true);
    setAiSearch(true);
    setAiResults(null);
    try {
      const res = await apiFetch(`${BASE}/api/models/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchInput }),
      });
      const data = await res.json();
      setAiResults(data.results ?? []);
    } finally {
      setAiLoading(false);
    }
  }

  function clearAiSearch() {
    setAiSearch(false);
    setAiResults(null);
    setSearchInput("");
  }

  async function runAddModel() {
    if (!addForm.name.trim() || !addForm.styleSummary.trim()) return;
    setAdding(true);
    try {
      const res = await apiFetch(`${BASE}/api/models`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addForm.name.trim(),
          category: addForm.category,
          styleSummary: addForm.styleSummary.trim(),
          overviewText: addForm.overviewText.trim(),
          strengths: addForm.strengthsRaw.split(",").map(s => s.trim()).filter(Boolean),
          signatureTraits: addForm.traitsRaw.split(",").map(s => s.trim()).filter(Boolean),
        }),
      });
      if (res.ok) {
        const created: Profile = await res.json();
        setShowAdd(false);
        setAddForm(BLANK_MODEL);
        navigate(`/models/${created.slug}`);
      }
    } finally {
      setAdding(false);
    }
  }

  async function deleteProfile(profile: Profile) {
    if (!confirm(`Delete "${profile.name}"? This cannot be undone.`)) return;
    await apiFetch(`${BASE}/api/models/${profile.slug}`, { method: "DELETE" });
    setProfiles(ps => ps.filter(p => p.id !== profile.id));
  }

  const displayed = aiSearch ? (aiResults ?? []) : profiles;

  const stats = {
    total: profiles.length,
    patterns: profiles.reduce((a, p) => a + p.patternCount, 0),
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Models" description="Study how well-known communicators do it, practice in their style, and add people of your own.">
        <HeaderStats stats={[{ label: "Models", value: stats.total }, { label: "Patterns", value: stats.patterns }]} />
        <button
          onClick={() => {
            const precat = category !== "all" && category !== "custom" ? category : categoryOptions[0]?.key ?? "custom";
            setAddForm(f => ({ ...f, category: precat }));
            setShowAdd(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Model
        </button>
      </PageHeader>

      {/* Add Model Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div>
                <h2 className="font-bold text-foreground text-lg">Add a Communicator Model</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Add someone you've discovered and want to learn from</p>
              </div>
              <button onClick={() => setShowAdd(false)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={addForm.name}
                  onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Full name *"
                  className="col-span-2 bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                />
                <select
                  value={addForm.category}
                  onChange={e => setAddForm(f => ({ ...f, category: e.target.value }))}
                  className="col-span-2 bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50"
                >
                  {categoryOptions.map(c => (
                    <option key={c.key} value={c.key} className="bg-background">{c.label}</option>
                  ))}
                </select>
              </div>
              <textarea
                value={addForm.styleSummary}
                onChange={e => setAddForm(f => ({ ...f, styleSummary: e.target.value }))}
                placeholder="Style summary — describe their communication style in 1–2 sentences *"
                rows={2}
                className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
              />
              <textarea
                value={addForm.overviewText}
                onChange={e => setAddForm(f => ({ ...f, overviewText: e.target.value }))}
                placeholder="Overview / bio (optional)"
                rows={2}
                className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
              />
              <input
                value={addForm.strengthsRaw}
                onChange={e => setAddForm(f => ({ ...f, strengthsRaw: e.target.value }))}
                placeholder="Core strengths, comma-separated (e.g. storytelling, empathy, brevity)"
                className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
              />
              <input
                value={addForm.traitsRaw}
                onChange={e => setAddForm(f => ({ ...f, traitsRaw: e.target.value }))}
                placeholder="Signature traits, comma-separated (e.g. calm authority, direct, self-deprecating)"
                className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
              />
            </div>
            <div className="flex gap-2 px-6 pb-6">
              <button
                onClick={runAddModel}
                disabled={adding || !addForm.name.trim() || !addForm.styleSummary.trim()}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {adding ? "Creating..." : "Create Model"}
              </button>
              <button
                onClick={() => { setShowAdd(false); setAddForm(BLANK_MODEL); }}
                className="px-5 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Search */}
      <div className="bg-gradient-to-r from-primary/5 to-yellow-500/5 border border-primary/20 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Intelligence Search</span>
          <span className="text-xs text-muted-foreground">— describe what you need</span>
        </div>
        <div className="flex gap-2">
          <input
            ref={searchRef}
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") runAiSearch(); }}
            placeholder="e.g. 'I want persuasive storytelling for leadership contexts'"
            className="flex-1 bg-background border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          />
          {aiSearch && (
            <button onClick={clearAiSearch} className="px-3 py-2.5 border border-border rounded-lg text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={runAiSearch}
            disabled={aiLoading || searchInput.length < 5}
            className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {aiLoading ? "Searching..." : "Search"}
          </button>
        </div>
        {!aiSearch && (
          <p className="text-xs text-muted-foreground mt-2">Try: "emotional persuasion", "calm authority under pressure", "making complex ideas simple"</p>
        )}
      </div>

      {!aiSearch && (
        <>
          {/* Category Filters */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {allCategories.map(cat => (
                <div key={cat.key} className="relative group/pill">
                  <button
                    onClick={() => { setCategory(cat.key); setSearch(""); }}
                    className={cn(
                      "px-4 py-2 rounded-full text-sm font-medium border transition-all",
                      category === cat.key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:border-primary/30 hover:text-foreground"
                    )}
                  >
                    {cat.label}
                  </button>
                  {/* Remove button for user-created categories */}
                  {cat.isUser && (
                    <button
                      onClick={e => { e.stopPropagation(); removeUserCategory(cat.key); }}
                      title={`Remove "${cat.label}" category`}
                      className="absolute -top-1.5 -right-1.5 opacity-0 group-hover/pill:opacity-100 transition-opacity w-4 h-4 bg-rose-500 rounded-full flex items-center justify-center shadow"
                    >
                      <X className="w-2.5 h-2.5 text-white" />
                    </button>
                  )}
                </div>
              ))}

              {/* Add Category */}
              {showNewCat ? (
                <div className="flex items-center gap-1">
                  <input
                    ref={newCatRef}
                    value={newCatLabel}
                    onChange={e => setNewCatLabel(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") addUserCategory();
                      if (e.key === "Escape") { setShowNewCat(false); setNewCatLabel(""); }
                    }}
                    placeholder="Category name…"
                    className="px-3 py-1.5 bg-background border border-primary/50 rounded-full text-sm text-foreground placeholder:text-muted-foreground focus:outline-none w-36"
                  />
                  <button
                    onClick={addUserCategory}
                    disabled={!newCatLabel.trim()}
                    className="px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => { setShowNewCat(false); setNewCatLabel(""); }}
                    className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewCat(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border border-dashed border-border text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all"
                >
                  <Tag className="w-3 h-3" /> New Category
                </button>
              )}

              <div className="ml-auto relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Filter by name..."
                  className="pl-8 pr-4 py-2 bg-card border border-border rounded-full text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 w-44"
                />
              </div>
            </div>

            {/* User categories hint */}
            {userCategories.length > 0 && (
              <p className="text-[11px] text-muted-foreground/80 pl-1">
                Hover a custom category pill to remove it
              </p>
            )}
          </div>
        </>
      )}

      {/* Active category context bar */}
      {!aiSearch && category !== "all" && !loading && (
        <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
          <div className="flex items-center gap-2">
            <span className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full border", getCatColor(category))}>
              {allCategories.find(c => c.key === category)?.label ?? category}
            </span>
            <span className="text-sm text-muted-foreground">
              {profiles.length} {profiles.length === 1 ? "model" : "models"}
            </span>
          </div>
          <button
            onClick={() => {
              setAddForm(f => ({ ...f, category: category !== "custom" ? category : categoryOptions[0]?.key ?? "custom" }));
              setShowAdd(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add to {allCategories.find(c => c.key === category)?.label ?? category}
          </button>
        </div>
      )}

      {/* AI Results Header */}
      {aiSearch && !aiLoading && aiResults && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">{aiResults.length} matches for "{searchInput}"</span>
          </div>
          <button onClick={clearAiSearch} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
            <X className="w-3 h-3" /> Clear
          </button>
        </div>
      )}

      {/* Grid */}
      {loading && !aiSearch ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse h-44" />
          ))}
        </div>
      ) : aiLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse h-44" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-20">
          <Users className="w-10 h-10 text-muted-foreground/80 mx-auto mb-3" />
          <p className="text-muted-foreground mb-2">
            {category === "all"
              ? "No communicators found"
              : `No models in "${allCategories.find(c => c.key === category)?.label ?? category}" yet`}
          </p>
          {category !== "all" && (
            <button
              onClick={() => {
                setAddForm(f => ({ ...f, category: category !== "custom" ? category : categoryOptions[0]?.key ?? "custom" }));
                setShowAdd(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add your first model
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map(profile => (
            <div key={profile.id} className="flex flex-col">
              {aiSearch && (profile as Profile & { matchReason?: string }).matchReason && (
                <div className="bg-primary/5 border border-primary/20 rounded-t-xl px-4 py-2 border-b-0">
                  <p className="text-xs text-primary/80 leading-relaxed">
                    <Sparkles className="w-3 h-3 inline mr-1 shrink-0" />
                    {(profile as Profile & { matchReason?: string }).matchReason}
                  </p>
                </div>
              )}
              <div className={aiSearch && (profile as Profile & { matchReason?: string }).matchReason ? "rounded-t-none [&>*]:rounded-t-none" : ""}>
                <ProfileCard
                  profile={profile}
                  allCategories={allCategories}
                  onDelete={profile.isCustom ? () => deleteProfile(profile) : undefined}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
