import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import { Link, useSearchParams } from "wouter";
import { Confirm } from "@/components/practice/confirm";
import { Person } from "@/components/practice/person";
import { readStored, store } from "@/lib/stored";
import { apiFetch, postJson } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AddModel } from "./add";
import { CountryFilter, countryName, flag } from "./countries";
import { gallery, modelsKey, useModels, type Match, type Model } from "./data";
import { Canvas, Copying, Wire } from "./gallery";
import { ROOMS, patterns, portrait, roomHue, toneFace, type Room } from "./look";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "./models.css";

const ROOMS_KEY = "coherent:model-categories";

/** How many hang on a wall before you ask for more. */
const FEW = 8;
const MANY = 24;
/** People with a detailed profile come first, and the rest are mixed so that a wall isn't all from one place. */
const mixed = (a: Model, b: Model) => Number(b.isCustom) - Number(a.isCustom) || Number(b.patternCount > 2) - Number(a.patternCount > 2) || ((a.id * 7919) % 2003) - ((b.id * 7919) % 2003);

function Piece({ model, onDelete, delay }: { model: Match; onDelete: () => void; delay: number }) {
  const tone = model.tone ?? undefined;
  return (
    <li className="md-piece ar-rise" style={{ "--i": Math.min(delay, 10) } as CSSProperties}>
      <Link href={`/models/${model.slug}`}>
        <span className="md-swing block">
          <Wire />
          <Canvas hue={roomHue(model.category)}><Person bust {...portrait(model)} emotion={toneFace(tone)} /></Canvas>
        </span>
        <span className="mt-4 block break-words text-xl font-bold leading-tight tracking-tight md:text-2xl">{model.name}</span>
        {model.country && <span className="mt-1 block font-bold leading-snug"><span aria-hidden="true">{flag(model.country)} </span>{countryName(model.country)}</span>}
        <span className="mt-1.5 line-clamp-3 font-medium leading-snug text-white/80">{model.matchReason || model.styleSummary}</span>
        <span className="mt-2 block text-[15px] font-bold" style={{ color: roomHue(model.category) }}>{[tone, patterns(model.patternCount), model.isCustom && "Yours"].filter(Boolean).join(", ")}</span>
      </Link>
      {model.isCustom && (
        <button type="button" onClick={onDelete} aria-label={`Delete ${model.name}`} className="absolute right-3 top-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#0D0D0D] text-white transition-colors hover:bg-white hover:text-[#0D0D0D]"><Trash2 className="h-5 w-5" /></button>
      )}
    </li>
  );
}

/** Names a new room. It lives in this browser, like the rooms before it. */
function NewRoom({ onAdd }: { onAdd: (label: string) => void }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const close = () => { setOpen(false); setLabel(""); };
  const submit = (e: FormEvent) => { e.preventDefault(); if (label.trim()) { onAdd(label.trim()); close(); } };
  if (!open) return <button type="button" className="md-room" onClick={() => setOpen(true)}><Plus className="h-4 w-4" aria-hidden="true" /> New room</button>;
  return (
    <form onSubmit={submit} className="flex min-h-11 items-center rounded-full bg-white pl-4 text-[#0D0D0D]">
      <input autoFocus aria-label="Name of the new room" placeholder="Name the room" value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") close(); }} className="w-32 bg-transparent font-bold outline-none placeholder:text-black/60" />
      <button type="submit" disabled={!label.trim()} className="min-h-11 px-3 font-bold disabled:opacity-50">Add</button>
      <button type="button" onClick={close} aria-label="Cancel" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/10"><X className="h-4 w-4" /></button>
    </form>
  );
}

export default function Models() {
  const client = useQueryClient();
  const { data: models = [], isLoading } = useModels();
  const [query, setQuery] = useState("");
  const [params, setParams] = useSearchParams();
  const room = params.get("room") ?? "all";
  const country = params.get("country") ?? "";
  const [shown, setShown] = useState(MANY);
  const filter = (next: { room?: string; country?: string }) => {
    setShown(MANY);
    setParams((now) => {
      for (const [key, value] of Object.entries(next)) { if (value && value !== "all") now.set(key, value); else now.delete(key); }
      return now;
    }, { replace: true });
  };
  const setRoom = (key: string) => filter({ room: key });
  useEffect(() => { gallery.search = params.size ? `?${params}` : ""; }, [params]);
  const [ownRooms, setOwnRooms] = useState<Room[]>(() => readStored<Room[]>(ROOMS_KEY, []));
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Model | null>(null);

  const match = useMutation({ mutationFn: async (q: string) => ((await (await postJson("/api/models/search", { query: q, country })).json()) as { results?: Match[] }).results ?? [] });
  const remove = useMutation({
    mutationFn: (m: Model) => apiFetch(`/api/models/${m.slug}`, { method: "DELETE" }),
    onSuccess: (_, m) => { client.setQueryData<Model[]>(modelsKey, (all) => all?.filter((x) => x.id !== m.id)); setDeleting(null); },
  });

  const rooms = useMemo(() => [...ROOMS, ...ownRooms], [ownRooms]);
  const saveRooms = (next: Room[]) => { setOwnRooms(next); store(ROOMS_KEY, next); };
  const addRoom = (label: string) => {
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (!key) return;
    if (!rooms.some((r) => r.key === key)) saveRooms([...ownRooms, { key, label, isUser: true }]);
    setRoom(key);
  };
  const removeRoom = (key: string) => { saveRooms(ownRooms.filter((r) => r.key !== key)); if (room === key) setRoom("all"); };

  const search = useDeferredValue(query.trim().toLowerCase());
  const matching = match.data || match.isPending;
  const walls = useMemo(() => {
    const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const words = plain(search);
    const fits = models.filter((m) => (!country || m.country === country) && (room === "all" || (room === "custom" ? m.isCustom : m.category === room))
      && (!words || plain(`${m.name} ${m.styleSummary} ${countryName(m.country)}`).includes(words))).sort(mixed);
    // One country, one room or a search is a single wall. Everyone is a wall for each room.
    if (country || search || room !== "all") return fits.length ? [{ key: "one", label: "", models: fits }] : [];
    const byRoom = new Map<string, Model[]>();
    for (const m of fits) byRoom.set(m.category, [...(byRoom.get(m.category) ?? []), m]);
    // A room you removed can still have people in it.
    const order = [...rooms, ...[...byRoom.keys()].filter((key) => !rooms.some((r) => r.key === key)).map((key) => ({ key, label: key.replace(/_/g, " ") }))];
    return order.filter((r) => byRoom.has(r.key)).map((r) => ({ ...r, models: byRoom.get(r.key)! }));
  }, [models, room, rooms, search, country]);
  const everywhere = useMemo(() => { const n = new Map<string, number>(); for (const m of models) n.set(m.country, (n.get(m.country) ?? 0) + 1); return n; }, [models]);
  const nearby = useMemo(() => (country ? models.filter((m) => m.country === country) : models), [models, country]);

  const find = (q: string) => { setQuery(q); if (q.trim().length >= 5) match.mutate(q.trim()); };
  const clear = () => { match.reset(); setQuery(""); };
  const count = (key: string) => nearby.filter((m) => (key === "custom" ? m.isCustom : m.category === key)).length;
  const here = rooms.find((r) => r.key === room);

  const chip = (key: string, label: string, n: number, hue: string) => (
    <button key={key} type="button" className="md-room" aria-pressed={room === key} onClick={() => setRoom(key)} style={{ "--hue": hue } as CSSProperties}>
      {label} {n > 0 && <span className="tabular-nums opacity-75">{n}</span>}
    </button>
  );
  const wall = (list: Match[]) => <ul className="md-wall">{list.map((m, i) => <Piece key={m.id} model={m} delay={i} onDelete={() => setDeleting(m)} />)}</ul>;
  const ghosts = <ul className="md-wall" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <li key={i} className="md-ghost" style={{ "--i": i } as CSSProperties} />)}</ul>;

  return (
    <div className="pb-12">
      <div className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#FF7AB8]">
        <div className="grid gap-8 p-6 pb-0 md:p-10 md:pb-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:gap-10">
          <header className="flex min-w-0 flex-col xl:pb-10" style={{ containerType: "inline-size" } as CSSProperties}>
            <h1 className="md-title font-bold">Models</h1>
            <p className="mt-5 max-w-md text-lg font-semibold leading-snug text-pretty">Study how great communicators do it, then copy them until it sounds like you.</p>
            {models.length > 0 && <p className="mb-7 mt-4 flex flex-wrap gap-x-5 text-lg font-bold tabular-nums"><span>{models.length.toLocaleString("en")} people</span><span>{[...everywhere.keys()].filter(Boolean).length} countries</span></p>}
            <form className="md-search" onSubmit={(e) => { e.preventDefault(); find(query); }}>
              <Search className="h-6 w-6 shrink-0" aria-hidden="true" />
              <input type="search" aria-label="Find someone by name or by what you need" placeholder="A name, or a skill" value={query} onChange={(e) => { setQuery(e.target.value); if (matching) match.reset(); }} />
              {query && <button type="button" onClick={clear} aria-label="Clear" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10"><X className="h-5 w-5" /></button>}
              <button type="submit" aria-label="Match me" disabled={match.isPending || query.trim().length < 5} className="md-match">
                {match.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-5 w-5" aria-hidden="true" />} <span>Match me</span>
              </button>
            </form>
          </header>
          <Copying className="mx-auto w-full max-w-md self-end xl:max-w-none" />
        </div>
      </div>

      {matching ? (
        <section className="mt-12" aria-busy={match.isPending}>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tight text-balance">{match.isPending ? "Walking the gallery for you…" : match.data?.length ? `For “${match.variables}”` : "Nobody fits that yet"}</h2>
            <button type="button" className="md-room" onClick={clear}><X className="h-4 w-4" aria-hidden="true" /> Back to everyone</button>
          </div>
          {match.isPending ? ghosts : wall(match.data ?? [])}
        </section>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
            <CountryFilter value={country} counts={everywhere} onChange={(code) => filter({ country: code, room: "all" })} />
            <button type="button" onClick={() => setAdding(true)} className="md-room min-h-13! bg-primary! text-[#0D0D0D] hover:bg-secondary!"><Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" /> Add someone</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Rooms">
            {chip("all", "Everyone", nearby.length, "#FFFFFF")}
            {ROOMS.filter((r) => !country || count(r.key) > 0 || room === r.key).map((r) => chip(r.key, r.label, count(r.key), roomHue(r.key)))}
            {ownRooms.map((r) => (
              <span key={r.key} className="flex items-center">
                {chip(r.key, r.label, count(r.key), roomHue(r.key))}
                <button type="button" onClick={() => removeRoom(r.key)} aria-label={`Remove the room ${r.label}`} className="flex h-11 w-9 items-center justify-center rounded-full text-white/75 hover:text-white"><X className="h-4 w-4" /></button>
              </span>
            ))}
            {chip("custom", "Mine", count("custom"), "#FFC72C")}
            <NewRoom onAdd={addRoom} />
          </div>

          <div className="mt-10 space-y-16">
            {isLoading ? ghosts : walls.length ? walls.map((r) => (
              <section key={r.key}>
                {r.label
                  ? <h2 className="mb-6 text-3xl font-bold capitalize tracking-tight">{r.label}</h2>
                  : <h2 className="mb-6 text-3xl font-bold tracking-tight text-balance">{[here?.label ?? (room === "custom" ? "Yours" : "Everyone"), country && `from ${countryName(country)}`].filter(Boolean).join(" ")}</h2>}
                {wall(r.models.slice(0, r.label ? FEW : shown))}
                {r.label && r.models.length > FEW && <button type="button" className="md-room mt-8" onClick={() => { setRoom(r.key); document.querySelector("main")?.scrollTo({ top: 0 }); }}>See all {r.models.length} in {r.label}</button>}
                {!r.label && r.models.length > shown && <button type="button" className="ar-enter mx-auto mt-10 w-auto! px-8" onClick={() => setShown((n) => n + MANY)}>Show more</button>}
              </section>
            )) : (
              <div className="py-14 text-center">
                <p className="text-2xl font-bold tracking-tight text-balance">{search ? "Nobody by that name" : room === "custom" ? "You haven't added anyone yet" : country ? `Nobody here from ${countryName(country)} yet` : `The ${here?.label ?? ""} room is empty`}</p>
                <button type="button" className={cn("ar-enter mx-auto mt-5 w-auto! px-8", search && "bg-muted! text-white!")} onClick={() => (search ? (clear(), filter({ country: "", room: "all" })) : setAdding(true))}>{search ? "Show everyone" : "Add the first one"}</button>
              </div>
            )}
          </div>
        </>
      )}

      {adding && <AddModel rooms={rooms} room={room === "all" || room === "custom" ? undefined : room} country={country} onClose={() => setAdding(false)} />}
      {deleting && (
        <Confirm title={`Take down ${deleting.name}?`} action="Delete" busy={remove.isPending} onConfirm={() => remove.mutate(deleting)} onClose={() => setDeleting(null)}>
          Their patterns and resources go too. This can't be undone.
        </Confirm>
      )}
    </div>
  );
}
