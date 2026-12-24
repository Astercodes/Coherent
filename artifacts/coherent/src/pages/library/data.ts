import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, Mic, Video, type LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";

export type ProgressStatus = "not_started" | "in_progress" | "completed";
export type ResourceType = "video" | "audio" | "text" | "document";
export type TranscriptSegment = { text: string; start: number; end: number };

export type Shelf = { id: number; name: string; slug: string; groupName: string; icon: string; isDefault: boolean };

export type Resource = {
  id: number; title: string; type: ResourceType; categoryId: number | null; tags: string[]; source: string;
  url: string | null; description: string; progressStatus: ProgressStatus; progressPosition: number;
  lastStudiedAt: string | null; observatorySessionId: number | null; notes: string; createdAt: string; updatedAt: string;
  transcript?: string | null; transcriptSegments?: TranscriptSegment[] | null; fileUrl?: string | null;
  isArchived: boolean; archivedAt: string | null; minedCount: number;
};

export type Stats = { total: number; inProgress: number; completed: number; archived: number; recentlyStudied: Resource[] };

export const TYPES: Record<ResourceType, { label: string; icon: LucideIcon }> = {
  video: { label: "Video", icon: Video },
  audio: { label: "Audio", icon: Mic },
  text: { label: "Text", icon: FileText },
  document: { label: "Document", icon: BookOpen },
};
export const TYPE_OPTIONS = (Object.keys(TYPES) as ResourceType[]).map((id) => ({ id, ...TYPES[id] }));

export const STATUSES: { id: ProgressStatus; label: string }[] = [
  { id: "not_started", label: "Not started" },
  { id: "in_progress", label: "In progress" },
  { id: "completed", label: "Finished" },
];

const COVERS = ["#FF6A4A", "#5AA2FF", "#FFC72C", "#B98CFF", "#4ADE80", "#FF7AB8", "#35D4EE", "#FF8A3D", "#FFFFFF"];
/** A book keeps its colour wherever it shows up. */
export const coverHue = (id: number) => COVERS[id % COVERS.length];

export function timeAgo(date: string) {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export const byGroup = (shelves: Shelf[]) => {
  const groups = new Map<string, Shelf[]>();
  for (const shelf of shelves) groups.set(shelf.groupName, [...(groups.get(shelf.groupName) ?? []), shelf]);
  return [...groups];
};

const get = async <T,>(path: string) => (await apiFetch(`/api/library/${path}`)).json() as Promise<T>;

export async function send<T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const r = await apiFetch(`/api/library/${path}`, {
    method,
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  return (r.status === 204 ? undefined : await r.json()) as T;
}

export const useShelves = () => useQuery({ queryKey: ["library", "shelves"], queryFn: () => get<Shelf[]>("categories") });
export const useResources = () => useQuery({ queryKey: ["library", "resources"], queryFn: () => get<Resource[]>("resources") });
export const useArchived = (enabled: boolean) => useQuery({ queryKey: ["library", "archived"], queryFn: () => get<Resource[]>("resources?archived=true"), enabled });
export const useStats = () => useQuery({ queryKey: ["library", "stats"], queryFn: () => get<Stats>("stats") });

/** Everything on the page comes from the same few lists, so any change reloads them. */
export function useLibraryRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["library"] });
}

/** One change to one resource, such as archiving it. */
export function useResourceAction() {
  const refresh = useLibraryRefresh();
  return useMutation({
    mutationFn: ({ id, action, body }: { id: number; action?: string; body?: unknown }) =>
      action === "delete" ? send<Resource | undefined>("DELETE", `resources/${id}`)
        : action ? send<Resource>("POST", `resources/${id}/${action}`, body)
          : send<Resource>("PATCH", `resources/${id}`, body),
    onSuccess: refresh,
  });
}
