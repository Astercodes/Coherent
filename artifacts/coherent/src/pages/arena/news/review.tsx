import { Check, CircleHelp, X } from "lucide-react";
import type { NewsReview, Source } from "./types";

const VERDICTS = {
  backed: { label: "Backed up", color: "#22C55E", icon: Check },
  unsupported: { label: "Not in the reports", color: "#FFC72C", icon: CircleHelp },
  wrong: { label: "Not right", color: "#FF6B4E", icon: X },
};

/** What you said about the news, held against what was reported. */
export function FactCheck({ claims, missed, sources = [] }: NonNullable<NewsReview["news"]> & { sources?: Source[] }) {
  return (
    <>
      {claims.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Your facts</h2>
          <p className="mt-1 text-muted-foreground">What you said about the news, checked against the reports.</p>
          <ul className="mt-4 divide-y divide-border">
            {claims.map(({ said, verdict, note }) => {
              const { label, color, icon: Icon } = VERDICTS[verdict];
              return (
                <li key={said} className="grid gap-x-10 gap-y-3 py-5 md:grid-cols-[3fr_2fr]">
                  <p className="text-lg font-bold leading-snug">“{said}”</p>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold text-[#0D0D0D]" style={{ background: color }}><Icon className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {label}</span>
                    {note && <p className="mt-2 leading-snug text-muted-foreground">{note}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {missed.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">What you left out</h2>
          <ul className="mt-4 divide-y divide-border">{missed.map((m) => <li key={m} className="py-4 text-lg font-semibold leading-snug text-pretty">{m}</li>)}</ul>
        </section>
      )}
      {sources.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Read the reports</h2>
          <ul className="mt-3 divide-y divide-border">
            {sources.map(({ url, title, site }) => (
              <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 flex-wrap items-baseline gap-x-3 py-3 leading-snug transition-colors hover:text-[#59F0A7]"><span className="font-semibold underline decoration-1 underline-offset-4">{title || site}</span> <span className="text-sm text-muted-foreground">{site}</span></a></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
