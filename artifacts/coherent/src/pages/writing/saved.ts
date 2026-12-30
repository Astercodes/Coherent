import { useSyncExternalStore } from "react";
import { toast } from "@/hooks/use-toast";
import { readStored } from "@/lib/stored";
import type { KeptTool, Piece, Tool } from "./types";

/** There are no accounts, so what people write and keep stays in their own browser. */
function shelf<T>(key: string) {
  const listeners = new Set<() => void>();
  let items: T[] | undefined;
  let warned = false;
  const all = () => (items ??= readStored<T[]>(key, []));
  const write = (next: T[]) => {
    items = next;
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {
      if (!warned) toast({ variant: "destructive", title: "This won't be saved", description: "Your browser has no room left, or isn't letting Coherent keep anything. Copy what you've written before you leave." });
      warned = true;
    }
    listeners.forEach((tell) => tell());
  };
  const use = () => useSyncExternalStore((tell) => {
    // Another tab may be writing too.
    const other = (e: StorageEvent) => { if (e.key === key) { items = undefined; tell(); } };
    listeners.add(tell);
    window.addEventListener("storage", other);
    return () => { listeners.delete(tell); window.removeEventListener("storage", other); };
  }, all);
  return { all, write, use };
}

const pieces = shelf<Piece>("coherent:writing");
/** Newest first. */
export const usePieces = pieces.use;
export const piecesWritten = () => pieces.all().filter((p) => p.drafts.length || p.draft.trim()).length;
export const addPiece = (piece: Piece) => pieces.write([piece, ...pieces.all()]);
export const deletePiece = (id: string) => pieces.write(pieces.all().filter((p) => p.id !== id));
/** Changes what is saved now, so an answer that comes back late can't undo what was written meanwhile. */
export function changePiece(id: string, change: (piece: Piece) => Partial<Piece>) {
  const now = pieces.all().find((p) => p.id === id);
  if (now) pieces.write([{ ...now, ...change(now), updatedAt: Date.now() }, ...pieces.all().filter((p) => p.id !== id)]);
}

const kept = shelf<KeptTool>("coherent:writing-kept");
export const useKept = kept.use;
export const toolId = (t: Pick<Tool, "kind" | "name">) => `${t.kind}:${t.name.toLowerCase()}`;
export const dropTool = (id: string) => kept.write(kept.all().filter((k) => k.id !== id));
export function keepTools(tools: Tool[], from: string) {
  const have = new Set(kept.all().map((k) => k.id));
  const fresh = tools.filter((t) => !have.has(toolId(t))).map((t) => ({ ...t, id: toolId(t), from, at: Date.now(), used: 0 }));
  if (fresh.length) kept.write([...fresh, ...kept.all()]);
}
export const countUse = (ids: string[]) => {
  if (kept.all().some((k) => ids.includes(k.id))) kept.write(kept.all().map((k) => (ids.includes(k.id) ? { ...k, used: k.used + 1 } : k)));
};
