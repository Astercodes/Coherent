import { History } from "lucide-react";
import { Person } from "@/components/practice/person";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { SOURCES, toneLook, type Analysis } from "./look";

export function HistoryButton({ history, open, onOpenChange, onSelect, className }: {
  history: Analysis[]; open: boolean; onOpenChange: (open: boolean) => void; onSelect: (item: Analysis) => void; className?: string;
}) {
  if (history.length === 0) return null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger className={cn("inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0D0D0D] px-5 text-[15px] font-bold text-white transition-transform duration-200 hover:scale-[1.03]", className)}>
        <History className="h-4 w-4" aria-hidden="true" /> History <span className="tabular-nums">{history.length}</span>
      </SheetTrigger>
      <SheetContent className="flex w-[92vw] flex-col gap-0 border-0 bg-card p-0 sm:max-w-md [&>button]:right-3 [&>button]:top-5 [&>button]:rounded-full [&>button]:p-3.5">
        <SheetTitle className="p-6 pb-4 text-3xl font-bold tracking-tight">History</SheetTitle>
        <SheetDescription className="sr-only">Your latest dissections. Choose one to open it.</SheetDescription>
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-6">
          {history.map((item) => {
            const { hue, color, face } = toneLook(item.overallTone);
            const count = item.detectedPatterns.length;
            return (
              <li key={item.id}>
                <button type="button" onClick={() => onSelect(item)} className="flex w-full items-center gap-4 rounded-3xl bg-muted p-3 text-left transition-colors duration-200 hover:bg-[#343434]">
                  <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl" style={{ background: hue }}>
                    <Person color={color} emotion={face} index={item.id} className="h-13 w-13" />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 break-words font-bold leading-snug">{item.inputText}</span>
                    <span className="mt-1.5 flex flex-wrap gap-x-3 text-sm font-semibold text-white/75">
                      <span>{SOURCES[item.source] ?? "Text"}</span>
                      <span className="capitalize">{item.overallTone}</span>
                      <span>{count} pattern{count !== 1 && "s"}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
