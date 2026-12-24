import { LABS } from "./content";
import { FeatureLink, SectionTitle } from "./ui";

/** Example numbers, marked as such on the page. */
const SCORES = [
  { name: "Overall", value: 74, means: "How well it worked" },
  { name: "Fluency", value: 81, means: "Clear and easy to follow" },
  { name: "Adaptability", value: 69, means: "Adjusting to the person" },
  { name: "Engagement", value: 68, means: "Keeping them with you" },
  { name: "Patterns", value: 61, means: "Using proven techniques" },
  { name: "Vocabulary", value: 77, means: "Choosing the right words" },
];

const HORIZONS = [
  { when: "Today", goal: "Drill Empathy Bridge three times" },
  { when: "This week", goal: "Finish two negotiation simulations" },
  { when: "This month", goal: "Score 75 in Adaptability" },
  { when: "This quarter", goal: "Lead a meeting without notes" },
  { when: "This year", goal: "Get comfortable with conflict" },
];

export function Progress() {
  return (
    <section id="progress" className="scroll-mt-16 px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionTitle intro="Scores come only from what you've done: simulations, Arena sessions, missions and drills. Nothing is made up to cheer you along.">
          Watch yourself get better.
        </SectionTitle>

        <div className="mt-14 grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-20">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">Your scores</h3>
            <p className="mt-3 text-lg text-muted-foreground text-pretty">Six scores on your Dashboard show where you're strong and where you slip. Next to them is what to practice next.</p>
            <p className="mt-6"><FeatureLink href="/dashboard">See your scores</FeatureLink></p>
          </div>
          <div>
            <dl className="space-y-4">
              {SCORES.map(({ name, value, means }, i) => (
                <div key={name} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
                  <dt>
                    <span className="text-lg font-bold">{name}</span> <span className="text-muted-foreground">{means}</span>
                  </dt>
                  <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                  <div className="col-span-2 mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className={i === 0 ? "h-full rounded-full bg-primary" : "h-full rounded-full bg-secondary"} style={{ width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm text-muted-foreground">Example scores, out of 100.</p>
          </div>
        </div>

        <div className="mt-20 grid gap-10 border-t border-border pt-12 lg:grid-cols-[2fr_3fr] lg:gap-20">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">Goal Engine</h3>
            <p className="mt-3 text-lg text-muted-foreground text-pretty">Set goals for a skill, a situation or a score. If you only know that something is off, describe it. The AI works out what's behind it and writes you a plan.</p>
            <p className="mt-6"><FeatureLink href="/goals">Set a goal</FeatureLink></p>
          </div>
          <dl className="divide-y divide-border">
            {HORIZONS.map(({ when, goal }) => (
              <div key={when} className="grid gap-x-6 py-3.5 first:pt-0 sm:grid-cols-[140px_1fr] sm:items-baseline">
                <dt className="font-semibold text-secondary">{when}</dt>
                <dd className="text-xl font-semibold tracking-tight">{goal}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-20 grid gap-12 border-t border-border pt-12 md:grid-cols-2 md:gap-16">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">Portfolio</h3>
            <p className="mt-3 text-lg text-muted-foreground text-pretty">
              A record of how you communicate: your style in a few words, your scores over time, your strengths, the patterns you use and the sessions behind them. Save it as a PDF to show someone.
            </p>
            <p className="mt-6"><FeatureLink href="/portfolio">See the Portfolio</FeatureLink></p>
          </div>
          <div>
            <h3 className="text-3xl font-bold tracking-tight">Thinking skills</h3>
            <p className="mt-3 text-lg text-muted-foreground text-pretty">
              The Observatory labs track how you think as well as how you talk: {LABS.filter((l) => l.name !== "Challenge").map((l) => l.trains.toLowerCase()).join(", ")} and curiosity.
            </p>
            <p className="mt-6"><FeatureLink href="/observatory">Try a lab</FeatureLink></p>
          </div>
        </div>
      </div>
    </section>
  );
}
