import { useState } from "react";
import { Link } from "wouter";
import { Rings } from "@/components/brand/rings";
import { ROOMS, SCENARIOS } from "./content";
import { Choices, FeatureLink, SectionTitle } from "./ui";

function Simulations() {
  return (
    <div className="mt-14 grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-20">
      <div>
        <h3 className="text-3xl font-bold tracking-tight">Simulations</h3>
        <p className="mt-3 text-lg text-muted-foreground text-pretty">
          100 one-to-one conversations. Choose who you're talking to, how formal it is and how hard they push. Type, or talk out loud.
        </p>
        <p className="mt-4 text-lg text-muted-foreground text-pretty">
          Afterwards you get a score for fluency, adaptability, engagement, patterns and vocabulary, with your own words quoted back and a better line to try.
        </p>
        <p className="mt-6"><FeatureLink href="/simulations">Browse all 100</FeatureLink></p>
      </div>
      <ul className="border-t border-border">
        {SCENARIOS.map(({ area, titles }) => (
          <li key={area} className="grid gap-1.5 border-b border-border py-4 md:grid-cols-[140px_1fr] md:items-baseline md:gap-6">
            <h4 className="font-semibold text-secondary">{area}</h4>
            <p className="flex flex-wrap gap-x-6 gap-y-1 text-lg font-semibold tracking-tight">
              {titles.map((title) => (
                <Link key={title} href={`/simulations?q=${encodeURIComponent(title)}`} className="rounded py-0.5 transition-colors duration-200 hover:text-primary">
                  {title}
                </Link>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Arena() {
  const [active, setActive] = useState(4);
  const room = ROOMS[active];
  return (
    <article className="relative mt-20 overflow-hidden rounded-3xl bg-primary p-6 text-background md:mt-28 md:p-12">
      <div className="bg-grid absolute inset-0" />
      <Rings className="absolute -bottom-40 -right-40 h-[520px] w-[520px] text-secondary" />
      <div className="relative">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
          <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Arena: walk into a room that won't go easy on you.</h3>
          <p className="text-lg font-medium text-pretty">
            Several people at once, each with a name, a job and an agenda. You talk to them out loud, and each answers in their own voice, reacts to how you're doing and lets you cut in. Bring your slides to a pitch, set how long you get, and investors cut in and ask about them. Chair a meeting to your own agenda, against the clock, and leave with minutes: what was decided, who does it and by when. Name any subject, from photosynthesis to contract law, and talk it through, teach it, sit an oral exam on it or defend your view. Sit down with two correspondents in World News for the day's stories from any country or industry, ask them anything, then argue it out in a crisis cabinet or on a TV panel. Come back each day for a mix of new topics from 12 fields, with old ones to recall before they fade. Pick from 65 rooms and 761 scenarios, or describe your own in any room and the AI builds it.
          </p>
        </div>
        <Choices
          label="Choose a room"
          options={ROOMS.map((r) => r.name)}
          active={active}
          onChange={setActive}
          on="bg-background text-foreground"
          off="bg-background/10 hover:bg-background/20"
          className="mt-10"
        />
        <div className="mt-6 grid gap-6 rounded-2xl bg-background p-6 text-foreground md:grid-cols-[1fr_auto] md:items-end md:p-8" aria-live="polite">
          <div>
            <p className="font-semibold text-secondary">{room.scene}</p>
            <p className="mt-2 max-w-2xl text-2xl font-bold leading-tight tracking-tight text-balance md:min-h-[2.5em] md:text-3xl">{room.text}</p>
          </div>
          <FeatureLink href="/arena">Enter the Arena</FeatureLink>
        </div>
      </div>
    </article>
  );
}

/** The same news from three invented writers. */
const TAKES = [
  { name: "Plain", text: "The bakery closes on Friday. Forty years, two ovens, one family.", take: "Pattern: three counts, falling" },
  { name: "Warm", text: "For forty years our street has woken to the smell of bread. On Saturday it will need an alarm clock.", take: "Pattern: a picture, then a turn" },
  { name: "Dry", text: "The bakery is closing, which is a pity, because it was the only thing on our street that rose before noon.", take: "Word: rose, meaning two things at once" },
];

function WritersRoom() {
  const [active, setActive] = useState(1);
  const take = TAKES[active];
  return (
    <article className="mt-4 rounded-3xl bg-[#4453F4] p-6 text-white md:p-12">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
        <h3 className="text-4xl font-bold leading-none tracking-tight md:text-5xl">Writers’ Room: learn to write from people who don't exist.</h3>
        <p className="text-lg font-medium text-pretty">
          Pick one of 480 briefs, from a difficult email to a sonnet, or describe your own. Three writers are made up for it, each with a style. One of them writes it, and you see how it's built: the structure, the patterns, the phrases and the words. Keep what you like in your word bank. Then write yours, part by part, on an open page or from memory, and get notes on your exact words, a score on six skills and your reader's honest reaction.
        </p>
      </div>
      <Choices label="Choose a writer" options={TAKES.map((t) => t.name)} active={active} onChange={setActive} on="bg-background text-foreground" off="bg-background/20 hover:bg-background/30" className="mt-10" />
      <div className="mt-6 grid gap-6 rounded-md bg-white p-6 text-background md:grid-cols-[1fr_auto] md:items-end md:p-8" aria-live="polite">
        <div>
          <p className="max-w-2xl text-2xl font-bold leading-snug tracking-tight text-pretty md:min-h-[4em] md:text-3xl md:leading-snug">{take.text}</p>
          <p className="mt-4 font-semibold text-background/70">{take.take}</p>
        </div>
        <FeatureLink href="/writing">Start writing</FeatureLink>
      </div>
    </article>
  );
}

export function Practice() {
  return (
    <section id="practice" className="scroll-mt-16 px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle>Which conversation is on your mind?</SectionTitle>
        <Simulations />
        <Arena />
        <WritersRoom />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col rounded-3xl bg-white p-6 text-background md:p-10">
            <h3 className="text-3xl font-bold tracking-tight">Scenario Search</h3>
            <p className="mt-3 text-lg font-medium text-pretty">Something is happening this week? Describe it, and get a plan with steps, a tone, words to use and patterns that fit.</p>
            <div className="mb-8 mt-8">
              <p className="rounded-2xl rounded-bl-md bg-background p-4 font-medium text-foreground">I need to settle a conflict between two teammates in a meeting.</p>
              <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold" aria-label="Suggested plan">
                {["Empathy", "Neutral framing", "Alignment", "Action step"].map((step) => (
                  <li key={step} className="rounded-full bg-secondary px-3.5 py-2">{step}</li>
                ))}
              </ol>
            </div>
            <p className="mt-auto"><FeatureLink href="/scenario">Plan a conversation</FeatureLink></p>
          </article>
          <article className="flex flex-col rounded-3xl bg-secondary p-6 text-background md:p-10">
            <h3 className="text-3xl font-bold tracking-tight">Missions</h3>
            <p className="mt-3 text-lg font-medium text-pretty">Then leave the app. 200 missions, from work and family to dating and health, send you to try one small thing with a real person and write down what you said.</p>
            <ul className="mb-8 mt-8 divide-y divide-background/20 border-y border-background/20 text-lg font-bold">
              {["Say no to extra work", "Listen without fixing", "Ask for a better price", "Introduce yourself in 30 seconds"].map((mission) => (
                <li key={mission} className="py-2.5">{mission}</li>
              ))}
            </ul>
            <p className="mt-auto"><FeatureLink href="/missions">Choose a mission</FeatureLink></p>
          </article>
        </div>
      </div>
    </section>
  );
}
