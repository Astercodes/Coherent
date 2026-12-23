import { HeaderStats, PageHeader } from "@/components/layout/page-header";
import { apiFetch } from "@/lib/api";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Target, Plus, Check, Trash2, ChevronRight, Sparkles,
  AlertCircle, Activity, Calendar, TrendingUp, Zap,
  Flame, BookOpen, Users, Briefcase, Clock, Star,
  Brain, X, CheckCircle2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Horizon = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";
type GoalType = "domain" | "scenario" | "performance";

type Goal = {
  id: number;
  horizon: Horizon;
  type: GoalType;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  currentValue: number;
  isCompleted: boolean;
  dueDate: string | null;
  createdAt: string;
};

type DiagnosisResult = {
  deficiencyType: string;
  deficiencyLabel: string;
  summary: string;
  weeklyPlan: Array<{
    week: number;
    focus: string;
    learn: string[];
    practice: string[];
    goal: string;
  }>;
  recommendedCategories: string[];
  suggestedGoals: Array<{
    horizon: string;
    type: string;
    title: string;
    category: string;
  }>;
};

type GoalStats = {
  total: number;
  completed: number;
  completionRate: number;
  byHorizon: Record<string, { total: number; completed: number }>;
};

// ─── Config ───────────────────────────────────────────────────────────────────

const HORIZONS: Array<{ id: Horizon; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "daily",     label: "Today",    shortLabel: "Daily",     icon: Zap },
  { id: "weekly",    label: "This Week", shortLabel: "Weekly",   icon: Calendar },
  { id: "monthly",   label: "This Month", shortLabel: "Monthly", icon: TrendingUp },
  { id: "quarterly", label: "Quarter",  shortLabel: "Quarterly", icon: Target },
  { id: "yearly",    label: "This Year", shortLabel: "Yearly",   icon: Star },
];

const GOAL_TYPES: Array<{ id: GoalType; label: string; desc: string; color: string }> = [
  { id: "domain",      label: "Domain Goal",      desc: "Master a communication area",    color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
  { id: "scenario",    label: "Scenario Goal",    desc: "Tackle a specific situation",    color: "text-green-400 bg-green-500/10 border-green-500/20" },
  { id: "performance", label: "Performance Goal", desc: "Hit a measurable target",        color: "text-primary bg-primary/10 border-primary/20" },
];

const CATEGORIES = [
  { key: "general",     label: "General",    icon: Target },
  { key: "conflict",    label: "Conflict",   icon: Flame },
  { key: "leadership",  label: "Leadership", icon: TrendingUp },
  { key: "networking",  label: "Networking", icon: Users },
  { key: "interview",   label: "Interview",  icon: Briefcase },
  { key: "negotiation", label: "Negotiation",icon: Star },
  { key: "performance", label: "Score/KPI",  icon: Zap },
];

const TYPE_COLOR: Record<GoalType, string> = {
  domain:      "bg-blue-500/10 text-blue-400 border-blue-500/20",
  scenario:    "bg-green-500/10 text-green-400 border-green-500/20",
  performance: "bg-primary/10 text-primary border-primary/20",
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useGoals(horizon?: Horizon) {
  return useQuery<Goal[]>({
    queryKey: ["goals", horizon],
    queryFn: async () => {
      const url = horizon ? `/api/goals?horizon=${horizon}` : "/api/goals";
      const r = await apiFetch(url);
      return r.json() as Promise<Goal[]>;
    },
  });
}

function useGoalStats() {
  return useQuery<GoalStats>({
    queryKey: ["goals-stats"],
    queryFn: async () => {
      const r = await apiFetch("/api/goals/stats");
      return r.json() as Promise<GoalStats>;
    },
  });
}

// ─── Goal Card ────────────────────────────────────────────────────────────────

function GoalCard({ goal, onToggle, onDelete, onProgress }: {
  goal: Goal;
  onToggle: (id: number, completed: boolean) => void;
  onDelete: (id: number) => void;
  onProgress: (id: number, value: number) => void;
}) {
  const pct = goal.targetValue > 1 ? Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100)) : (goal.isCompleted ? 100 : 0);
  const typeConf = GOAL_TYPES.find(t => t.id === goal.type);

  return (
    <div className={`group bg-card border rounded-xl p-4 transition-all duration-200 space-y-3 ${
      goal.isCompleted ? "border-green-500/20 bg-green-500/5 opacity-70" : "border-border hover:border-primary/30"
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button
            onClick={() => onToggle(goal.id, !goal.isCompleted)}
            className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
              goal.isCompleted ? "bg-green-500 border-green-500" : "border-muted-foreground hover:border-primary"
            }`}
          >
            {goal.isCompleted && <Check className="w-3 h-3 text-white" />}
          </button>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-semibold leading-tight ${goal.isCompleted ? "line-through text-muted-foreground" : ""}`}>
              {goal.title}
            </p>
            {goal.description && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{goal.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {typeConf && (
            <span className={`text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${TYPE_COLOR[goal.type]}`}>
              {typeConf.label.split(" ")[0]}
            </span>
          )}
          <button
            onClick={() => onDelete(goal.id)}
            className="p-1 rounded text-muted-foreground/80 hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {goal.targetValue > 1 && !goal.isCompleted && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Progress</span>
            <span className="font-mono">{goal.currentValue} / {goal.targetValue}</span>
          </div>
          <div className="flex gap-1.5 items-center">
            <Progress value={pct} className="h-1.5 flex-1" />
            <div className="flex gap-1 shrink-0">
              <button
                onClick={() => onProgress(goal.id, Math.max(0, goal.currentValue - 1))}
                className="w-5 h-5 rounded bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary text-xs font-bold transition-colors flex items-center justify-center"
              >−</button>
              <button
                onClick={() => onProgress(goal.id, Math.min(goal.targetValue, goal.currentValue + 1))}
                className="w-5 h-5 rounded bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary text-xs font-bold transition-colors flex items-center justify-center"
              >+</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Add Goal Modal ───────────────────────────────────────────────────────────

function AddGoalPanel({ defaultHorizon, onAdd, onClose }: {
  defaultHorizon: Horizon;
  onAdd: (g: Partial<Goal>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    horizon: defaultHorizon,
    type: "domain" as GoalType,
    title: "",
    description: "",
    category: "general",
    targetValue: 1,
  });

  const QUICK_GOALS = [
    "Complete 3 conflict simulations",
    "Learn 5 new communication patterns",
    "Practice storytelling in 2 conversations",
    "Reach Communication Score of 80",
    "Finish the Negotiation learning module",
    "Record and review 1 conversation",
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" /> New Goal
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>

        {/* Quick pick */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Quick Pick</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_GOALS.map(q => (
              <button key={q} onClick={() => setForm(f => ({ ...f, title: q }))}
                className="text-[11px] px-2 py-1 rounded-full bg-muted border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all">
                {q}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Goal</p>
          <Input
            placeholder="e.g. Complete 5 conflict simulations"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            className="bg-muted/30 border-border"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Timeframe</p>
            <div className="flex flex-col gap-1">
              {HORIZONS.map(h => (
                <button key={h.id} onClick={() => setForm(f => ({ ...f, horizon: h.id }))}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all text-left ${
                    form.horizon === h.id ? "bg-primary/10 text-primary border-primary/30" : "bg-card border-border text-muted-foreground hover:border-primary/20"
                  }`}>
                  <h.icon className="w-3 h-3" /> {h.shortLabel}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Type</p>
              <div className="flex flex-col gap-1">
                {GOAL_TYPES.map(t => (
                  <button key={t.id} onClick={() => setForm(f => ({ ...f, type: t.id }))}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all text-left ${
                      form.type === t.id ? `${t.color}` : "bg-card border-border text-muted-foreground hover:border-primary/20"
                    }`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Target (optional)</p>
              <Input
                type="number" min={1} max={100}
                value={form.targetValue}
                onChange={e => setForm(f => ({ ...f, targetValue: Number(e.target.value) }))}
                className="bg-muted/30 border-border h-8 text-xs"
                placeholder="1"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button className="flex-1 h-10" onClick={() => { onAdd(form); onClose(); }} disabled={!form.title.trim()}>
            <Plus className="w-3.5 h-3.5 mr-2" /> Add Goal
          </Button>
          <Button variant="outline" className="h-10 px-4" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Diagnosis Panel ──────────────────────────────────────────────────────────

function DiagnosisPanel({ onAddGoals }: { onAddGoals: (goals: DiagnosisResult["suggestedGoals"]) => void }) {
  const [weakness, setWeakness] = useState("");
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const EXAMPLES = [
    "I ramble when explaining ideas",
    "I freeze in conflicts and don't know what to say",
    "I struggle to be assertive without being aggressive",
    "I can't hold attention when presenting",
  ];

  const diagnose = async () => {
    if (!weakness.trim()) return;
    setLoading(true);
    try {
      const r = await apiFetch("/api/goals/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weakness }),
      });
      if (r.ok) setResult(await r.json() as DiagnosisResult);
    } finally {
      setLoading(false);
    }
  };

  const DEFICIENCY_COLORS: Record<string, string> = {
    fluency: "text-blue-400", structure: "text-purple-400",
    confidence: "text-orange-400", pattern: "text-primary", vocabulary: "text-secondary",
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" /> Communication Diagnosis
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">Describe your struggle — get a personalised learning plan.</p>
      </div>

      <div className="space-y-3">
        <Textarea
          placeholder="e.g. I struggle to stay confident in conflict situations and tend to back down too quickly…"
          className="min-h-[100px] resize-none bg-card border-border text-sm"
          value={weakness}
          onChange={e => setWeakness(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map(ex => (
            <button key={ex} onClick={() => setWeakness(ex)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-muted border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all">
              {ex}
            </button>
          ))}
        </div>
        <Button className="w-full h-10" onClick={() => void diagnose()} disabled={!weakness.trim() || loading}>
          {loading ? (
            <span className="flex items-center gap-2"><Activity className="w-3.5 h-3.5 animate-spin" /> Diagnosing…</span>
          ) : (
            <span className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Diagnose & Build Plan</span>
          )}
        </Button>
      </div>

      {result && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300 border-t border-border pt-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Brain className={`w-5 h-5 ${DEFICIENCY_COLORS[result.deficiencyType] ?? "text-primary"}`} />
            </div>
            <div>
              <p className={`font-bold ${DEFICIENCY_COLORS[result.deficiencyType] ?? "text-primary"}`}>{result.deficiencyLabel}</p>
              <p className="text-xs text-muted-foreground">{result.summary}</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">3-Week Learning Plan</p>
            <div className="space-y-3">
              {result.weeklyPlan.map(week => (
                <div key={week.week} className="p-4 bg-card border border-border rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-primary">Week {week.week}: {week.focus}</p>
                    <span className="text-[11px] text-muted-foreground/80 uppercase tracking-wider">Goal: {week.goal}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Learn</p>
                      {week.learn.map(l => (
                        <p key={l} className="flex items-center gap-1.5 text-foreground/70"><BookOpen className="w-2.5 h-2.5 text-secondary shrink-0" />{l}</p>
                      ))}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Practice</p>
                      {week.practice.map(p => (
                        <p key={p} className="flex items-center gap-1.5 text-foreground/70"><Target className="w-2.5 h-2.5 text-primary shrink-0" />{p}</p>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {result.suggestedGoals.length > 0 && !added && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Suggested Goals</p>
              <div className="space-y-1.5 mb-3">
                {result.suggestedGoals.map((g, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-2.5 bg-card border border-border rounded-lg text-xs">
                    <ChevronRight className="w-3 h-3 text-primary shrink-0" />
                    <span className="flex-1">{g.title}</span>
                    <span className="text-muted-foreground capitalize">{g.horizon}</span>
                  </div>
                ))}
              </div>
              <Button size="sm" className="w-full h-9" onClick={() => { onAddGoals(result.suggestedGoals); setAdded(true); }}>
                <Plus className="w-3.5 h-3.5 mr-1.5" /> Add All Goals to Plan
              </Button>
            </div>
          )}
          {added && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-sm text-green-500 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> Goals added to your plan
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Goals() {
  const [activeHorizon, setActiveHorizon] = useState<Horizon>("weekly");
  const [showAdd, setShowAdd] = useState(false);
  const [activeView, setActiveView] = useState<"goals" | "diagnose">("goals");
  const qc = useQueryClient();

  const { data: goals = [], isLoading } = useGoals(activeHorizon);
  const { data: stats } = useGoalStats();

  const addGoal = useMutation({
    mutationFn: async (data: Partial<Goal>) => {
      const r = await apiFetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return r.json() as Promise<Goal>;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["goals"] }); void qc.invalidateQueries({ queryKey: ["goals-stats"] }); },
  });

  const updateGoal = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Goal> & { id: number }) => {
      const r = await apiFetch(`/api/goals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return r.json() as Promise<Goal>;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["goals"] }); void qc.invalidateQueries({ queryKey: ["goals-stats"] }); },
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: number) => { await apiFetch(`/api/goals/${id}`, { method: "DELETE" }); },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["goals"] }); void qc.invalidateQueries({ queryKey: ["goals-stats"] }); },
  });

  const active = goals.filter(g => !g.isCompleted);
  const completed = goals.filter(g => g.isCompleted);
  const horizonStats = stats?.byHorizon[activeHorizon];

  return (
    <div className="space-y-6 pb-12">
      <PageHeader title="Goal Engine" description="Decide what you want to get better at, and track it from this week to the long run.">
        <HeaderStats
          stats={[
            { label: "Active", value: stats ? stats.total - stats.completed : 0 },
            { label: "Done", value: stats?.completed ?? 0 },
            { label: "Rate", value: `${stats?.completionRate ?? 0}%` },
          ]}
        />
      </PageHeader>

      {/* View toggle */}
      <div className="flex gap-1 p-1 bg-muted/50 border border-border rounded-xl w-fit">
        {[
          { id: "goals" as const, label: "My Goals", icon: Target },
          { id: "diagnose" as const, label: "Diagnose & Plan", icon: Brain },
        ].map(v => (
          <button key={v.id} onClick={() => setActiveView(v.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeView === v.id ? "bg-card border border-border shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}>
            <v.icon className="w-3.5 h-3.5" /> {v.label}
          </button>
        ))}
      </div>

      {activeView === "goals" ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
          {/* Goals main */}
          <div className="space-y-5">
            {/* Horizon tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {HORIZONS.map(h => {
                const hs = stats?.byHorizon[h.id];
                return (
                  <button key={h.id} onClick={() => setActiveHorizon(h.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium whitespace-nowrap transition-all shrink-0 ${
                      activeHorizon === h.id ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20" : "bg-card border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}>
                    <h.icon className="w-3.5 h-3.5" />
                    {h.label}
                    {hs && <span className={`text-xs font-mono rounded-full px-1.5 py-0.5 ${activeHorizon === h.id ? "bg-white/20" : "bg-muted"}`}>{hs.total}</span>}
                  </button>
                );
              })}
            </div>

            {/* Progress bar for horizon */}
            {horizonStats && horizonStats.total > 0 && (
              <div className="p-4 bg-card border border-border rounded-xl space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>{HORIZONS.find(h => h.id === activeHorizon)?.label} Progress</span>
                  <span className="text-primary">{horizonStats.completed}/{horizonStats.total} done</span>
                </div>
                <Progress value={Math.round((horizonStats.completed / horizonStats.total) * 100)} className="h-2" />
              </div>
            )}

            {/* Active goals */}
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <div key={i} className="h-20 bg-muted/30 rounded-xl animate-pulse" />)}
              </div>
            ) : active.length === 0 && completed.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 py-16 border-2 border-dashed border-border rounded-2xl text-center">
                <Target className="w-10 h-10 text-muted-foreground/80" />
                <div>
                  <p className="font-semibold text-muted-foreground/80">No goals for {HORIZONS.find(h => h.id === activeHorizon)?.label.toLowerCase()}</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">Add a goal or use the Diagnosis tool to generate a personalised plan.</p>
                </div>
                <Button size="sm" onClick={() => setShowAdd(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> Add First Goal
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {active.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active — {active.length}</p>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5" onClick={() => setShowAdd(true)}>
                        <Plus className="w-3 h-3" /> Add
                      </Button>
                    </div>
                    {active.map(g => (
                      <GoalCard key={g.id} goal={g}
                        onToggle={(id, completed) => updateGoal.mutate({ id, isCompleted: completed })}
                        onDelete={id => deleteGoal.mutate(id)}
                        onProgress={(id, value) => updateGoal.mutate({ id, currentValue: value })}
                      />
                    ))}
                  </div>
                )}
                {completed.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-green-500" /> Completed — {completed.length}
                    </p>
                    {completed.map(g => (
                      <GoalCard key={g.id} goal={g}
                        onToggle={(id, c) => updateGoal.mutate({ id, isCompleted: c })}
                        onDelete={id => deleteGoal.mutate(id)}
                        onProgress={(id, value) => updateGoal.mutate({ id, currentValue: value })}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar: goal type legend + quick stats */}
          <div className="space-y-4 lg:sticky lg:top-4">
            <Button className="w-full h-11 gap-2" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4" /> Add Goal
            </Button>
            <div className="p-4 bg-card border border-border rounded-xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Goal Types</p>
              {GOAL_TYPES.map(t => (
                <div key={t.id} className="flex items-start gap-2.5">
                  <span className={`text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 mt-0.5 ${t.color}`}>{t.label.split(" ")[0]}</span>
                  <div>
                    <p className="text-xs font-medium">{t.label}</p>
                    <p className="text-[11px] text-muted-foreground">{t.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-card border border-border rounded-xl space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Across All Horizons</p>
              {HORIZONS.map(h => {
                const hs = stats?.byHorizon[h.id];
                if (!hs) return null;
                return (
                  <div key={h.id} className="flex items-center gap-2">
                    <h.icon className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="text-xs text-muted-foreground flex-1">{h.shortLabel}</span>
                    <span className="text-xs font-mono text-green-500">{hs.completed}</span>
                    <span className="text-xs text-muted-foreground/80">/</span>
                    <span className="text-xs font-mono">{hs.total}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-2xl">
          <DiagnosisPanel
            onAddGoals={goals => {
              goals.forEach(g => addGoal.mutate(g as Partial<Goal>));
              setActiveView("goals");
            }}
          />
        </div>
      )}

      {showAdd && (
        <AddGoalPanel
          defaultHorizon={activeHorizon}
          onAdd={data => addGoal.mutate(data)}
          onClose={() => setShowAdd(false)}
        />
      )}
    </div>
  );
}
