import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Chain } from "@/components/practice/chain";
import { Person } from "@/components/practice/person";
import { BackButton, useWatchPointer } from "@/components/practice/ui";
import { cn } from "@/lib/utils";
import { DetailDialog } from "./detail";
import { connectorDetail, patternDetail, phraseDetail, structureDetail, toneShiftDetail, vocabularyDetail } from "./details";
import { KINDS, type Kind } from "@/components/practice/kinds";
import { toneFace, toneLook, type Analysis, type AutoSaveResult, type Detail } from "./look";
import { TextSheet } from "./sheet";
import { Template } from "./template";

function SaveStatus({ saving, saved }: { saving: boolean; saved?: AutoSaveResult }) {
  if (!saving && !saved) return null;
  return (
    <div role="status" className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-3 rounded-3xl bg-card px-6 py-4">
      {saved ? (
        <>
          <p className="flex items-center gap-2.5 text-lg font-bold"><Check className="h-5 w-5 text-success" strokeWidth={3} aria-hidden="true" /> {saved.saved} saved to your Vault</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-semibold">
            {(Object.keys(KINDS) as Kind[]).filter((k) => saved.breakdown[k]).map((k, i) => (
              <li key={k} className="ar-rise" style={{ color: KINDS[k].hue, "--i": i } as CSSProperties}>{saved.breakdown[k]} {KINDS[k][saved.breakdown[k] === 1 ? "one" : "many"].toLowerCase()}</li>
            ))}
          </ul>
          <Link href="/vault" className="group ml-auto inline-flex min-h-11 items-center gap-2 font-bold">Open Vault <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" /></Link>
        </>
      ) : (
        <p className="flex items-center gap-2.5 text-lg font-bold"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Saving the pieces to your Vault…</p>
      )}
    </div>
  );
}

/** A panel in the colour of its kind. */
function Panel({ kind, title, children, className }: { kind: Kind; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[2rem] p-6 text-[#0D0D0D] md:p-8", className)} style={{ background: KINDS[kind].hue }}>
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function Report({ result, saving, saved, onBack, history }: {
  result: Analysis; saving: boolean; saved?: AutoSaveResult; onBack: () => void; history: ReactNode;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  useWatchPointer(headerRef);

  useEffect(() => {
    headerRef.current?.closest("main")?.scrollTo(0, 0);
    headerRef.current?.focus({ preventScroll: true });
  }, []);

  const { hue, color, face } = toneLook(result.overallTone);
  const phrases = result.extractedPhrases ?? [];
  const connectors = result.extractedConnectors ?? [];
  const structures = result.extractedStructures ?? [];
  const toneShifts = result.toneShifts ?? [];
  const words = result.extractedVocabulary;

  return (
    <div className="space-y-4 pb-12">
      <header ref={headerRef} tabIndex={-1} className="ar-flood relative overflow-hidden rounded-[2rem] text-[#0D0D0D] outline-none" style={{ "--hue": hue } as CSSProperties}>
        <div className="relative z-10 p-6 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <BackButton onClick={onBack}>Dissect something else</BackButton>
            {history}
          </div>
          <div className="max-w-[44rem] pb-36 md:pb-0 md:pr-10">
            <h1 className="mt-10 text-[clamp(2.75rem,11vw,6rem)] font-bold leading-[0.88] tracking-[-0.045em] md:mt-14">
              <span className="block capitalize">{result.overallTone}</span> tone
            </h1>
            {result.extractedFrom && <p className="mt-5 line-clamp-2 break-words text-lg font-semibold leading-snug">From {result.extractedFrom}</p>}
            <h2 className="mb-2.5 mt-8 font-bold">Formula</h2>
            <Chain sequence={result.formulaSequence} />
          </div>
        </div>
        <Person bust color={color} index={result.id} emotion={face} className="ds-who absolute -bottom-6 right-4 h-44 w-34 md:right-10 md:h-[22rem] md:w-[17.2rem]" />
      </header>

      <SaveStatus saving={saving} saved={saved} />

      <TextSheet result={result} onOpen={setDetail} />

      {result.detectedPatterns.length > 0 && (
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Patterns, and how sure we are</h2>
          <ul className={cn("mt-5 grid gap-3 md:grid-cols-2", result.detectedPatterns.length % 3 === 0 && "lg:grid-cols-3")}>
            {result.detectedPatterns.map((p, i) => (
              <li key={i} className="flex">
                <button type="button" className="ds-pattern" onClick={() => setDetail(patternDetail(p))} style={{ "--hue": KINDS.pattern.hue, "--i": i, "--sure": p.confidence / 100 } as CSSProperties}>
                  <span className="flex items-baseline justify-between gap-4 text-2xl font-bold tracking-tight">
                    {p.name}
                    <span className="tabular-nums">{p.confidence}%</span>
                  </span>
                  <span className="mt-2 block text-lg leading-snug text-pretty">“{p.excerpt}”</span>
                  <span className="ds-sure" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
        <div className="flex flex-col gap-4 empty:hidden">
          {phrases.length > 0 && (
            <Panel kind="phrase" title="Phrases to reuse" className="flex-1">
              <ul className="mt-3 divide-y-2 divide-[#0D0D0D]/15">
                {phrases.map((p, i) => (
                  <li key={i}>
                    <button type="button" className="ds-row" onClick={() => setDetail(phraseDetail(p))}>
                      <span className="block text-xl font-bold leading-tight tracking-tight text-pretty">“{p.phrase}”</span>
                      <span className="mt-1.5 block font-semibold leading-snug text-pretty">{p.use}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {structures.length > 0 && (
            <Panel kind="structure" title="Structures to refill">
              <ul className="mt-3 divide-y-2 divide-[#0D0D0D]/15">
                {structures.map((s, i) => (
                  <li key={i}>
                    <button type="button" className="ds-row" onClick={() => setDetail(structureDetail(s))}>
                      <span className="block font-semibold">{s.name}</span>
                      <Template text={s.template} className="mt-1 text-xl font-bold tracking-tight" />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <div className="flex flex-col gap-4 empty:hidden">
          {words.length > 0 && (
            <Panel kind="vocabulary" title="Vocabulary" className="flex-1">
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
                {words.map((word) => (
                  <li key={word}><button type="button" className="ds-word" onClick={() => setDetail(vocabularyDetail(word))}>{word}</button></li>
                ))}
              </ul>
            </Panel>
          )}
          {connectors.length > 0 && (
            <Panel kind="connector" title="Connectors">
              <ul className="mt-5 flex flex-wrap gap-2">
                {connectors.map((word) => (
                  <li key={word}><button type="button" className="ds-pill" onClick={() => setDetail(connectorDetail(word))}>{word}</button></li>
                ))}
              </ul>
            </Panel>
          )}
          {toneShifts.length > 0 && (
            <Panel kind="tone_shift" title="Tone shifts">
              <ul className="mt-3 divide-y-2 divide-[#0D0D0D]/15">
                {toneShifts.map((t, i) => (
                  <li key={i}>
                    <button type="button" className="ds-row" onClick={() => setDetail(toneShiftDetail(t))}>
                      <span className="flex items-center gap-2 text-lg font-bold capitalize leading-tight">
                        <Person color="#FFFFFF" index={1} emotion={toneFace(t.from)} className="h-11 w-11" />
                        {t.from}
                        <ArrowRight className="mx-1 h-5 w-5 shrink-0" aria-label="to" />
                        <Person color="#FF4D2E" index={1} emotion={toneFace(t.to)} className="h-11 w-11" />
                        {t.to}
                      </span>
                      <span className="mt-2 block font-semibold leading-snug text-pretty">{t.trigger}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>

      {result.insights.length > 0 && (
        <section className="rounded-[2rem] bg-card p-6 md:p-10">
          <h2 className="text-2xl font-bold tracking-tight">What to take from it</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-3">
            {result.insights.map((insight) => <li key={insight} className="text-lg leading-snug text-pretty">{insight}</li>)}
          </ul>
        </section>
      )}

      <DetailDialog detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
