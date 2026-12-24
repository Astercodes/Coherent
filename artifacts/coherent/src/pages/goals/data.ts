import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, postJson } from "@/lib/api";

export type Horizon = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";
export type GoalType = "domain" | "scenario" | "performance";

export type Goal = {
  id: number;
  horizon: Horizon;
  type: GoalType;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  currentValue: number;
  isCompleted: boolean;
  createdAt: string;
};

export type NewGoal = Pick<Goal, "horizon" | "type" | "title" | "category"> & Partial<Pick<Goal, "description" | "targetValue">>;

export type Diagnosis = {
  deficiencyType: string;
  deficiencyLabel: string;
  summary: string;
  weeklyPlan: { week: number; focus: string; learn: string[]; practice: string[]; goal: string }[];
  suggestedGoals: { horizon: string; type: string; title: string; category: string }[];
};

const KEY = ["goals"];

export const useGoals = () =>
  useQuery<Goal[]>({ queryKey: KEY, queryFn: async () => (await apiFetch("/api/goals")).json() });

/** Changes show at once, and the server's copy replaces them once every change is through. */
function useGoalChange<T>(send: (input: T) => Promise<unknown>, apply?: (goals: Goal[], input: T) => Goal[]) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: KEY,
    mutationFn: send,
    onMutate: async (input: T) => {
      if (!apply) return;
      await client.cancelQueries({ queryKey: KEY });
      client.setQueryData<Goal[]>(KEY, (goals) => goals && apply(goals, input));
    },
    onSettled: async () => {
      if (client.isMutating({ mutationKey: KEY }) === 1) await client.invalidateQueries({ queryKey: KEY });
    },
  });
}

export const useAddGoal = () => useGoalChange((goal: NewGoal) => postJson("/api/goals", goal));

export const useUpdateGoal = () =>
  useGoalChange(
    ({ id, ...changes }: { id: number } & Partial<Pick<Goal, "isCompleted" | "currentValue">>) =>
      apiFetch(`/api/goals/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) }),
    (goals, { id, ...changes }) => goals.map((g) => (g.id === id ? { ...g, ...changes } : g)),
  );

export const useDeleteGoal = () =>
  useGoalChange((id: number) => apiFetch(`/api/goals/${id}`, { method: "DELETE" }), (goals, id) => goals.filter((g) => g.id !== id));

export const useDiagnose = () =>
  useMutation({ mutationFn: async (weakness: string): Promise<Diagnosis> => (await postJson("/api/goals/diagnose", { weakness })).json() });
