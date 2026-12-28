import type { CSSProperties } from "react";
import {
  ArrowRight, Atom, Brain, Check, Coins, Cpu, Earth, Flame, Landmark, Languages, Leaf, Lightbulb, MessageCircleQuestion, Palette, Scale, Shuffle, Sigma, type LucideIcon,
} from "lucide-react";
import { BackButton } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import type { MixItem } from "./plan";
import { FIELDS, type FieldId } from "./topics";
import type { DailyMix } from "./use-mix";

const HUE = "#6CD4FF";

const ICONS: Record<FieldId, LucideIcon> = {
  science: Atom, earth: Earth, life: Leaf, body: Brain, maths: Sigma, technology: Cpu,
  history: Landmark, world: Languages, money: Coins, society: Scale, ideas: Lightbulb, arts: Palette,
};

/** One petal for each field. It grows as you cover more of it. */
function Wheel({ covered, className }: { covered: DailyMix["covered"]; className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">
      {FIELDS.map(({ id, topics }, i) => {
        const share = (covered.get(id) ?? 0) / topics.length;
        // The first few topics show the most.
        const length = 34 + 62 * Math.sqrt(share);
        return (
          <g key={id} transform={`rotate(${i * 30})`}>
            <rect x={-10} y={-96} width={20} height={78} rx={10} fill="#0D0D0D" opacity={0.12} />
            <rect className="ar-petal" style={{ "--i": i } as CSSProperties} x={-10} y={-length} width={20} height={length - 18} rx={10} fill={share ? "#0D0D0D" : "#FFFFFF"} />
          </g>
        );
      })}
    </svg>
  );
}

const inDays = (time: number) => {
  const days = Math.round((time - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 1 ? "tomorrow" : `in ${days} days`;
};

function TopicCard({ item, index, onOpen, onSwap }: { item: MixItem; index: number; onOpen: () => void; onSwap?: () => void }) {
  const { kind, topic, field, known, done, open } = item;
  const Icon = field ? ICONS[field.id] : MessageCircleQuestion;
  return (
    <li className="ar-rise relative flex" style={{ "--hue": field?.hue ?? "#C6F135", "--i": index } as CSSProperties}>
      <button type="button" onClick={onOpen} className={cn("ar-scene group flex min-h-56 w-full flex-col rounded-3xl p-5 text-left md:p-6", done ? "bg-card" : "bg-[var(--hue)] text-[#0D0D0D] hover:!bg-white focus-visible:!bg-white")}>
        <span className="flex items-center gap-2 pr-24 text-sm font-bold"><Icon className="h-5 w-5 shrink-0" aria-hidden="true" /> {field?.label ?? "Your own topic"}</span>
        <span className="mt-8 text-2xl font-bold leading-tight tracking-tight text-balance">{topic}</span>
        <span className="mt-auto flex w-full items-end justify-between gap-3 pt-6 text-sm font-semibold">
          {done ? <span className="inline-flex items-center gap-1.5"><Check className="h-5 w-5 text-[#22C55E]" strokeWidth={3} aria-hidden="true" /> Done today</span>
            : open ? "Unfinished. Carry on."
            : kind === "new" ? "Learn it"
            : `${known!.ideas.length} ${known!.ideas.length === 1 ? "idea" : "ideas"} to recall`}
          <ArrowRight className={cn("h-10 w-10 shrink-0 rounded-full p-2.5", done ? "ar-go" : "bg-[#0D0D0D] text-white transition-transform duration-300 group-hover:translate-x-1")} aria-hidden="true" />
        </span>
      </button>
      {onSwap && !done && !open && (
        <button type="button" onClick={onSwap} aria-label={`Swap ${topic} for another topic`} className="absolute right-3 top-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-black/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#0D0D0D] md:right-4 md:top-3.5">
          <Shuffle className="h-4 w-4" aria-hidden="true" /> Swap
        </button>
      )}
    </li>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What there is to do today, in one line. */
const progress = ({ fresh, reviews }: DailyMix) => {
  const all = [...fresh, ...reviews];
  const done = all.filter((i) => i.done).length;
  return { done, total: all.length, finished: all.length > 0 && done === all.length };
};

/** The way in, on the Arena's front page. */
export function MixBanner({ mix, onClick }: { mix: DailyMix; onClick: () => void }) {
  const { done, total, finished } = progress(mix);
  const next = [...mix.fresh, ...mix.reviews].filter((i) => !i.done).map((i) => i.topic);
  return (
    <button type="button" onClick={onClick} className="ar-custom ar-mix group relative flex w-full items-center justify-between gap-8 overflow-hidden rounded-[2rem] p-6 text-left text-[#0D0D0D] md:p-8" style={{ background: HUE }}>
      <span className="relative z-10 min-w-0">
        <span className="block text-3xl font-bold leading-none tracking-tight md:text-4xl">Today's mix</span>
        <span className="mt-3 block max-w-2xl text-lg font-semibold leading-snug text-pretty">
          {finished ? "All done for today. Come back tomorrow for more." : mix.known === 0 ? "Know a bit about everything. A few new topics a day, drawn from 12 fields, and they come back until they stick." : next.slice(0, 3).join(" · ")}
        </span>
        <span className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0D0D0D] px-6 font-bold text-white">
          {finished ? "See what you know" : done ? `${done} of ${total} done` : mix.known ? `${total} for today` : "Start today's mix"} <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </span>
      <Wheel covered={mix.covered} className="hidden h-44 w-44 shrink-0 sm:block" />
    </button>
  );
}

export function MixScreen({ mix, onOpen, onOwn, onBack }: { mix: DailyMix; onOpen: (item: MixItem) => void; /** Learn something that isn't in the mix. */ onOwn: () => void; onBack: () => void }) {
  const { fresh, reviews, waiting, next, covered, known, streak, chosen } = mix;
  const { finished } = progress(mix);
  return (
    <div className="space-y-12" style={{ "--hue": HUE } as CSSProperties}>
      <header className="ar-flood relative grid gap-6 overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:grid-cols-[1fr_auto] md:items-end md:p-10">
        <div>
          <BackButton onClick={onBack}>All rooms</BackButton>
          <h1 className="mt-8 text-4xl font-bold leading-[0.95] tracking-tight md:mt-14 md:text-7xl">Today's mix</h1>
          <p className="mt-4 max-w-xl text-lg font-semibold leading-snug text-pretty">
            {finished ? "That's today done. Come back tomorrow for more." : "A little about everything. Learn a few new topics each day, five minutes at a time, and recall the old ones before they fade."}
          </p>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-bold">
            <span>{plural(known, "topic")} covered</span>
            {streak > 0 && <span className="inline-flex items-center gap-1.5"><Flame className="h-5 w-5" aria-hidden="true" /> {plural(streak, "day")} in a row</span>}
          </p>
        </div>
        <Wheel covered={covered} className="mx-auto h-56 w-56 md:h-72 md:w-72" />
      </header>

      <section>
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">New today</h2>
        {fresh.length > 0 ? (
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {fresh.map((item, i) => <TopicCard key={item.topic} item={item} index={i} onOpen={() => onOpen(item)} onSwap={() => mix.swap(item.topic)} />)}
          </ul>
        ) : <p className="mt-2 text-muted-foreground">You've covered every topic in the fields you chose. Add a field below, or name a topic of your own.</p>}
        <button type="button" onClick={onOwn} className="group mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">
          Learn something else <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </button>
      </section>

      <section>
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Time to recall</h2>
        {reviews.length > 0 ? (
          <>
            <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {reviews.map((item, i) => <TopicCard key={item.topic} item={item} index={i + fresh.length} onOpen={() => onOpen(item)} />)}
            </ul>
            {waiting > 0 && <p className="mt-3 text-muted-foreground">{waiting} more {waiting === 1 ? "is" : "are"} waiting, for another day.</p>}
          </>
        ) : (
          <p className="mt-2 max-w-2xl text-muted-foreground text-pretty">
            {next ? `Nothing to recall today. ${next.topic} comes back ${inDays(next.due)}.` : "What you learn comes back here: the next day if it was shaky, and after longer and longer gaps once you have it. Subject drills you get scored on come back too."}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">What you've covered</h2>
        <p className="mt-1 text-muted-foreground">Your new topics come from the fields you've covered least. Tap a field to leave it out.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {FIELDS.map(({ id, label, hue, topics }) => {
            const Icon = ICONS[id];
            const count = covered.get(id) ?? 0;
            const on = chosen.includes(id);
            return (
              <li key={id}>
                <button type="button" aria-pressed={on} aria-label={`${label}, ${count} of ${topics.length} covered`} onClick={() => mix.toggle(id)} className={cn("h-full w-full rounded-3xl bg-card p-5 text-left transition-[opacity,background-color] hover:bg-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-white", !on && "opacity-50")}>
                  <span className="flex items-center gap-3">
                    <Icon className="h-6 w-6 shrink-0" style={{ color: hue }} aria-hidden="true" />
                    <span className="flex-1 font-bold leading-tight">{label}</span>
                    <span className="text-sm font-semibold tabular-nums text-muted-foreground">{on ? `${count} of ${topics.length}` : "Left out"}</span>
                  </span>
                  <span className="mt-4 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5" aria-hidden="true">
                    {topics.map((topic, i) => <span key={topic} className="aspect-square rounded-full" style={{ background: i < count ? hue : "hsl(var(--muted-foreground) / 0.25)" }} />)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-sm text-muted-foreground">Your progress is kept in this browser, with your sessions. Deleting a session takes its progress with it.</p>
    </div>
  );
}
