import { useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2, Play, RotateCcw, Trash2, Trophy } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { Person } from "@/components/practice/person";
import { BackButton, scoreColor } from "@/components/practice/ui";
import { roomLook } from "./look";
import { Room } from "./room";
import { canContinue, deleteSession, listSessions, repliesIn, SAVED_SESSIONS, type SavedSession } from "./saved";
import { ScorePanel } from "./score";
import { Transcript } from "./transcript";

export function useSavedSessions(): SavedSession[] {
  return useQuery({ queryKey: SAVED_SESSIONS, queryFn: listSessions, networkMode: "always" }).data ?? [];
}

const when = (time: number) => new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const replies = (s: SavedSession) => { const n = repliesIn(s.messages); return `${n} ${n === 1 ? "reply" : "replies"}`; };
const titleOf = ({ config }: SavedSession) => config.subScenario || config.arenaType;

// ─── Lists ────────────────────────────────────────────────────────────────────

const FIRST = 6;

function SessionCard({ session, onOpen }: { session: SavedSession; onOpen: () => void }) {
  const { hue, icon: Icon } = roomLook(session.arenaId);
  const { config, scores } = session;
  return (
    <button type="button" onClick={onOpen} className="ar-scene group flex h-full w-full flex-col rounded-3xl bg-card p-5 text-left" style={{ "--hue": hue } as CSSProperties}>
      <span className="flex w-full items-start justify-between gap-3">
        <span className="flex min-w-0 items-start gap-3">
          <Icon className="mt-0.5 h-6 w-6 shrink-0 text-[var(--hue)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="line-clamp-2 text-lg font-bold leading-tight">{titleOf(session)}</span>
            <span className="block truncate text-sm text-muted-foreground first-letter:uppercase">{config.arenaType}</span>
          </span>
        </span>
        {scores
          ? <span className="text-4xl font-bold leading-none tracking-tight" aria-label={`Score ${scores.overall}`}>{scores.overall}</span>
          : <span className="flex shrink-0 -space-x-2" aria-hidden="true">{config.participants.slice(0, 3).map((p, i) => <Person key={p.id} color={p.color} index={i} className="h-8 w-8" />)}</span>}
      </span>
      <span className="mb-4 mt-5 flex h-10 w-full items-end gap-1.5">
        {scores ? Object.entries(scores.breakdown).map(([skill, v]) => (
          <span key={skill} title={`${skill}: ${v}`} className="flex h-full flex-1 items-end rounded-[4px] bg-muted">
            <span className="w-full rounded-[4px]" style={{ height: `${v}%`, background: scoreColor(v) }} />
          </span>
        )) : <span className="font-semibold">{canContinue(session) ? "Unfinished. Carry on where you left it." : "Finished. Get your score."}</span>}
      </span>
      <span className="mt-auto flex w-full items-center gap-x-4 text-sm text-muted-foreground">
        <span>{when(session.updatedAt)}</span>
        <span>{replies(session)}</span>
        <ArrowRight className="ar-go ml-auto h-10 w-10 shrink-0 rounded-full p-2.5" aria-hidden="true" />
      </span>
    </button>
  );
}

export function PastSessions({ title, sessions, onOpen, id }: {
  title: string; sessions: SavedSession[]; onOpen: (session: SavedSession) => void; id?: string;
}) {
  const [all, setAll] = useState(false);
  if (!sessions.length) return null;
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
      <p className="mt-1 text-muted-foreground">Saved in this browser. Only you can see them.</p>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(all ? sessions : sessions.slice(0, FIRST)).map((s) => <li key={s.key}><SessionCard session={s} onOpen={() => onOpen(s)} /></li>)}
      </ul>
      {!all && sessions.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="mt-5 min-h-12 rounded-full bg-card px-6 font-bold transition-colors hover:bg-muted">Show all {sessions.length}</button>
      )}
    </section>
  );
}

// ─── One past session ─────────────────────────────────────────────────────────

const ACTION = "inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-lg font-bold transition-colors disabled:opacity-60";

export function PastSessionScreen({ session, backTo, starting, onBack, onContinue, onScore, onAgain }: {
  session: SavedSession; backTo: string; starting: boolean;
  onBack: () => void; onContinue: () => void; onScore: () => Promise<void>; onAgain: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteSession(session.key),
    onSuccess: () => { void client.invalidateQueries({ queryKey: SAVED_SESSIONS }); onBack(); },
  });
  const score = useMutation({ mutationFn: onScore });
  const { config, scores } = session;
  const open = canContinue(session);
  const again = starting ? "Setting the scene…" : "Run it again";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <BackButton onClick={onBack} className="text-muted-foreground hover:text-foreground">{backTo}</BackButton>
        <p className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
          {when(session.updatedAt)}
          <button type="button" onClick={() => setAsking(true)} aria-label="Delete this session" title="Delete this session" className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-card hover:text-foreground">
            <Trash2 className="h-5 w-5" />
          </button>
        </p>
      </div>

      <div className="space-y-4">
        {scores ? <ScorePanel scores={scores} config={config} again={again} busy={starting} onRestart={onAgain} /> : (
          <>
            <Room scene={config.scene} participants={config.participants} names className="ar-open h-[240px] rounded-[2rem] md:h-[300px]" />
            <header className="py-4">
              <h1 className="text-4xl font-bold leading-[0.95] tracking-tight text-balance md:text-6xl">{titleOf(session)}</h1>
              <p className="mt-4 text-lg text-muted-foreground"><span className="inline-block first-letter:uppercase">{config.arenaType}</span> · {replies(session)}, not scored yet</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {open && <button type="button" onClick={onContinue} disabled={score.isPending} className={`${ACTION} bg-primary text-[#0D0D0D] hover:bg-secondary`}><Play className="h-5 w-5 fill-current" aria-hidden="true" /> Carry on</button>}
                <button type="button" onClick={() => score.mutate()} disabled={score.isPending} className={`${ACTION} ${open ? "bg-card hover:bg-muted" : "bg-primary text-[#0D0D0D] hover:bg-secondary"}`}>
                  {score.isPending ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Scoring…</> : <><Trophy className="h-5 w-5" aria-hidden="true" /> Get score</>}
                </button>
                <button type="button" onClick={onAgain} disabled={starting || score.isPending} className={`${ACTION} bg-card hover:bg-muted`}>
                  {starting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-5 w-5" aria-hidden="true" />} {again}
                </button>
              </div>
            </header>
          </>
        )}
        <Transcript messages={session.messages} config={config} />
      </div>

      {asking && (
        <Confirm title="Delete this session?" action="Delete it" busy={remove.isPending} onConfirm={() => remove.mutate()} onClose={() => setAsking(false)}>
          The conversation{scores ? " and its score" : ""} will be gone for good.
        </Confirm>
      )}
    </div>
  );
}
