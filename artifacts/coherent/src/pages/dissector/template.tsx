import { cn } from "@/lib/utils";

/** A sentence with its [SLOTS] drawn as blanks to fill. */
export function Template({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("block leading-[1.9]", className)}>
      {text.split(/(\[[^\]]+\])/).map((part, i) => part.startsWith("[")
        ? <span key={i} className="ds-slot">{part.slice(1, -1).toLowerCase()}</span>
        : part)}
    </span>
  );
}
