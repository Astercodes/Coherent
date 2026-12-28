import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, ChevronRight, Loader2, MessageCircleQuestion, PencilLine, Swords } from "lucide-react";
import { Person, restingFace } from "@/components/practice/person";
import { BackButton } from "@/components/practice/ui";
import type { SubScenario } from "../data";
import { Ask } from "./ask";
import { Failed, Reading, Sources } from "./parts";
import type { Connection, EventRef } from "./types";
import { inWords, placeName, sayDate, sayDay, useFacts, useWider, type News } from "./use-news";

const Section = ({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-3xl bg-card p-5 md:p-8 ${className}`}>
    <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
    {children}
  </section>
);

// ─── What it's tied to ────────────────────────────────────────────────────────

const KINDS: { kind: Connection["kind"]; title: string; color: string }[] = [
  { kind: "cause", title: "Led to this", color: "#FF8A3D" },
  { kind: "result", title: "Followed from this", color: "#59F0A7" },
  { kind: "related", title: "Happening alongside", color: "#6CD4FF" },
  { kind: "echo", title: "Seen before", color: "#C39BFF" },
];

/** The other events around this one. Each opens in the same detail. */
function Connections({ connections, onOpen }: { connections: Connection[]; onOpen: (c: Connection) => void }) {
  if (!connections.length) return null;
  return (
    <Section title="What it's tied to">
      <p className="mt-1 text-muted-foreground">Open any of these for the same detail, and follow the thread.</p>
      <div className="mt-6 grid gap-x-8 gap-y-8 lg:grid-cols-2">
        {KINDS.map(({ kind, title, color }) => {
          const of = connections.filter((c) => c.kind === kind);
          if (!of.length) return null;
          return (
            <div key={kind} className="nw-branch" style={{ "--branch": color } as CSSProperties}>
              <h3 className="text-lg font-bold" style={{ color }}>{title}</h3>
              <ul className="mt-3 space-y-3">
                {of.map((c) => (
                  <li key={c.title} className="nw-tie">
                    <button type="button" onClick={() => onOpen(c)} className="group w-full rounded-2xl bg-muted p-4 text-left transition-colors hover:bg-[var(--branch)] hover:text-[#0D0D0D] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-white">
                      {c.date && <span className="block text-sm font-semibold opacity-75">{sayDate(c.date)}</span>}
                      <span className="mt-0.5 flex items-start justify-between gap-3 text-lg font-bold leading-snug">{c.title} <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                      {c.how && <span className="mt-1.5 block text-[15px] leading-snug opacity-85">{c.how}</span>}
                    </button>
                    <Sources sources={c.sources} className="mt-1 px-4" />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ─── Ways to argue it out ─────────────────────────────────────────────────────

function Formats({ formats, waiting, onArgue, onOwn }: { formats: SubScenario[]; waiting: boolean; onArgue: (format: SubScenario) => void; onOwn: () => void }) {
  return (
    <section id="argue" className="scroll-mt-6 pt-4">
      <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Argue it out</h2>
      <p className="mt-1 max-w-2xl text-muted-foreground text-pretty">{waiting ? "The doors open as soon as the facts are in." : "Everyone in the room has read this page. Talk to them out loud, and get scored on your facts and your reasoning."}</p>
      <ul className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {formats.map((f) => (
          <li key={f.id}>
            <button type="button" disabled={waiting} onClick={() => onArgue(f)} className="ar-scene group flex h-full w-full flex-col rounded-3xl bg-card p-5 text-left disabled:opacity-60">
              <span className="flex w-full items-start justify-between gap-3">
                <span className="text-xl font-bold leading-tight">{f.label}</span>
                <span className="flex shrink-0 -space-x-2" aria-hidden="true">{f.participants.map((p, i) => <Person key={p.id} color={p.color} index={i} emotion={restingFace(p.personality)} className="h-9 w-9" />)}</span>
              </span>
              <span className="mt-2 text-[15px] leading-snug text-muted-foreground text-pretty">{f.description}</span>
            </button>
          </li>
        ))}
        <li className="md:col-span-2 xl:col-span-3">
          <button type="button" disabled={waiting} onClick={onOwn} className="flex min-h-20 w-full items-center gap-4 rounded-3xl bg-[var(--hue)] p-5 text-left text-[#0D0D0D] transition-colors hover:bg-white disabled:opacity-60">
            <PencilLine className="h-7 w-7 shrink-0" aria-hidden="true" /><span className="text-xl font-bold leading-tight">Somewhere else? Describe who's in the room</span>
          </button>
        </li>
      </ul>
    </section>
  );
}

// ─── The event ────────────────────────────────────────────────────────────────

export function NewsEvent({ event, news, formats, onArgue, onOwn }: {
  event: EventRef; news: News; formats: SubScenario[];
  /** `briefing` is what's on this page, in words. */
  onArgue: (format: SubScenario, event: EventRef, briefing: string) => void;
  onOwn: (event: EventRef, briefing: string) => void;
}) {
  const { trail, format } = news;
  const facts = useFacts(event);
  const wider = useWider(event);
  const f = facts.data;
  const w = wider.data;
  const known = inWords(f, w);
  const waiting = facts.isLoading || wider.isLoading || !known;
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const start = "inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-lg font-bold transition-colors disabled:opacity-60";
  // The year tells an old event apart from this one.
  const follow = (c: Connection) => news.openEvent({ title: c.date && c.date.slice(0, 4) !== event.day.slice(0, 4) && !c.title.includes(c.date.slice(0, 4)) ? `${c.title} (${c.date.slice(0, 4)})` : c.title, day: event.day });

  return (
    <div className="space-y-4">
      <header className="ar-flood rounded-[2rem] p-6 text-[#0D0D0D] md:p-10">
        <BackButton onClick={news.back}>{trail.length > 1 ? "Back" : "All the news"}</BackButton>
        {trail.length > 1 && (
          <nav aria-label="The events you followed" className="mt-4 flex flex-wrap items-center gap-x-1 text-sm font-semibold">
            {trail.slice(0, -1).map((e, i) => (
              <span key={e.title} className="inline-flex max-w-full items-center gap-1"><button type="button" onClick={() => news.setTrail(trail.slice(0, i + 1))} className="min-h-9 max-w-64 truncate underline-offset-4 hover:underline">{e.title}</button><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></span>
            ))}
          </nav>
        )}
        <p className="mt-6 font-semibold md:mt-10">{[event.place && placeName(event.place), `As of ${sayDay(event.day, { day: "numeric", month: "long" }).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`].filter(Boolean).join(" · ")}</p>
        <h1 className="mt-2 max-w-5xl text-4xl font-bold leading-[0.98] tracking-tight text-balance md:text-6xl">{event.title}</h1>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button type="button" disabled={Boolean(format) && waiting} onClick={() => (format ? onArgue(format, event, known) : jump("argue"))} className={`${start} bg-[#0D0D0D] text-white hover:bg-[#333]`}>
            {format && waiting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Swords className="h-5 w-5" aria-hidden="true" />} {format ? (waiting ? "Getting the facts…" : `Take it to ${format.label}`) : "Argue it out"}
          </button>
          <button type="button" onClick={() => jump("ask")} className={`${start} bg-white hover:bg-[#0D0D0D] hover:text-white`}><MessageCircleQuestion className="h-5 w-5" aria-hidden="true" /> Ask a question</button>
        </div>
      </header>

      {facts.isError ? <Failed error={facts.error} onRetry={() => void facts.refetch()} /> : !f ? <Reading queued={facts.failureCount > 0} lines={6} /> : !f.happened.length ? (
        <Failed onRetry={() => void facts.refetch()}>No reports of this event turned up. Try again, or ask about it below.</Failed>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Section title="What happened">
            <div className="mt-4 space-y-5">
              {f.happened.map((p, i) => <div key={i}><p className="text-lg leading-relaxed text-pretty">{p.text}</p><Sources sources={p.sources} className="mt-1" /></div>)}
            </div>
            {f.background && <><h3 className="mt-8 text-xl font-bold">The background</h3><p className="mt-2 text-lg leading-relaxed text-pretty">{f.background}</p></>}
          </Section>
          <div className="space-y-4">
            {f.numbers.length > 0 && (
              <Section title="In numbers">
                <dl className="mt-4 divide-y divide-border">
                  {f.numbers.map((n) => <div key={n.figure + n.what} className="py-3.5"><dt className="text-3xl font-bold leading-tight tracking-tight text-[#59F0A7]">{n.figure}</dt><dd className="mt-0.5 leading-snug">{n.what}</dd></div>)}
                </dl>
              </Section>
            )}
            {f.people.length > 0 && (
              <Section title="Who's who">
                <dl className="mt-4 divide-y divide-border">
                  {f.people.map((p) => <div key={p.name} className="py-3.5"><dt className="text-lg font-bold leading-tight">{p.name}</dt><dd className="mt-0.5 leading-snug text-muted-foreground">{p.who}</dd></div>)}
                </dl>
              </Section>
            )}
          </div>
          {f.timeline.length > 0 && (
            <Section title="How it unfolded" className="xl:col-span-2">
              <ol className="nw-time mt-6">
                {f.timeline.map((t, i) => <li key={i}><p className="font-bold text-[#59F0A7]">{t.when}</p><p className="mt-1 leading-snug text-pretty">{t.what}</p></li>)}
              </ol>
            </Section>
          )}
        </div>
      )}

      {wider.isError ? <Failed onRetry={() => void wider.refetch()}>The wider picture couldn't be fetched.</Failed> : !w ? (f && <Reading queued={wider.failureCount > 0} label="Now the wider picture: who thinks what, and what it's tied to…" />) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {w.sides.length > 0 && (
              <Section title="How each side sees it">
                <dl className="mt-4 divide-y divide-border">
                  {w.sides.map((s) => <div key={s.who} className="py-4"><dt className="text-lg font-bold leading-tight">{s.who}</dt><dd className="mt-1 leading-relaxed text-pretty">{s.view}</dd></div>)}
                </dl>
              </Section>
            )}
            {(w.matters || w.effects.length > 0) && (
              <Section title="Why it matters">
                {w.matters && <p className="mt-4 text-lg leading-relaxed text-pretty">{w.matters}</p>}
                {w.effects.length > 0 && (
                  <dl className="mt-4 divide-y divide-border">
                    {w.effects.map((e) => <div key={e.on} className="py-3.5"><dt className="text-lg font-bold leading-tight">{e.on}</dt><dd className="mt-0.5 leading-snug text-muted-foreground">{e.how}</dd></div>)}
                  </dl>
                )}
              </Section>
            )}
          </div>
          <Connections connections={w.connections} onOpen={follow} />
        </>
      )}

      {((w?.next.length ?? 0) > 0 || (f?.unsure.length ?? 0) > 0) && (
        <div className="grid gap-4 xl:grid-cols-2">
          {w && w.next.length > 0 && <Section title="What to watch next"><dl className="mt-4 divide-y divide-border">{w.next.map((n) => <div key={n.what} className="py-3.5"><dt className="font-bold leading-snug">{n.what}</dt><dd className="mt-0.5 text-muted-foreground">{n.when}</dd></div>)}</dl></Section>}
          {f && f.unsure.length > 0 && <Section title="What isn't certain"><ul className="mt-4 divide-y divide-border">{f.unsure.map((u) => <li key={u} className="py-3.5 leading-snug text-pretty">{u}</li>)}</ul></Section>}
        </div>
      )}

      <Ask key={event.title} title="Ask about this" subject={event.title} known={known} ideas={w?.questions ?? []} />
      <Formats formats={formats} waiting={waiting} onArgue={(sub) => onArgue(sub, event, known)} onOwn={() => onOwn(event, known)} />
      <p className="px-1 pt-2 text-sm text-muted-foreground">Written by AI from the reports it links to. Open them before you rely on something.</p>
    </div>
  );
}
