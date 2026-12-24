import type { CSSProperties } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { Ghosts, Grid, type ItemActions } from "./card";
import { useDiscovery, type Item } from "./data";
import { itemLook } from "./look";

export function Discover(actions: ItemActions) {
  const { data, isLoading, isFetching, refetch } = useDiscovery();
  const pick = data?.randomPick;
  const gaps = data?.missingTypes ?? [];
  const look = pick && itemLook(pick.type);
  const Icon = look?.icon;

  const row = (title: string, note: string, list: Item[]) => list.length > 0 && (
    <section>
      <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
      <p className="mb-6 mt-1 text-lg text-white/80">{note}</p>
      <Grid items={list} {...actions} />
    </section>
  );

  return (
    <div className="space-y-14">
      <section className="ar-flood relative overflow-hidden rounded-[2rem] p-6 text-[#0D0D0D] md:p-10" style={{ "--hue": look?.hue ?? "#2DD4BF" } as CSSProperties} key={pick?.id}>
        {Icon && <Icon className="vt-emblem" strokeWidth={2.25} aria-hidden="true" />}
        <div className="relative flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold">{pick ? "Picked for you" : "Discover"}</h1>
          <button type="button" className="wb-less -mt-2 shrink-0" onClick={() => void refetch()} disabled={isFetching}><RotateCcw className={cn("h-4 w-4", isFetching && "animate-spin")} aria-hidden="true" /> Another one</button>
        </div>
        {pick ? (
          <div className="relative mt-8 max-w-2xl md:mt-12">
            <h2 className="vt-head break-words">{pick.name}</h2>
            <p className="mt-5 text-xl font-semibold leading-snug text-pretty">{pick.content}</p>
            <button type="button" className="ar-enter mt-8 w-auto! bg-[#0D0D0D]! px-8 text-white! hover:bg-white! hover:text-[#0D0D0D]!" onClick={() => actions.onOpen(pick)}>{pick.usageCount ? "Open it" : "Drill it for the first time"}</button>
          </div>
        ) : <p className="mt-8 text-3xl font-bold tracking-tight">{isLoading ? "Turning the dial…" : "Your Vault is empty. Keep something from the Dissector first."}</p>}
      </section>
      {isLoading ? <Ghosts count={3} /> : (
        <>
          {row("Never drilled", "You kept these, but haven't used them yet.", data?.neverPracticed ?? [])}
          {row("Getting rusty", "Not touched in the last two weeks.", data?.needsReview ?? [])}
          {row("Your best", "The ones you reach for most.", data?.mostUsed ?? [])}
          {gaps.length > 0 && (
            <section>
              <h2 className="text-3xl font-bold tracking-tight">Gaps in your Vault</h2>
              <p className="mb-6 mt-1 text-lg text-white/80">You have fewer than two of each of these. Find some in a text you like.</p>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {gaps.map((type, i) => {
                  const { many, hue, icon: Gap } = itemLook(type);
                  return (
                    <li key={type} className="ar-rise" style={{ "--hue": hue, "--i": i } as CSSProperties}>
                      <Link href="/dissector" className="vt-gap"><Gap className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" /><span className="flex-1">{many}</span><ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
