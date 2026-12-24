import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation } from "wouter";
import { Person } from "@/components/practice/person";
import { BackButton, useWatchPointer } from "@/components/practice/ui";
import { countryName, flag } from "../countries";
import { gallery, type FullModel } from "../data";
import { ROOMS, patterns, portrait, roomHue, toneFace } from "../look";

/** The person, going through the steps of how they speak. Their face changes with every step. */
export function Hero({ model }: { model: FullModel }) {
  const [, navigate] = useLocation();
  const stage = useRef<HTMLElement>(null);
  useWatchPointer(stage);
  const tone = model.toneProfile;
  const arc = tone?.arc ?? [];
  const [act, setAct] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || arc.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAct((n) => (n + 1) % arc.length), 3200);
    return () => clearInterval(t);
  }, [held, arc.length]);

  const resting = toneFace(tone?.primary, "engaged");
  const face = arc.length ? toneFace(arc[act], act === arc.length - 1 ? "resolute" : resting) : resting;
  const room = ROOMS.find((r) => r.key === model.category)?.label ?? model.category.replace(/_/g, " ");

  return (
    <header ref={stage} className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D]" style={{ "--hue": roomHue(model.category) } as CSSProperties}>
      <div className="grid md:grid-cols-[1fr_minmax(0,20rem)] lg:grid-cols-[1fr_minmax(0,24rem)]">
        <div className="min-w-0 p-6 pb-0 md:p-10 md:pb-6" style={{ containerType: "inline-size" } as CSSProperties}>
          <BackButton onClick={() => navigate(`/models${gallery.search}`)} className="-mt-2">All models</BackButton>
          <h1 className="md-name mt-5 font-bold">{model.name}</h1>
          <p className="mt-5 max-w-xl text-xl font-semibold leading-snug text-pretty">{model.styleSummary}</p>
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-lg font-bold tabular-nums">
            {model.country && <Link href={`/models?country=${model.country}`} className="rounded underline decoration-2 underline-offset-4 hover:decoration-4"><span aria-hidden="true">{flag(model.country)} </span>{countryName(model.country)}</Link>}
            <span className="capitalize">{room}</span><span>{patterns(model.patternCount)}</span><span>{model.contentCount} {model.contentCount === 1 ? "resource" : "resources"}</span>{model.isCustom && <span>Yours</span>}
          </p>
        </div>
        <div className="relative mx-auto h-52 w-52 self-end md:h-full md:min-h-72 md:w-full">
          <Person bust {...portrait(model)} emotion={face} speaking={arc.length > 0} className="absolute bottom-0 left-1/2 h-[112%] max-h-104 -translate-x-1/2 translate-y-[7%]" />
        </div>
      </div>
      {arc.length > 0 && (
        <div className="bg-[var(--hue)] relative p-3 pt-0 md:p-5 md:pt-0">
          <ol className="grid gap-1.5 sm:auto-cols-fr sm:grid-flow-col" aria-label={`How ${model.name} builds a message`}>
            {arc.map((step, i) => (
              <li key={i} className="grid">
                <button type="button" className="md-act" aria-pressed={act === i} onClick={() => { setAct(i); setHeld(true); }}>{step}</button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </header>
  );
}
