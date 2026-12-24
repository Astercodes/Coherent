import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, postJson } from "@/lib/api";

export type ToneProfile = { primary: string; secondary: string; arc: string[]; formality: string; energy: string };

export type Model = {
  id: number; name: string; slug: string; category: string; styleSummary: string; strengths: string[]; signatureTraits: string[];
  overviewText: string; toneProfile: ToneProfile | null; patternCount: number; contentCount: number; isCustom: boolean;
};
export type Match = Model & { matchReason?: string };

export type Pattern = {
  id: number; type: string; name: string; content: string; formula: string; explanation: string;
  examples: string[]; practicePrompt: string; tags: string[]; vaultItemId: number | null;
};
export type Material = {
  id: number; title: string; sourceType: string; url: string | null; description: string; isSystem: boolean; isExtracted: boolean; addedBy: string | null;
};
export type FullModel = Model & { patterns: Pattern[]; content: Material[] };

export const modelsKey = ["models"];
export const modelKey = (slug: string) => ["models", slug];

export const useModels = () => useQuery({ queryKey: modelsKey, queryFn: async () => (await apiFetch("/api/models")).json() as Promise<Model[]> });
export const useModel = (slug: string) => useQuery({
  queryKey: modelKey(slug),
  queryFn: async () => (await apiFetch(`/api/models/${slug}`, { quiet: true })).json() as Promise<FullModel>,
  retry: false,
  throwOnError: false,
});

/** Shows a change on the open model at once, and has the gallery count again. */
export function useModelUpdate(slug: string) {
  const client = useQueryClient();
  return (change: (model: FullModel) => FullModel) => {
    client.setQueryData<FullModel>(modelKey(slug), (model) => model && change(model));
    void client.invalidateQueries({ queryKey: modelsKey, exact: true });
  };
}

type VaultEntry = { id: number; name: string; content: string };
const vaultKey = ["vault-items", {}];

/** Saving to the Vault from a model, and knowing what is already in there. */
export function useVault(person: string) {
  const client = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: vaultKey, queryFn: async () => (await apiFetch("/api/vault/items")).json() as Promise<VaultEntry[]> });
  const refresh = () => Promise.all(["vault-items", "vault-stats", "vault-discovery"].map((key) => client.invalidateQueries({ queryKey: [key] })));
  return {
    refresh,
    has: (content: string, id?: number | null) => items.some((i) => (id != null && i.id === id) || i.content === content),
    save: async (item: { type: string; name?: string; content: string; tags: string[] } & Partial<Pick<Pattern, "formula" | "explanation" | "examples" | "practicePrompt">>) => {
      const { tags, name, ...rest } = item;
      await postJson("/api/vault/items", {
        items: [{ ...rest, name: name ?? item.content.slice(0, 80), category: "workplace", secondaryTags: [person, ...tags], sourcePerson: person }],
      });
      await refresh();
    },
  };
}
export type VaultLink = ReturnType<typeof useVault>;

/** A list kept in this browser. */
export function readStored<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback; } catch { return fallback; }
}
export function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window, or full */ }
}
