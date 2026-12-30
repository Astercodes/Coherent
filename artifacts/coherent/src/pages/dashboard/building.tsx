import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { DashboardSummary } from "@workspace/api-client-react";
import { Flame } from "lucide-react";
import { Link } from "wouter";
import { formatScore } from "@/components/layout/states";
import { Person } from "@/components/practice/person";
import { useCountUp, useWatchPointer } from "@/components/practice/ui";
import { readStored } from "@/lib/stored";
import { ownFace } from "@/pages/portfolio/pass";
import { finishedThoughts } from "@/pages/prism/saved";
import { PLANS_KEY } from "@/pages/scenario/plans";
import { piecesWritten } from "@/pages/writing/saved";
import { FLOORS, ROOMS, floorOf, isNew, signFor, type Kept, type Room } from "./look";
import { SCENES, type SceneId } from "./scenes";

/** Takes you to a section further down the page. */
const jumpTo = (id: string) => ({
  href: `#${id}`,
  onClick: (e: MouseEvent) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" }); },
});

function Window({ room, index, sign, lit, onEnter }: { room: Room; index: number; sign: string; lit: boolean; onEnter: () => void }) {
  const [near, setNear] = useState(false);
  const enter = () => { setNear(true); onEnter(); };
  return (
    <Link
      href={room.href}
      className="db-room"
      data-lit={lit || undefined}
      style={{ "--hue": room.hue, "--i": index } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") enter(); }}
      onPointerLeave={() => setNear(false)}
      onFocus={enter}
      onBlur={() => setNear(false)}
    >
      <svg viewBox="0 0 240 120" className="db-scene" aria-hidden="true">{SCENES[room.id](lit || near)}</svg>
      <span className="db-name">{room.label}</span>
      <span className="db-sign">{sign}</span>
    </Link>
  );
}

/** The app as a building with a room for each screen. The lift goes to whichever floor you're looking at. */
export function Building({ summary }: { summary: DashboardSummary }) {
  const ref = useRef<HTMLElement>(null);
  useWatchPointer(ref);
  const [kept] = useState<Kept>(() => ({ scenario: readStored(PLANS_KEY, 0), prism: finishedThoughts(), writing: piecesWritten() }));
  const areas = new Map(summary.areas.map((a) => [a.area as string, a]));
  const isLit = (id: string) => (id in kept ? !!kept[id as SceneId] : !!areas.get(id)?.used);
  const lights = ROOMS.filter((r) => isLit(r.id)).length;

  // You wait on the floor you used last.
  const [floor, setFloor] = useState(() => floorOf(summary.recentActivity[0]?.area ?? "simulations"));
  const score = useCountUp(summary.communicationScore);
  const { weeklyTrend: trend, streakDays: streak } = summary;

  return (
    <header ref={ref} className="db-street ar-flood text-[#0D0D0D] [--hue:#FF4D2E]">
      <div className="db-sky">
        <div className="db-words">
          <h1 className="db-title font-bold">{isNew(summary) ? "Welcome" : "Welcome back"}</h1>
          <p className="mt-5 max-w-sm text-lg font-semibold leading-snug text-pretty md:mb-9">
            {lights === 0 ? `${ROOMS.length} rooms to practice in. Use one, and its light comes on.`
              : lights === ROOMS.length ? `All ${lights} rooms are lit. You've used everything here.`
              : `${lights} of ${ROOMS.length} rooms lit. Use a new one, and its light comes on.`}
          </p>
        </div>
        <div className="db-roof">
          <a {...jumpTo("skills")} className="db-board bg-white" style={{ "--i": 0 } as CSSProperties}>
            <span className="font-bold leading-tight md:text-lg">Overall score</span>
            <span className="db-figure">{formatScore(score)}</span>
            <span className="font-semibold leading-tight">{!summary.communicationScore ? "Finish one to get it" : trend ? `${trend > 0 ? "Up" : "Down"} ${Math.abs(trend)} this week` : "Out of 100"}</span>
          </a>
          <a {...jumpTo("week")} className="db-board bg-[#FFC72C]" style={{ "--i": 1 } as CSSProperties}>
            <span className="flex items-center justify-between gap-1 font-bold leading-tight md:text-lg">Day streak <Flame className="db-flame h-6 w-6" data-on={streak > 0 || undefined} aria-hidden="true" /></span>
            <span className="db-figure">{streak}</span>
            <span className="font-semibold leading-tight">{!streak ? "Practice to start it" : summary.week.at(-1)?.count ? "Done for today" : "Practice to keep it"}</span>
          </a>
        </div>
      </div>

      <nav className="db-building" aria-label="All rooms">
        <div className="db-shaft" aria-hidden="true">
          <div className="db-lift" style={{ "--floor": floor } as CSSProperties}>
            <span className="db-cable" />
            <span className="db-car"><Person bust color="#FF4D2E" index={1} emotion={ownFace(summary.communicationScore)} className="db-you" /></span>
          </div>
        </div>
        {FLOORS.map(({ label, rooms }, i) => (
          <section key={label} className="db-floor" aria-label={label}>
            <h2 className="db-slab">{label}</h2>
            <div className="db-rooms" style={{ "--rooms": rooms.length } as CSSProperties}>
              {rooms.map((room) => <Window key={room.id} room={room} index={ROOMS.indexOf(room)} lit={isLit(room.id)} sign={signFor(room.id, areas.get(room.id), kept)} onEnter={() => setFloor(i)} />)}
            </div>
          </section>
        ))}
      </nav>
    </header>
  );
}
