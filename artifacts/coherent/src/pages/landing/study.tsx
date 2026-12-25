import { useState } from "react";
import { cn } from "@/lib/utils";
import { FINDINGS, LABS, MODELS, PASSAGE, SHELVES } from "./content";
import { Choices, FeatureLink, SectionTitle } from "./ui";

function Dissector() {
  const [active, setActive] = useState(0);
  const { type, match, name, why } = FINDINGS[active];
  const start = PASSAGE.indexOf(match);
  return (
    <article className="mt-14 rounded-3xl bg-background p-6 text-foreground md:p-12">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
        <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Dissector: see what the words are doing.</h3>
        <p className="text-lg text-muted-foreground text-pretty">
          Paste text or a chat, drop in a link or a YouTube video, or upload a document or a recording. It pulls out six kinds of things you can reuse, and saves them all to your Vault in one go.
        </p>
      </div>
      <Choices
        label="What to look for"
        options={FINDINGS.map((f) => f.type)}
        active={active}
        onChange={setActive}
        on="bg-secondary text-background"
        off="bg-card text-muted-foreground hover:text-foreground"
        className="mt-10"
      />
      <div className="mt-6 grid gap-8 lg:grid-cols-[3fr_2fr] lg:gap-16">
        <p className="text-2xl font-semibold leading-snug tracking-tight text-muted-foreground text-pretty md:text-4xl md:leading-snug">
          {PASSAGE.slice(0, start)}
          <mark className="box-decoration-clone rounded bg-secondary px-1 text-background">{match}</mark>
          {PASSAGE.slice(start + match.length)}
        </p>
        <div className="border-t border-border pt-5 lg:min-h-52" aria-live="polite">
          <p className="font-semibold text-secondary">{type}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-balance">{name}</p>
          <p className="mt-3 text-muted-foreground text-pretty">{why}</p>
          <p className="mt-6"><FeatureLink href="/dissector">Dissect something</FeatureLink></p>
        </div>
      </div>
    </article>
  );
}

function Observatory() {
  const [active, setActive] = useState(0);
  const lab = LABS[active];
  return (
    <article className="mt-20 md:mt-28">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
        <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Observatory: stay with one sentence until it's yours.</h3>
        <div className="space-y-4 text-lg font-medium text-pretty">
          <p>Open a video, a recording, a PDF or a text. Pause it, take notes tied to the moment, and switch between layers that show its patterns, phrases, structure and tone.</p>
          <p>Then highlight a sentence and take it into any of ten labs. Each one trains a different way of thinking.</p>
        </div>
      </div>
      <div className="mt-10 grid overflow-hidden rounded-3xl bg-background text-foreground lg:grid-cols-[2fr_3fr]">
        <ul className="grid grid-cols-2 border-b border-border p-3 lg:border-b-0 lg:border-r lg:p-5">
          {LABS.map(({ name }, i) => (
            <li key={name}>
              <button
                onClick={() => setActive(i)}
                aria-pressed={active === i}
                className={cn(
                  "min-h-12 w-full rounded-xl px-4 text-left text-xl font-bold tracking-tight transition-colors duration-200 lg:min-h-16 lg:text-2xl",
                  active === i ? "bg-primary text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col p-6 md:p-10" aria-live="polite">
          <p className="text-muted-foreground">
            Working on: <span className="font-semibold text-foreground">“We are short of the nerve to pick one.”</span>
          </p>
          <p className="mt-8 text-2xl font-bold leading-snug tracking-tight text-balance md:min-h-[4.2em] md:text-3xl md:leading-snug">{lab.ask}</p>
          <p className="mt-6 text-lg text-muted-foreground text-pretty md:min-h-[3.2em]">{lab.does}</p>
          <div className="mt-auto pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
              <p className="text-muted-foreground">Trains <span className="font-bold text-secondary">{lab.trains.toLowerCase()}</span></p>
              <FeatureLink href="/observatory">Start a study session</FeatureLink>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function Library() {
  return (
    <article className="mt-20 grid gap-10 md:mt-28 lg:grid-cols-[2fr_3fr] lg:gap-20">
      <div>
        <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Library: everything you mean to learn from, on a shelf.</h3>
        <p className="mt-5 text-lg font-medium text-pretty">
          790 books are already in, on 60 shelves. Add your own videos, audio, PDFs, articles and links, with notes and highlights. Everything remembers your progress, and any of it opens as a study session.
        </p>
        <p className="mt-6"><FeatureLink href="/library">Open the Library</FeatureLink></p>
      </div>
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {SHELVES.map(({ group, names }) => (
          <div key={group} className="border-t-2 border-background pt-3">
            <h4 className="font-bold">{group}</h4>
            <p className="mt-2 text-lg font-medium leading-relaxed text-pretty opacity-80">{names.join(", ")}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

function Models() {
  return (
    <article className="mt-20 md:mt-28">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
        <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Models: great communicators from 100 countries.</h3>
        <div className="space-y-4 text-lg font-medium text-pretty">
          <p>Each profile breaks a style into its strengths, its tone and three patterns, with a formula, examples and an exercise.</p>
          <p>Compare your own writing with theirs, talk with an AI partner that uses their style, shadow a video while you record yourself, or build a model of someone you admire.</p>
        </div>
      </div>
      <dl className="mt-10 border-t-2 border-background">
        {MODELS.map(({ field, names }) => (
          <div key={field} className="grid gap-1 border-b border-background/20 py-4 md:grid-cols-[140px_1fr] md:items-baseline md:gap-6">
            <dt className="font-bold">{field}</dt>
            <dd className="text-xl font-bold leading-snug tracking-tight text-pretty md:text-2xl">{names.join(", ")}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6"><FeatureLink href="/models">Meet the models</FeatureLink></p>
    </article>
  );
}

export function Study() {
  return (
    <section id="study" className="scroll-mt-16 bg-white px-5 py-20 text-background md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="You already know good communication when you hear it. This is where you find out how it was done.">
          Learn it from people who do it well.
        </SectionTitle>
        <Dissector />
        <Observatory />
        <Library />
        <Models />
      </div>
    </section>
  );
}
