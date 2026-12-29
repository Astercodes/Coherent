import { useEffect } from "react";
import { Link } from "wouter";
import { Logo } from "@/components/brand/logo";
import { Rings } from "@/components/brand/rings";
import { FEATURES } from "./content";
import { Hero } from "./hero";
import { Loop } from "./loop";
import { Practice } from "./practice";
import { PrismSection } from "./prism";
import { Progress } from "./progress";
import { Study } from "./study";
import { OpenApp, SectionTitle } from "./ui";
import { Vault } from "./vault";

const SECTIONS = [
  { href: "#how", label: "How it works" },
  { href: "#practice", label: "Practice" },
  { href: "#study", label: "Study" },
  { href: "#prism", label: "Prism" },
  { href: "#vault", label: "Vault" },
  { href: "#progress", label: "Progress" },
];

const AI_JOBS = [
  { name: "Partner", text: "Plays the other person, in Simulations, the Arena and with the Models." },
  { name: "Analyst", text: "Takes apart what you read, watch and hear." },
  { name: "Evaluator", text: "Scores what you said, and says why." },
  { name: "Coach", text: "Asks the next question, and points to what to work on." },
  { name: "Generator", text: "Writes new situations, drills and exercises, so practice doesn't run out." },
];

function AiJobs() {
  return (
    <section className="border-t border-border bg-card px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="It helps you notice, practice and improve. You still have to find the words, because one day it won't be there.">
          The AI has five jobs. Talking for you isn't one.
        </SectionTitle>
        <dl className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-5">
          {AI_JOBS.map(({ name, text }) => (
            <div key={name} className="border-t border-border py-5">
              <dt className="text-2xl font-bold tracking-tight">{name}</dt>
              <dd className="mt-2 text-muted-foreground text-pretty">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function AllFeatures() {
  return (
    <section id="features" className="scroll-mt-16 px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle>Everything in Coherent</SectionTitle>
        <div className="mt-12 grid gap-x-10 gap-y-12 lg:grid-cols-3">
          {FEATURES.map(({ group, items }) => (
            <div key={group}>
              <h3 className="font-semibold text-secondary">{group}</h3>
              <ul className="mt-3 border-t border-border">
                {items.map(({ name, href, text }) => (
                  <li key={name} className="border-b border-border">
                    <Link href={href} className="group block rounded py-4">
                      <span className="text-xl font-bold transition-colors duration-200 group-hover:text-primary">{name}</span>
                      <span className="mt-0.5 block text-muted-foreground text-pretty">{text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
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
            {SECTIONS.map(({ href, label }) => (
              <a key={href} href={href} className="hidden rounded text-muted-foreground transition-colors duration-200 hover:text-foreground lg:block">{label}</a>
            ))}
            <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-xl bg-foreground px-5 text-background transition-colors duration-200 hover:bg-foreground/85">
              Open app
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <Hero />
        <Loop />
        <Practice />
        <Study />
        <PrismSection />
        <Vault />
        <Progress />
        <AiJobs />
        <AllFeatures />

        <section className="px-5 pb-5 md:px-10 md:pb-10">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-20 text-background md:px-16 md:py-28">
            <div className="bg-grid absolute inset-0" />
            <Rings className="absolute -right-24 top-1/2 hidden h-[520px] w-[520px] -translate-y-1/2 text-secondary md:block" />
            <div className="relative max-w-3xl">
              <h2 className="text-4xl font-bold leading-[1.02] tracking-tight text-balance md:text-6xl">
                This is not a basic learning app. This is a high-performance communication system.
              </h2>
              <p className="mt-5 max-w-xl text-lg font-medium text-pretty">For students, young professionals, speakers, leaders, and anyone with a conversation coming up.</p>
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
