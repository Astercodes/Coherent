import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Kind } from "@/components/practice/kinds";
import { apiFetch, postJson } from "@/lib/api";
import { emojiFor } from "./look";

export type Item = {
  id: number; type: Kind; name: string; content: string; formula: string; explanation: string; examples: string[]; practicePrompt: string;
  category: string; secondaryTags: string[]; tone: string; isFavorite: boolean; usageCount: number; sourcePerson: string;
  difficulty: string; formality: string; lastReviewedAt: string | null; masteryScore: number;
};
export type Collection = { id: number; name: string; description: string; emoji: string; color: string; isPinned: boolean; itemCount: number };
export type Stats = { totalVaultItems: number; favoritesCount: number; collectionsCount: number; neverPracticedCount: number; typeCounts: Record<string, number> };
export type Discovery = { neverPracticed: Item[]; needsReview: Item[]; mostUsed: Item[]; missingTypes: string[]; randomPick: Item | null; total: number };
export type Attempt = {
  id: number; scenario: string; response: string; score: number; feedback: string; encouragement: string; naturalness: string;
  masteryScoreAfter: number; voiceStyle: string; audioData: string | null; createdAt: string;
};

const get = async <T,>(path: string) => (await apiFetch(`/api/vault/${path}`)).json() as Promise<T>;
export const post = async <T,>(path: string, body: unknown = {}) => (await postJson(`/api/vault/${path}`, body)).json() as Promise<T>;

type ItemFilter = { collectionId?: number };
const itemsQuery = (filter: ItemFilter = {}) => ({
  queryKey: ["vault-items", filter],
  queryFn: () => get<Item[]>(filter.collectionId ? `items?collectionId=${filter.collectionId}` : "items"),
});

export const useItems = () => useQuery(itemsQuery());
export const useCollectionItems = (collectionId: number) => useQuery(itemsQuery({ collectionId }));
export const useStats = () => useQuery({ queryKey: ["vault-stats"], queryFn: () => get<Stats>("stats") });
export const useCollections = () => useQuery({ queryKey: ["vault-collections"], queryFn: () => get<Collection[]>("collections") });
export const useDiscovery = () => useQuery({ queryKey: ["vault-discovery"], queryFn: () => get<Discovery>("discovery"), staleTime: 60_000 });
export const useAttempts = (itemId: number) => useQuery({ queryKey: ["vault-drill-history", itemId], queryFn: () => get<Attempt[]>(`items/${itemId}/drill/history`) });

/** The collections an item is in. The server only tells it the other way round. */
export function useMembership(itemId: number, collections: Collection[]) {
  const lists = useQueries({ queries: collections.map((c) => itemsQuery({ collectionId: c.id })) });
  return {
    isLoading: lists.some((l) => l.isLoading),
    in: new Set(collections.filter((_, i) => lists[i].data?.some((item) => item.id === itemId)).map((c) => c.id)),
  };
}

export function useRefresh() {
  const client = useQueryClient();
  return (...what: ("items" | "stats" | "collections" | "discovery" | "drill-history")[]) => { for (const key of what) void client.invalidateQueries({ queryKey: [`vault-${key}`] }); };
}

/** Changes an item everywhere it is on screen, before the server has answered. */
export function usePatchItem() {
  const client = useQueryClient();
  return (id: number, change: (item: Item) => Item) => {
    const patch = (list?: Item[]) => list?.map((i) => (i.id === id ? change(i) : i));
    client.setQueriesData<Item[]>({ queryKey: ["vault-items"] }, patch);
    client.setQueryData<Discovery>(["vault-discovery"], (d) => d && {
      ...d, neverPracticed: patch(d.neverPracticed)!, needsReview: patch(d.needsReview)!, mostUsed: patch(d.mostUsed)!,
      randomPick: d.randomPick?.id === id ? change(d.randomPick) : d.randomPick,
    });
  };
}

export function useFavorite() {
  const patch = usePatchItem();
  const refresh = useRefresh();
  const flip = (item: Item) => ({ ...item, isFavorite: !item.isFavorite });
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/vault/items/${id}/favorite`, { method: "PATCH" }),
    onMutate: (id) => patch(id, flip),
    onError: (_, id) => patch(id, flip),
    onSuccess: () => refresh("items", "stats"),
  });
}

export function useDeleteItem(onDone: () => void) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/vault/items/${id}`, { method: "DELETE" }),
    onSuccess: () => { refresh("items", "stats", "discovery", "collections"); onDone(); },
  });
}

/** Putting an item in a collection, taking it out, and starting a collection with it. */
export function useFiling(itemId: number) {
  const refresh = useRefresh();
  const onSuccess = () => refresh("items", "collections", "stats");
  const add = (collectionId: number) => post(`collections/${collectionId}/items`, { vaultItemId: itemId });
  return {
    toggle: useMutation({
      mutationFn: ({ id, isIn }: { id: number; isIn: boolean }) => (isIn ? apiFetch(`/api/vault/collections/${id}/items/${itemId}`, { method: "DELETE" }) : add(id)),
      onSuccess,
    }),
    create: useMutation({
      mutationFn: async (name: string) => { await add((await post<Collection>("collections", { name, emoji: emojiFor(name), color: "orange" })).id); },
      onSuccess,
    }),
  };
}
