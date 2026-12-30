import { useState, type CSSProperties } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { Person } from "@/components/practice/person";
import { BackButton, DifficultyMeter } from "@/components/practice/ui";
import { useBusy } from "@/components/practice/workbench";
import type { BriefCard, Desk } from "./briefs";
import { deskLook } from "./look";
import { useRoom } from "./room";
import { addPiece } from "./saved";
import type { Brief, Writer } from "./types";

const WISHES = ["Short, punchy sentences", "Dry humour", "Calm and exact", "Vivid pictures", "Warm, like a letter", "Formal and polished"];
const EXAMPLES = [
  "A blog post about learning to swim at forty, for other late starters",
  "A letter to my landlord about damp, firm but polite",
  "An essay on whether cities should ban cars",
  "The opening of a novel set in Lagos during a power cut",
  "A speech for my sister's graduation",
  "A post explaining what a compiler does, for beginners",
];
const FEWEST = 20;
const MOST = 2000;

/** How long: what the brief suggests, one of the usual lengths, or your own. */
function Length({ words, suggested, onChange }: { words: number; suggested?: number; onChange: (words: number) => void }) {
  const options = [...new Set([...(suggested ? [suggested] : []), 100, 250, 500])].slice(0, 4);
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <fieldset>
      <legend className="text-xl font-bold tracking-tight">How long?</legend>
      <div className="wr-lengths" role="radiogroup" aria-label="Words">
        {options.map((n) => <button key={n} type="button" role="radio" aria-checked={typed === null && words === n} onClick={() => { setTyped(null); onChange(n); }}>{n}{n === suggested && <span>suggested</span>}</button>)}
        <button type="button" role="radio" aria-checked={typed !== null} onClick={() => setTyped(String(words))}>Custom</button>
      </div>
      {typed !== null && (
        <label className="mt-2 flex items-center gap-3 rounded-[1.25rem] bg-card p-4 font-bold">
          <input inputMode="numeric" autoFocus aria-label="Number of words" value={typed} onFocus={(e) => e.target.select()}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setTyped(v); onChange(Math.min(MOST, Math.max(FEWEST, Number(v)))); }} onBlur={() => setTyped(String(words))}
            className="h-14 w-24 rounded-2xl bg-muted text-center text-2xl font-bold tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-secondary" />
          words <span className="text-sm font-medium text-muted-foreground">{FEWEST} to {MOST}</span>
        </label>
      )}
      {words > 700 && <p className="mt-2 text-sm text-muted-foreground">The writers stop at about 700 words. Yours can go the whole way.</p>}
    </fieldset>
  );
}

/** What you're writing, before you meet the writers. Without a card, you describe it yourself. */
export function SetUp({ desk, card }: { desk?: Desk; card?: BriefCard }) {
  const [, go] = useLocation();
  const { hue } = deskLook(desk?.id);
  const [own, setOwn] = useState("");
  const [wish, setWish] = useState("");
  const [words, setWords] = useState(card?.words ?? 250);
  const [busy, run] = useBusy();
  const { ask, halt } = useRoom();

  const open = () => run(async () => {
    const brief: Brief = { title: card?.title ?? "", desk: desk?.name ?? "", reader: card?.reader ?? "", task: card?.task ?? "", words, own: own.trim() };
    const d = await ask<{ writers: Writer[]; title?: string; reader?: string; task?: string }>("open", { brief, wish });
    if (!d) return;
    const now = Date.now();
    const id = `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    addPiece({
      id, deskId: desk?.id ?? "own", briefId: card?.id, wish,
      brief: { ...brief, title: brief.title || d.title || "Your piece", reader: brief.reader || d.reader || "", task: brief.task || d.task || "" },
      writers: d.writers, chosen: null, models: {}, step: "writers", way: "parts", draft: "", drafts: [], startedAt: now, updatedAt: now,
    });
    go(`/writing/piece/${id}`, { replace: true });
  });

  return (
    <div style={{ "--hue": hue } as CSSProperties}>
      <BackButton onClick={() => go(desk ? `/writing/desk/${desk.id}` : "/writing")} className="mb-3 text-muted-foreground hover:text-foreground">{desk?.name ?? "All desks"}</BackButton>
      <div className="grid gap-8 lg:grid-cols-[6fr_5fr] lg:gap-12">
        <section className="wr-brief ar-flood">
          {card ? (
            <div className="wr-sheet wr-sheet-brief">
              <h1 className="text-4xl font-bold leading-[0.98] tracking-tight text-balance md:text-5xl">{card.title}</h1>
              <dl className="mt-6 space-y-5 md:mt-8">
                <div><dt>What it has to do</dt><dd>{card.task}</dd></div>
                <div><dt>Who reads it</dt><dd>{card.reader}</dd></div>
              </dl>
              <p className="mt-8 flex gap-6 border-t border-black/15 pt-4 text-sm font-bold"><DifficultyMeter level={card.level} />{desk?.name}</p>
            </div>
          ) : (
            <div className="wr-sheet wr-sheet-brief">
              <h1 className="text-4xl font-bold leading-[0.98] tracking-tight text-balance md:text-5xl">What do you want to write?</h1>
              <textarea autoFocus maxLength={1500} aria-label="What you want to write" placeholder={desk ? `Anything that belongs in ${desk.name.toLowerCase()}. What is it about, who will read it, and what should it do?` : "What is it about, who will read it, and what should it do?"} value={own} onChange={(e) => setOwn(e.target.value)} className="wr-own" />
            </div>
          )}
        </section>

        <div className="space-y-8 lg:pt-4">
          {card && (
            <label className="block">
              <span className="text-xl font-bold tracking-tight">Make it about something real</span> <span className="text-muted-foreground">Optional</span>
              <textarea rows={3} maxLength={1500} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Your topic, the people in it, what happened. Leave it empty and the writers make something up." className="wr-dark-field mt-3" />
            </label>
          )}
          <Length words={words} suggested={card?.words} onChange={setWords} />
          <div>
            <label className="block">
              <span className="text-xl font-bold tracking-tight">A writer you'd like to learn from</span> <span className="text-muted-foreground">Optional</span>
              <input maxLength={400} value={wish} onChange={(e) => setWish(e.target.value)} placeholder="Describe how they write" className="wr-dark-field mt-3" />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">{WISHES.map((w) => <button key={w} type="button" className="wr-chip" aria-pressed={wish === w} onClick={() => setWish(wish === w ? "" : w)}>{w}</button>)}</div>
          </div>
          <button type="button" className="ar-enter group" disabled={busy || (!card && own.trim().length < 5)} onClick={open}>
            {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Finding three writers</> : <>Meet your writers <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></>}
          </button>
        </div>
      </div>

      {!card && !desk && (
        <section className="mt-12">
          <h2 className="text-xl font-bold tracking-tight">Or start from one of these</h2>
          <div className="mt-3 grid gap-x-10 md:grid-cols-2">{EXAMPLES.map((ex) => <button key={ex} type="button" onClick={() => { setOwn(ex); window.document.querySelector<HTMLElement>(".wr-own")?.focus(); }} className="flex min-h-14 items-center justify-between gap-4 border-t border-border py-3 text-left font-medium text-muted-foreground transition-colors hover:text-foreground">{ex}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>)}</div>
        </section>
      )}
      {busy && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0D0D0D]/95 p-6 text-center" role="status">
          <div className="flex gap-3 md:gap-5" aria-hidden="true">{(["#FFC72C", "#FF7AB8", "#3DDC9F"]).map((c, i) => <span key={c} className="ar-casting" style={{ "--i": i } as CSSProperties}><Person color={c} index={i} emotion={(["resolute", "engaged", "skeptical"] as const)[i]} className="h-20 w-20 md:h-28 md:w-28" /></span>)}</div>
          <p className="mt-10 text-3xl font-bold tracking-tight md:text-5xl">Three writers are reading your brief</p>
          <p className="mt-3 text-lg text-muted-foreground">Each is working out a first line</p>
        </div>
      )}
      {halt}
    </div>
  );
}
