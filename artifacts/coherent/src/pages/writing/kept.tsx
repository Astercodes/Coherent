import { useDeferredValue, useState, type CSSProperties } from "react";
import { Bookmark, Search } from "lucide-react";
import { useLocation } from "wouter";
import { Tabs } from "@/components/practice/tabs";
import { BackButton } from "@/components/practice/ui";
import { KIND_LOOK } from "./look";
import { useRoom } from "./room";
import { useKept } from "./saved";
import { KeepButton, ToolCard } from "./tool";
import type { KeptTool, Kind } from "./types";

const KINDS: Kind[] = ["word", "phrase", "pattern", "structure"];
const TABS = [{ id: "all" as const, label: "All", icon: Bookmark }, ...KINDS.map((id) => ({ id, label: KIND_LOOK[id].many, icon: KIND_LOOK[id].icon }))];

/** The word bank: everything someone kept, with who they had it from. */
export function Kept() {
  const [, go] = useLocation();
  const kept = useKept();
  const [tab, setTab] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<KeptTool | null>(null);
  const { ask, halt } = useRoom();
  const wanted = useDeferredValue(search).trim().toLowerCase();
  const shown = kept.filter((k) => (tab === "all" || k.kind === tab) && (!wanted || `${k.name} ${k.meaning} ${k.from}`.toLowerCase().includes(wanted)));
  const used = kept.filter((k) => k.used).length;
  return (
    <div className="space-y-4">
      <header className="wr-hero p-6 md:p-10">
        <BackButton onClick={() => go("/writing")}>Writers’ Room</BackButton>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold leading-[0.95] tracking-tight md:text-7xl">Your word bank</h1>
            <p className="mt-4 max-w-xl text-lg font-semibold leading-snug">{kept.length ? `${kept.length} kept, ${used} used in your own writing. They're beside the page whenever you write.` : "Words, phrases, patterns and structures you keep from any piece wait here, and beside the page whenever you write."}</p>
          </div>
          {kept.length > 0 && <label className="wr-find bg-white! text-[#0D0D0D]"><Search className="h-5 w-5 shrink-0" aria-hidden="true" /><input type="search" aria-label="Search your word bank" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>}
        </div>
      </header>
      {kept.length === 0 ? <button type="button" className="ar-enter" onClick={() => go("/writing")}>Find a brief</button> : (
        <>
          <Tabs label="Kind" tabs={TABS} value={tab} onChange={setTab} hue={tab === "all" ? "#FFFFFF" : KIND_LOOK[tab].hue} />
          <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {shown.length === 0 && <p className="py-12 text-center text-lg font-semibold text-muted-foreground">{wanted ? `Nothing matches “${search}”.` : `No ${KIND_LOOK[tab as Kind]?.many.toLowerCase()} kept yet.`}</p>}
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((k) => (
                <li key={k.id} className="wr-card" style={{ "--hue": KIND_LOOK[k.kind].hue } as CSSProperties}>
                  <button type="button" onClick={() => setOpen(k)}>
                    <span className="text-sm font-bold text-[var(--hue)]">{KIND_LOOK[k.kind].one}{k.used > 0 && <span className="text-muted-foreground"> · used {k.used === 1 ? "once" : `${k.used} times`}</span>}</span>
                    <b>{k.name}</b>
                    <span className="leading-snug text-muted-foreground">{k.meaning}</span>
                    <span className="mt-auto pt-3 text-sm text-muted-foreground">{k.from}</span>
                  </button>
                  <KeepButton tool={k} from={k.from} />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {open && <ToolCard tool={open} from={open.from} ask={ask} onClose={() => setOpen(null)} />}
      {halt}
    </div>
  );
}
