import { useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Plus } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useCountUp } from "@/components/practice/ui";
import { apiFetch } from "@/lib/api";
import { Glyph } from "./glyph";
import { LABS, METRICS, SOURCES, shortDate, type Metrics, type SessionSummary, type Wisdom } from "./look";
import { NewSession } from "./new-session";
import { Sky } from "./sky";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "./observatory.css";

function useList<T>(key: string, path: string) {
  return useQuery<T>({ queryKey: [key], queryFn: async () => (await apiFetch(`/api/observatory/${path}`)).json() as Promise<T> });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Measure({ index, score, active, onActive }: { index: number; score: number; active: boolean; onActive: (i: number | null) => void }) {
  const { label, hue } = METRICS[index];
  const shown = useCountUp(score);
  return (
    <li className="ob-measure" data-on={active || undefined} onPointerEnter={() => onActive(index)} onPointerLeave={() => onActive(null)} style={{ "--hue": hue, "--i": index } as CSSProperties}>
      <span className="text-4xl font-bold leading-none tracking-tight tabular-nums">{shown}</span>
      <span className="mt-1.5 block font-semibold leading-tight">{label}</span>
      <span className="ob-track" aria-hidden="true"><span className="ar-fill block h-full rounded-full" style={{ width: `${score}%`, background: "var(--bar)" }} /></span>
    </li>
  );
}

function Sessions({ sessions }: { sessions: SessionSummary[] }) {
  const groups = { active: sessions.filter((s) => s.status === "active"), completed: sessions.filter((s) => s.status === "completed") };
  const [tab, setTab] = useState<"active" | "completed">(groups.active.length ? "active" : "completed");
  const shown = groups[tab];

  return (
    <section className="rounded-[2rem] bg-card p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Your sessions</h2>
        <div className="flex gap-1 rounded-full bg-muted p-1" role="group" aria-label="Which sessions">
          {(["active", "completed"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="wb-toggle capitalize">
              {t} <span className="tabular-nums">{groups[t].length}</span>
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="py-10 text-lg font-semibold text-white/75">{tab === "active" ? "Nothing in progress." : "No finished sessions yet. Press Complete inside a session when you're done with it."}</p>
      ) : (
        <ul className="mt-5 grid gap-2 md:grid-cols-2">
          {shown.map((s, i) => {
            const { icon: Icon, hue, label } = SOURCES[s.sourceType] ?? SOURCES.text;
            return (
              <li key={s.id} className="ar-rise" style={{ "--i": Math.min(i, 10) } as CSSProperties}>
                <Link href={`/observatory/${s.id}`} className="ob-session group" style={{ "--hue": hue } as CSSProperties}>
                  <span className="ob-session-icon"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words text-lg font-bold leading-tight">{s.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[15px] font-medium opacity-80">
                      {s.status === "completed" && <span className="flex items-center gap-1"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> Done</span>}
                      <span>{label}</span>
                      <span>{s.minedCount} mined</span>
                      <span>{shortDate(s.updatedAt)}</span>
                    </span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Observatory() {
  const [, navigate] = useLocation();
  const client = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [active, setActive] = useState<number | null>(null);

  const { data: sessions = [] } = useList<SessionSummary[]>("observatory-sessions", "sessions");
  const { data: measured } = useList<{ aggregate: Metrics | null; bySession: unknown[] }>("observatory-metrics", "metrics");
  const { data: wisdom = [] } = useList<Wisdom[]>("observatory-wisdom", "wisdom");
  const metrics = measured?.aggregate ?? null;
  const mined = sessions.reduce((sum, s) => sum + s.minedCount, 0);

  return (
    <div className="space-y-4 pb-12">
      <div className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#B98CFF]">
        <div className="grid items-center gap-8 p-6 md:p-10 lg:grid-cols-[1fr_30rem] lg:gap-10">
          <header className="flex h-full flex-col" style={{ containerType: "inline-size" } as CSSProperties}>
            <h1 className="ob-title font-bold">Observatory</h1>
            <p className="mt-6 max-w-md text-lg font-semibold leading-snug text-pretty">
              Study one speech, video or article in depth. Ten labs each train a different part of how you think before you speak.
            </p>
            <div className="mt-auto pt-8">
              {sessions.length > 0 && (
                <p className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-lg font-bold">
                  <span>{plural(sessions.length, "session")}</span>
                  <span>{mined} mined</span>
                  <span>{plural(wisdom.length, "principle")} kept</span>
                </p>
              )}
              <button type="button" className="ar-enter sm:w-auto! sm:px-9" onClick={() => setCreating(true)}>
                <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" /> New session
              </button>
            </div>
          </header>
          <div className="ob-eyepiece">
            <Sky metrics={metrics} active={active} onActive={setActive} className="h-full w-full" />
            {!metrics && measured && <p className="ob-start">Finish a lab, and your thinking map takes shape here.</p>}
          </div>
        </div>
      </div>

      {metrics && (
        <section className="rounded-[2rem] bg-card p-6 md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="text-2xl font-bold tracking-tight">How you think</h2>
            <p className="font-medium text-white/75">Averaged over {plural(measured?.bySession?.length ?? 0, "session")}, out of 100</p>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {METRICS.map((m, i) => <Measure key={m.key} index={i} score={metrics[m.key] ?? 0} active={active === i} onActive={setActive} />)}
          </ul>
        </section>
      )}

      {sessions.length > 0 && <Sessions sessions={sessions} />}

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-2 pb-4 pt-6">
          <h2 className="text-3xl font-bold tracking-tight">Ten labs</h2>
          <p className="font-medium text-white/75">All ten are open in every session</p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {LABS.map((lab, i) => (
            <li key={lab.id} className="ar-rise" style={{ "--i": i } as CSSProperties}>
              <button type="button" onClick={() => setCreating(true)} className="ob-lab" style={{ background: lab.hue }}>
                <Glyph id={lab.id} className="h-16 w-16 lg:h-20 lg:w-20" />
                <span className="lg:mt-auto lg:pt-8">
                  <span className="block text-xl font-bold leading-tight tracking-tight">{lab.name}</span>
                  <span className="mt-1.5 block font-medium leading-snug text-pretty lg:min-h-[4.25rem]">{lab.about}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {wisdom.length > 0 && (
        <section className="rounded-[2rem] bg-[#FFE27A] p-6 text-[#0D0D0D] md:p-10">
          <h2 className="flex items-center gap-3 text-2xl font-bold tracking-tight"><Glyph id="wisdom" className="h-9 w-9" /> Principles you've kept <span className="tabular-nums">{wisdom.length}</span></h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {wisdom.slice(0, 4).map((w) => (
              <li key={w.id}>
                <p className="text-2xl font-bold leading-[1.15] tracking-tight text-pretty">{w.refinedPrinciple || w.rawInsight}</p>
                {w.why && <p className="mt-2 font-medium leading-snug text-pretty">{w.why}</p>}
                {w.nextReviewAt && <p className="mt-2 text-[15px] font-bold">Review on {shortDate(w.nextReviewAt)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <NewSession
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          void client.invalidateQueries({ queryKey: ["observatory-sessions"] });
          navigate(`/observatory/${id}`);
        }}
      />
    </div>
  );
}
