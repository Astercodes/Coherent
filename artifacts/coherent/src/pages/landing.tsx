import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { Logo } from "@/components/brand/logo";
import { Rings } from "@/components/brand/rings";
import { cn } from "@/lib/utils";
import { CoherenceWave } from "./landing-wave";

/** Each before-and-after uses one of the patterns people learn in the app. */
const REWRITES = [
  {
    situation: "Asking for a raise",
    before: "So, um, I was kind of hoping we could maybe talk about, like, my pay at some point?",
    after: "I ran the spring launch and cut our response time in half. I'd like us to agree on a new salary by Friday.",
    pattern: "Evidence Stack",
  },
  {
    situation: "Pushing back",
    before: "No, that's not really going to work. We already tried it and it was a mess.",
    after: "That's a fair point about speed. What I'd add is the cost of fixing it later. Can we compare both?",
    pattern: "Validation First",
  },
  {
    situation: "Giving feedback",
    before: "You always send things late and it makes everything harder for everyone.",
    after: "I noticed the last two reports came in after the review. That left us guessing. What would help?",
    pattern: "Neutral Framing",
  },
];

/** Real titles from the simulation library. */
const SCENARIOS = [
  { area: "Interviews", titles: ["Explaining a Career Gap", "Handling “You Lack Experience”", "Salary Expectation Discussion", "Closing the Interview Strongly"] },
  { area: "Work", titles: ["Disagreeing with Your Boss", "Asking for Deadline Extension", "Handling Interruptions", "Explaining a Mistake"] },
  { area: "Leadership", titles: ["Giving Constructive Feedback", "Handling Team Burnout", "Motivating a Low-Performing Employee", "Running a Team Meeting"] },
  { area: "Conflict", titles: ["Addressing a Rude Colleague", "Setting Boundaries at Work", "Apologizing After Conflict"] },
  { area: "Negotiation", titles: ["Negotiating Salary Increase", "Getting Buy-In from Team", "Client Price Negotiation"] },
  { area: "Social", titles: ["Starting a Conversation with a Stranger", "Joining an Ongoing Conversation", "Handling Awkward Silence"] },
  { area: "On stage", titles: ["Opening a Presentation Strongly", "Handling Audience Questions", "Engaging a Bored Audience"] },
  { area: "Under pressure", titles: ["Delivering Bad News", "Handling Angry Client", "Crisis Communication to Team"] },
];

const STUDY = [
  { name: "Dissector", href: "/dissector", text: "Paste any speech, article or chat, and see the patterns that make it work." },
  { name: "Models", href: "/models", text: "30 well-known communicators, from Churchill to Anderson Cooper, broken down into moves you can copy." },
  { name: "Observatory", href: "/observatory", text: "Study one talk in depth, with labs for debate, reflection and rebuilding it in your own words." },
  { name: "Library", href: "/library", text: "147 books on leadership, psychology and communication to begin with. Add your own talks, PDFs and links." },
];

const solid = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold transition-colors duration-200";

function OpenApp({ className, children = "Start practicing" }: { className?: string; children?: string }) {
  return (
    <Link href="/dashboard" className={cn(solid, className)}>
      {children} <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

function Hero() {
  const [active, setActive] = useState(0);
  const { before, after, pattern } = REWRITES[active];

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-[1360px] px-5 pt-14 md:px-10 md:pt-24">
        <h1 className="max-w-5xl text-[clamp(2.75rem,8.5vw,7rem)] font-bold leading-[0.94] tracking-[-0.035em] text-balance">
          Practice the conversation before it counts.
        </h1>
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p className="max-w-xl text-lg text-muted-foreground text-pretty md:text-xl">
            Coherent plays the other person. You say what you'd really say, get an honest score, and keep the lines that work.
          </p>
          <div className="flex flex-wrap gap-3">
            <OpenApp className="bg-primary text-white hover:bg-primary/85" />
            <a href="#how" className={cn(solid, "border border-border hover:bg-card")}>See how it works</a>
          </div>
        </div>
      </div>

      <div className="mt-16 md:mt-20">
        <div className="mx-auto flex max-w-[1360px] flex-wrap gap-2 px-5 md:px-10" role="group" aria-label="Choose a situation">
          {REWRITES.map(({ situation }, i) => (
            <button
              key={situation}
              onClick={() => setActive(i)}
              aria-pressed={active === i}
              className={cn(
                "min-h-11 rounded-full px-4 text-sm font-semibold transition-colors duration-200",
                active === i ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {situation}
            </button>
          ))}
        </div>

        <CoherenceWave seed={active} className="mt-2 h-44 w-full md:h-64" />

        <div className="mx-auto grid max-w-[1360px] gap-8 px-5 pb-20 md:grid-cols-2 md:gap-16 md:px-10 md:pb-28" aria-live="polite">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">What comes out</p>
            <p className="mt-2 text-xl leading-snug text-muted-foreground text-pretty md:text-2xl">“{before}”</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-secondary">After practice, with the {pattern} pattern</p>
            <p className="mt-2 text-xl font-semibold leading-snug text-pretty md:text-2xl">“{after}”</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 px-5 md:px-10">
      <div className="mx-auto max-w-7xl pb-10">
        <h2 className="max-w-3xl text-4xl font-bold tracking-tight text-balance md:text-6xl">Rehearse it, score it, use it, keep it.</h2>
      </div>
      <div className="mx-auto grid max-w-7xl gap-3 md:grid-cols-6 md:gap-4">
        <article className="relative overflow-hidden rounded-3xl bg-primary p-7 text-background md:col-span-4 md:p-10">
          <div className="bg-grid absolute inset-0" />
          <Rings className="absolute -bottom-32 -right-32 h-96 w-96 text-secondary" />
          <div className="relative grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-3xl font-bold tracking-tight">1. Rehearse</h3>
              <p className="mt-3 text-lg font-medium text-pretty">
                Choose from 100 conversations, or walk into one of 25 Arena rooms where people interrupt and push back. Type, or talk out loud.
              </p>
            </div>
            <div className="space-y-3 text-[15px] font-medium leading-snug">
              <p className="mr-8 rounded-2xl rounded-bl-md bg-background p-4 text-foreground">The budget's tight this quarter. Why should you be the exception?</p>
              <p className="ml-8 rounded-2xl rounded-br-md bg-white p-4 text-background">We both want this launch to land well. Here's what I delivered on the last one.</p>
            </div>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-10 rounded-3xl bg-white p-7 text-background md:col-span-2 md:p-10">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">2. Get scored</h3>
            <p className="mt-3 text-lg font-medium text-pretty">A coach reads the whole exchange, quotes you, and suggests a stronger line.</p>
          </div>
          <dl className="grid grid-cols-3 gap-2" aria-label="Example scores">
            {[["Overall", 74], ["Fluency", 81], ["Engagement", 68]].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-xs font-semibold">{label}</dt>
                <dd className="text-4xl font-bold tabular-nums tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="flex flex-col justify-between gap-10 rounded-3xl bg-secondary p-7 text-background md:col-span-3 md:p-10">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">3. Use it for real</h3>
            <p className="mt-3 text-lg font-medium text-pretty">Missions send you out to try one small thing with a real person. Come back and log what you said.</p>
          </div>
          <div className="rounded-2xl bg-background p-5 text-foreground">
            <p className="font-bold">Ask for a better price</p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {["Make a specific ask", "Stay quiet after asking", "Stay friendly either way"].map((step) => (
                <li key={step} className="flex items-center gap-2.5">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-secondary" /> {step}
                </li>
              ))}
            </ul>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-10 rounded-3xl border border-border bg-card p-7 md:col-span-3 md:p-10">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">4. Keep what works</h3>
            <p className="mt-3 text-lg text-muted-foreground text-pretty">The Vault holds every pattern and phrase you've learned. Drill one until it comes out on its own.</p>
          </div>
          <div className="rounded-2xl bg-background p-5">
            <p className="font-bold">Empathy Bridge</p>
            <p className="mt-2 text-sm font-semibold text-secondary">I understand + [their feeling] + [your point]</p>
            <p className="mt-2 text-sm text-muted-foreground">“I understand this delay puts you in a hard spot with your team. Here is what I can do today.”</p>
          </div>
        </article>
      </div>
    </section>
  );
}

function Scenarios() {
  return (
    <section id="conversations" className="scroll-mt-20 px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <h2 className="max-w-3xl text-4xl font-bold tracking-tight text-balance md:text-6xl">Which one is on your mind?</h2>
        <ul className="mt-12 border-t border-border">
          {SCENARIOS.map(({ area, titles }) => (
            <li key={area} className="grid gap-2 border-b border-border py-5 md:grid-cols-[220px_1fr] md:items-baseline md:gap-8">
              <h3 className="font-semibold text-secondary">{area}</h3>
              <p className="flex flex-wrap gap-x-7 gap-y-1.5 text-xl font-semibold tracking-tight md:text-2xl">
                {titles.map((title) => (
                  <Link
                    key={title}
                    href={`/simulations?q=${encodeURIComponent(title)}`}
                    className="rounded transition-colors duration-200 hover:text-primary"
                  >
                    {title}
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Study() {
  return (
    <section id="study" className="scroll-mt-20 px-5 pb-24 md:px-10 md:pb-32">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <h2 className="text-4xl font-bold tracking-tight text-balance md:text-6xl">Learn from people who do it well.</h2>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {STUDY.map(({ name, href, text }) => (
            <li key={name} className="border-t border-border">
              <Link href={href} className="group block rounded py-6">
                <span className="flex items-center justify-between text-xl font-bold transition-colors duration-200 group-hover:text-primary">
                  {name} <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-muted-foreground text-pretty">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Landing() {
  useEffect(() => {
    document.title = "Coherent: practice the conversation before it counts";
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-background">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-5 md:px-10">
          <Link href="/" className="rounded-lg"><Logo /></Link>
          <nav aria-label="Main" className="flex items-center gap-7 text-[15px] font-semibold">
            <a href="#how" className="hidden rounded text-muted-foreground transition-colors duration-200 hover:text-foreground md:block">How it works</a>
            <a href="#conversations" className="hidden rounded text-muted-foreground transition-colors duration-200 hover:text-foreground md:block">Conversations</a>
            <a href="#study" className="hidden rounded text-muted-foreground transition-colors duration-200 hover:text-foreground md:block">Study</a>
            <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-xl bg-foreground px-5 text-background transition-colors duration-200 hover:bg-foreground/85">
              Open app
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <Hero />
        <HowItWorks />
        <Scenarios />
        <Study />

        <section className="px-5 pb-5 md:px-10 md:pb-10">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-secondary px-6 py-20 text-background md:px-16 md:py-28">
            <div className="bg-grid absolute inset-0" />
            <Rings className="absolute -right-24 top-1/2 h-[520px] w-[520px] -translate-y-1/2 text-primary" />
            <div className="relative max-w-3xl">
              <h2 className="text-4xl font-bold leading-[1.02] tracking-tight text-balance md:text-6xl">
                This is not a basic learning app. This is a high-performance communication system.
              </h2>
              <OpenApp className="mt-10 bg-background text-foreground hover:bg-background/85">Open Coherent</OpenApp>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1360px] flex-col gap-3 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-10">
        <Logo className="text-base text-foreground" />
        <p>Practice partners are AI. They can be wrong, and they never speak for the people they're modeled on.</p>
      </footer>
    </div>
  );
}
