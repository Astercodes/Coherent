import type { ReactNode } from "react";
import { SectionTitle } from "./ui";

const line = "We are not short of ideas. We are short of the nerve to pick one.";

const STEPS: { place: string; title: string; text: string; shows: ReactNode }[] = [
  {
    place: "Library",
    title: "You save a talk",
    text: "It goes on your Leadership shelf, and remembers where you stopped.",
    shows: <p>Leadership shelf. Paused at <strong className="tabular-nums">14:32</strong>.</p>,
  },
  {
    place: "Observatory",
    title: "One line stops you",
    text: "Highlight it, and the AI explains why it works.",
    shows: <p>“<mark className="bg-secondary px-0.5 text-background">{line}</mark>”</p>,
  },
  {
    place: "Vault",
    title: "You keep the shape of it",
    text: "Saved with its formula, examples and a prompt to practice.",
    shows: <p className="font-semibold text-secondary">We are not short of [X]. We are short of [Y].</p>,
  },
  {
    place: "Simulations",
    title: "You try it under pressure",
    text: "The AI plays your manager. You get scores, and a stronger line.",
    shows: (
      <>
        <p className="text-muted-foreground">“Why change the plan now?”</p>
        <p className="mt-2 font-semibold">“We're not short of options. We're short of time to test them.”</p>
      </>
    ),
  },
  {
    place: "Missions",
    title: "You use it for real",
    text: "Say it in Thursday's meeting, then come back and log how it went.",
    shows: <p>Open a meeting with purpose. <strong className="text-success">Logged</strong></p>,
  },
  {
    place: "Portfolio",
    title: "It counts",
    text: "Each session moves your scores and adds to your record.",
    shows: <p>Patterns score <strong className="tabular-nums">61</strong>, up from <span className="tabular-nums">54</span>.</p>,
  },
];

export function Loop() {
  return (
    <section id="how" className="scroll-mt-16 border-t border-border bg-card px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="Most advice is gone by the next day. Coherent carries one good line all the way from where you heard it to where you need it.">
          From a line you admire to a line you own.
        </SectionTitle>
        <ol className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ place, title, text, shows }) => (
            <li key={place} className="flex flex-col border-t-2 border-primary pt-5">
              <p className="font-semibold text-primary">{place}</p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight">{title}</h3>
              <p className="mt-2 text-muted-foreground text-pretty sm:min-h-12">{text}</p>
              <div className="mt-5 flex min-h-28 flex-1 flex-col justify-center rounded-2xl bg-background p-5 text-pretty">{shows}</div>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-muted-foreground">The talk, the replies and the scores here are examples.</p>
      </div>
    </section>
  );
}
