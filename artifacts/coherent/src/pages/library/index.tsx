import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useMutation } from "@tanstack/react-query";
import { Archive, ArrowRight, ChevronDown, LayoutGrid, List, Pencil, Plus, Search, X } from "lucide-react";
import { useLocation } from "wouter";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Cover, Spine } from "./book";
import { BookCard, type CardAction } from "./card";
import { TYPES, TYPE_OPTIONS, byGroup, coverHue, send, timeAgo, useArchived, useLibraryRefresh, useResourceAction, useResources, useShelves, useStats, type Resource, type ResourceType, type Shelf } from "./data";
import { AddResource, AddShelf, DeleteResource, EditResource, MoveResource, RenameShelf } from "./forms";
import { Reader } from "./reader";
import { Reading } from "./reading";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "./library.css";

const LOOSE: Shelf = { id: 0, name: "No shelf", slug: "", groupName: "", icon: "📄", isDefault: false };

type Dialog =
  | { kind: "add" } | { kind: "shelf" } | { kind: "rename"; shelf: Shelf }
  | { kind: "card" | "edit" | "delete" | "move"; id: number };

/** Picks one shelf out of all of them, grouped the way they are in the library. */
function ShelfPicker({ shelves, counts, value, onChange, onRename, onAdd }: {
  shelves: Shelf[]; counts: Map<number, number>; value: number | null; onChange: (id: number | null) => void; onRename: (shelf: Shelf) => void; onAdd: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const wanted = find.trim().toLowerCase();
  const listed = byGroup(wanted ? shelves.filter((s) => `${s.name} ${s.groupName}`.toLowerCase().includes(wanted)) : shelves);
  const current = shelves.find((s) => s.id === value);
  const pick = (id: number | null) => { onChange(id); setOpen(false); setFind(""); };
  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); setFind(""); }}>
      <PopoverTrigger className="lb-chip justify-between bg-card data-[state=open]:bg-muted">
        <span className="truncate">{current ? `${current.icon} ${current.name}` : "All shelves"}</span>
        <ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform duration-300", open && "rotate-180")} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="start" sideOffset={8} collisionPadding={12}
        // A phone would open its keyboard over the list.
        onOpenAutoFocus={(e) => { if (window.matchMedia("(pointer: coarse)").matches) e.preventDefault(); }}
        className="max-h-[min(34rem,70dvh)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl border-0 bg-white p-2 text-[#0D0D0D]"
      >
        <input type="search" aria-label="Find a shelf" placeholder="Find a shelf" value={find} onChange={(e) => setFind(e.target.value)} className="ar-field mb-1" />
        <button type="button" aria-pressed={value === null} onClick={() => pick(null)} className="lb-row">All shelves</button>
        {!listed.length && <p className="px-4 py-3 font-semibold">No shelf has that name.</p>}
        {listed.map(([group, list]) => (
          <section key={group} className="mt-3">
            <h3 className="px-4 pb-1 text-[15px] font-semibold text-black/65">{group}</h3>
            {list.map((s) => (
              <div key={s.id} className="flex items-center">
                <button type="button" aria-pressed={value === s.id} onClick={() => pick(s.id)} className="lb-row flex-1">
                  <span aria-hidden="true">{s.icon}</span><span className="min-w-0 flex-1">{s.name}</span><span className="tabular-nums">{counts.get(s.id) || ""}</span>
                </button>
                <button type="button" onClick={() => { setOpen(false); onRename(s); }} aria-label={`Rename ${s.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.07]"><Pencil className="h-4 w-4" /></button>
              </div>
            ))}
          </section>
        ))}
        <button type="button" onClick={() => { setOpen(false); onAdd(); }} className="lb-row mt-3 bg-[#0D0D0D]! text-white"><Plus className="h-5 w-5" aria-hidden="true" /> New shelf</button>
      </PopoverContent>
    </Popover>
  );
}

const SIGNS = ["#5AA2FF", "#B98CFF", "#FF6A4A", "#FFC72C", "#4ADE80", "#35D4EE", "#FF7AB8", "#FF8A3D"];

/** The signs that hang over each section of the library. Picking one keeps you in that section. */
function Sections({ shelves, counts, value, onChange }: { shelves: Shelf[]; counts: Map<number, number>; value: string | null; onChange: (group: string | null) => void }) {
  return (
    <ul className="lb-signs" aria-label="Sections">
      {byGroup(shelves).map(([group, list], i) => {
        const books = list.reduce((n, s) => n + (counts.get(s.id) ?? 0), 0);
        return (
          <li key={group} className="ar-rise" style={{ "--i": i } as CSSProperties}>
            <button type="button" aria-pressed={value === group} onClick={() => onChange(value === group ? null : group)} className="lb-sign" style={{ "--hue": SIGNS[i % SIGNS.length] } as CSSProperties}>
              <span className="text-lg font-bold leading-tight tracking-tight md:text-xl">{group}</span>
              <span className="flex flex-wrap gap-x-3 font-semibold tabular-nums">
                <span>{list.length} {list.length === 1 ? "shelf" : "shelves"}</span><span>{books} {books === 1 ? "book" : "books"}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ShelfRow({ shelf, books, onOpen }: { shelf: Shelf; books: Resource[]; onOpen: (r: Resource) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="lb-shelf-row">
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group flex min-h-11 items-center gap-3 rounded-xl pr-3 text-left">
          <span className="text-2xl" aria-hidden="true">{shelf.icon}</span>
          <span className="text-2xl font-bold tracking-tight">{shelf.name}</span>
          <span className="text-lg font-semibold text-white/70 tabular-nums">{books.length}</span>
          <ChevronDown className={cn("h-5 w-5 transition-transform duration-300", !open && "-rotate-90")} aria-hidden="true" />
        </button>
      </h3>
      {open && <ul className="lb-shelf">{books.map((r, i) => <li key={r.id}><Spine resource={r} index={i} onOpen={() => onOpen(r)} /></li>)}</ul>}
    </section>
  );
}

function BookList({ books, shelfName, onCard, onRead }: { books: Resource[]; shelfName: (id: number | null) => string; onCard: (r: Resource) => void; onRead: (r: Resource) => void }) {
  return (
    <ul className="space-y-2">
      {books.map((r) => {
        const { icon: Icon } = TYPES[r.type];
        return (
          <li key={r.id} className="lb-item" style={{ "--hue": coverHue(r.id) } as CSSProperties}>
            <button type="button" onClick={() => onCard(r)} className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl p-3 text-left">
              <span className="lb-item-icon"><Icon className="h-6 w-6" aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-lg font-bold leading-tight">{r.title}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-3 text-[15px] font-medium opacity-80">
                  {r.source && <span>{r.source}</span>}
                  <span>{shelfName(r.categoryId)}</span>
                  {r.progressStatus !== "not_started" && <span className="font-bold">{r.progressStatus === "completed" ? "Finished" : "In progress"}</span>}
                  {r.minedCount > 0 && <span>{r.minedCount} mined</span>}
                  {r.transcript && <span>Transcript</span>}
                </span>
              </span>
            </button>
            {!r.isArchived && <button type="button" onClick={() => onRead(r)} className="lb-open" aria-label={`Open ${r.title}`}><span className="hidden sm:inline">Open</span><ArrowRight className="h-5 w-5" aria-hidden="true" /></button>}
          </li>
        );
      })}
    </ul>
  );
}

function Nothing({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="py-14 text-center"><p className="text-2xl font-bold tracking-tight">{title}</p>{children && <div className="mt-4 flex justify-center">{children}</div>}</div>;
}

export default function Library() {
  const [, navigate] = useLocation();
  const refresh = useLibraryRefresh();
  const act = useResourceAction();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ResourceType | "all">("all");
  const [shelfId, setShelfId] = useState<number | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [view, setView] = useState<"shelf" | "list">("shelf");
  const [archive, setArchive] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [reading, setReading] = useState<Resource | null>(null);

  const { data: shelves = [] } = useShelves();
  const { data: resources = [], isLoading } = useResources();
  const { data: archived = [], isLoading: archiveLoading } = useArchived(archive);
  const { data: stats } = useStats();

  const study = useMutation({
    mutationFn: (id: number) => send<{ sessionId: number }>("POST", `resources/${id}/study`),
    onSuccess: ({ sessionId }) => { void refresh(); navigate(`/observatory/${sessionId}`); },
  });

  const search = useDeferredValue(query.trim().toLowerCase());
  const { found, onShelf, counts } = useMemo(() => {
    const matches = resources.filter((r) => (type === "all" || r.type === type)
      && (!search || [r.title, r.source, r.description, ...r.tags].some((t) => t.toLowerCase().includes(search))));
    const counts = new Map<number, number>();
    const onShelf = new Map<number, Resource[]>();
    // Books stay put on a shelf, newest first, however often they are opened.
    for (const r of [...matches].sort((a, b) => b.id - a.id)) {
      const key = shelves.some((s) => s.id === r.categoryId) ? r.categoryId! : LOOSE.id;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      onShelf.set(key, [...(onShelf.get(key) ?? []), r]);
    }
    const inGroup = new Set(shelves.filter((s) => s.groupName === group).map((s) => s.id));
    const found = shelfId !== null ? matches.filter((r) => r.categoryId === shelfId)
      : group ? matches.filter((r) => r.categoryId !== null && inGroup.has(r.categoryId))
        : matches;
    return { counts, onShelf, found };
  }, [resources, shelves, search, type, shelfId, group]);

  const shelfName = (id: number | null) => shelves.find((s) => s.id === id)?.name ?? LOOSE.name;
  const card = (r: Resource) => setDialog({ kind: "card", id: r.id });
  const close = () => setDialog(null);
  const picked = dialog && "id" in dialog ? [...resources, ...archived].find((r) => r.id === dialog.id) : undefined;

  /** Opening a book marks it as started, and moves it to the front of what you're reading. */
  const read = (r: Resource) => {
    setDialog(null);
    setReading(r);
    act.mutate({ id: r.id, body: { progressStatus: r.progressStatus === "not_started" ? "in_progress" : r.progressStatus } });
  };
  // The book in the address, when you came here to carry on with one.
  const linked = useRef(Number(new URLSearchParams(window.location.search).get("open")));
  useEffect(() => {
    const book = resources.find((r) => r.id === linked.current);
    if (!book) return;
    linked.current = 0;
    read(book);
  });
  const onAction = (r: Resource, action: CardAction) => {
    if (action === "edit" || action === "move" || action === "delete") return setDialog({ kind: action, id: r.id });
    act.mutate({ id: r.id, action });
    close();
  };
  const clear = () => { setQuery(""); setType("all"); setShelfId(null); setGroup(null); };

  const rows = (list: Shelf[]) => list.filter((s) => (shelfId !== null ? s.id === shelfId : !group || s.groupName === group) && onShelf.has(s.id));

  return (
    <div className="pb-12">
      <div className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#2DD4BF]">
        <div className="grid gap-6 p-6 pb-0 md:p-10 md:pb-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] xl:gap-10">
          <header className="flex min-w-0 flex-col xl:pb-10" style={{ containerType: "inline-size" } as CSSProperties}>
            <h1 className="lb-title font-bold">Library</h1>
            <p className="mt-5 max-w-md text-lg font-semibold leading-snug text-pretty">Books, talks and articles to learn from. Read, highlight, and mine them for language you can use.</p>
            {stats && (
              <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-lg font-bold tabular-nums">
                <span>{stats.total} to learn from</span><span>{stats.inProgress} in progress</span><span>{stats.completed} finished</span>
              </p>
            )}
            <div className="mt-auto flex max-w-176 gap-2 pt-7">
              <label className="lb-search">
                <Search className="h-6 w-6 shrink-0" aria-hidden="true" />
                <input type="search" aria-label="Search the library" placeholder="Title, author or topic" value={query} onChange={(e) => { setQuery(e.target.value); setArchive(false); }} />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear the search" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>}
              </label>
              <button type="button" onClick={() => setDialog({ kind: "add" })} aria-label="Add" className="ar-enter lb-add"><Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" /> <span>Add</span></button>
            </div>
          </header>
          <Reading className="mx-auto w-full max-w-md self-end xl:max-w-none" />
        </div>
      </div>

      {!archive && !search && !!stats?.recentlyStudied.length && (
        <section className="mt-10">
          <h2 className="px-2 text-3xl font-bold tracking-tight">Pick up where you left off</h2>
          <ul className="mt-4 grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
            {stats.recentlyStudied.map((r, i) => (
              <li key={r.id} className="ar-rise" style={{ "--i": i } as CSSProperties}>
                <button type="button" onClick={() => read(r)} className="lb-front">
                  <Cover resource={r} className="h-full"><span className="mt-1 text-[15px] font-semibold">{r.lastStudiedAt && timeAgo(r.lastStudiedAt)}</span></Cover>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-2">
        {archive ? (
          <>
            <h2 className="flex-1 px-2 text-3xl font-bold tracking-tight">Archive <span className="tabular-nums text-white/70">{stats?.archived ?? ""}</span></h2>
            <button type="button" className="lb-chip bg-card" onClick={() => setArchive(false)}><X className="h-5 w-5" aria-hidden="true" /> Back to the shelves</button>
          </>
        ) : (
          <>
            <ShelfPicker shelves={shelves} counts={counts} value={shelfId} onChange={(id) => { setShelfId(id); setGroup(null); }} onRename={(shelf) => setDialog({ kind: "rename", shelf })} onAdd={() => setDialog({ kind: "shelf" })} />
            <div className="flex w-full rounded-full bg-card p-1 max-sm:[&>button]:flex-auto max-sm:[&>button]:px-2! sm:w-auto" role="group" aria-label="Kind of resource">
              <button type="button" className="wb-toggle" aria-pressed={type === "all"} onClick={() => setType("all")}>All</button>
              {TYPE_OPTIONS.map((t) => <button key={t.id} type="button" className="wb-toggle" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.label}</button>)}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="flex rounded-full bg-card p-1" role="group" aria-label="View">
                {([["shelf", LayoutGrid, "Shelves"], ["list", List, "List"]] as const).map(([id, Icon, label]) => (
                  <button key={id} type="button" className="wb-toggle px-3.5!" aria-pressed={view === id} aria-label={label} title={label} onClick={() => setView(id)}><Icon className="h-5 w-5" /></button>
                ))}
              </div>
              <button type="button" className="lb-chip bg-card" onClick={() => setArchive(true)}><Archive className="h-5 w-5" aria-hidden="true" /> Archive <span className="tabular-nums">{stats?.archived || ""}</span></button>
            </div>
          </>
        )}
      </div>

      {!archive && !isLoading && resources.length > 0 && (
        <Sections shelves={shelves} counts={counts} value={group} onChange={(next) => { setGroup(next); setShelfId(null); }} />
      )}

      <div className="mt-4 rounded-[2rem] bg-card p-5 md:p-8">
        {archive ? (
          archiveLoading ? <div className="h-40" aria-busy="true" />
            : archived.length === 0 ? <Nothing title="Nothing in the archive" />
              : <BookList books={archived} shelfName={shelfName} onCard={card} onRead={read} />
        ) : isLoading ? (
          <ul className="lb-shelf" aria-label="Loading the shelves">{Array.from({ length: 14 }, (_, i) => <li key={i}><span className="lb-ghost" style={{ "--h": `${11 + ((i * 7) % 5) * 0.6}rem`, "--i": i } as CSSProperties} /></li>)}</ul>
        ) : resources.length === 0 ? (
          <Nothing title="Your shelves are empty"><button type="button" className="ar-enter w-auto! px-8" onClick={() => setDialog({ kind: "add" })}>Add the first one</button></Nothing>
        ) : found.length === 0 ? (
          <Nothing title={search || type !== "all" ? "Nothing matches that" : "This shelf is empty"}><button type="button" className="lb-chip bg-muted" onClick={clear}>Show everything</button></Nothing>
        ) : view === "list" ? (
          <BookList books={found} shelfName={shelfName} onCard={card} onRead={read} />
        ) : (
          <div className="space-y-12">
            {[...byGroup(shelves), ["", [LOOSE]] as [string, Shelf[]]].map(([name, list]) => {
              const shown = rows(list);
              if (!shown.length) return null;
              return (
                <section key={name} className="space-y-7">
                  {name && shelfId === null && <h2 className="font-semibold text-white/75">{name}</h2>}
                  {shown.map((s) => <ShelfRow key={s.id} shelf={s} books={onShelf.get(s.id)!} onOpen={card} />)}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {dialog?.kind === "add" && <AddResource shelves={shelves} onClose={close} />}
      {dialog?.kind === "shelf" && <AddShelf onClose={close} />}
      {dialog?.kind === "rename" && <RenameShelf shelf={dialog.shelf} onClose={close} />}
      {picked && dialog?.kind === "card" && (
        <BookCard
          resource={picked} shelfName={shelfName(picked.categoryId)} onClose={close} onOpen={() => read(picked)}
          onStatus={(progressStatus) => act.mutate({ id: picked.id, body: { progressStatus } })} onAction={(a) => onAction(picked, a)}
        />
      )}
      {picked && dialog?.kind === "edit" && <EditResource resource={picked} shelves={shelves} onClose={close} />}
      {picked && dialog?.kind === "move" && <MoveResource resource={picked} shelves={shelves} onClose={close} />}
      {picked && dialog?.kind === "delete" && <DeleteResource resource={picked} onClose={close} onArchive={() => act.mutate({ id: picked.id, action: "archive" })} />}
      {reading && (
        <Reader
          resource={reading} shelfName={shelfName(reading.categoryId)} opening={study.isPending}
          onClose={() => { setReading(null); void refresh(); }} onStudy={() => study.mutate(reading.id)}
        />
      )}
    </div>
  );
}
