import { FeatureLink, SectionTitle } from "./ui";

const KINDS = ["Patterns", "Phrases", "Vocabulary", "Connectors", "Structures", "Templates", "Tone shifts"];

const TOOLS = [
  { name: "Drills", text: "Get a short situation, answer out loud or in writing, and find out if it sounded natural or forced. Retry with coaching until it's easy." },
  { name: "Swap", text: "Paste a draft. Weak phrases are swapped for stronger ones you've already saved." },
  { name: "Scenario", text: "Face a situation built for you, and answer it using only what's in your Vault." },
  { name: "Search by meaning", text: "Ask for “ways to disagree without sounding dismissive” and get the ones that fit." },
  { name: "Collections", text: "Group items into toolkits, such as one for interviews. The AI can suggest names." },
  { name: "Discovery", text: "See what you've never practiced, what needs a review and which kinds you're missing." },
];

export function Vault() {
  return (
    <section id="vault" className="scroll-mt-16 bg-secondary px-5 py-20 text-background md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="Everything you find goes in the Vault, with why it works and how to practice it. Then the Vault makes you use it.">
          Keep the good lines. Then drill them.
        </SectionTitle>
        <div className="mt-14 grid gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
          <div>
            <div className="rounded-3xl bg-background p-6 text-foreground md:p-8">
              <p className="text-muted-foreground">Pattern</p>
              <h3 className="mt-1 text-3xl font-bold tracking-tight">Empathy Bridge</h3>
              <p className="mt-4 text-lg font-semibold text-secondary">I understand + [their feeling] + [your point]</p>
              <p className="mt-4 text-muted-foreground text-pretty">“I understand this delay puts you in a hard spot with your team. Here is what I can do today.”</p>
              <div className="mt-8 flex items-baseline justify-between text-sm">
                <span>Mastery, example</span>
                <span className="font-bold tabular-nums">72</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-[72%] rounded-full bg-primary" />
              </div>
            </div>
            <h3 className="mt-8 font-bold">Seven kinds of things to keep</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {KINDS.map((kind) => (
                <li key={kind} className="rounded-full bg-background/10 px-4 py-2 text-sm font-semibold">{kind}</li>
              ))}
            </ul>
          </div>
          <div>
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {TOOLS.map(({ name, text }) => (
                <div key={name} className="border-t-2 border-background py-5">
                  <dt className="text-2xl font-bold tracking-tight">{name}</dt>
                  <dd className="mt-2 font-medium text-pretty">{text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6"><FeatureLink href="/vault">Open the Vault</FeatureLink></p>
          </div>
        </div>
      </div>
    </section>
  );
}
