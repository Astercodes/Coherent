import { cn } from "@/lib/utils";
import type { Source } from "./types";

/** Where something was reported. Each link opens the article. */
export function Sources({ sources, className }: { sources: Source[]; className?: string }) {
  if (!sources.length) return null;
  return (
    <span className={cn("flex flex-wrap gap-x-4 text-sm font-semibold text-muted-foreground", className)}>
      {sources.map(({ url, title, site }) => (
        <a key={url} href={url} target="_blank" rel="noopener noreferrer" title={title} className="inline-flex min-h-9 items-center underline decoration-1 underline-offset-4 transition-colors hover:text-[#59F0A7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{site}</a>
      ))}
    </span>
  );
}
