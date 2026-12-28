import { useEffect, useMemo, useRef, useState } from "react";
import { geoCentroid, geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "world-atlas/countries-110m.json";
import { above, findPlace, PLACES, type Place } from "@workspace/world-desks";

const LAND = (feature(atlas as unknown as Topology, atlas.objects.countries as unknown as GeometryCollection) as FeatureCollection<Geometry, { name: string }>).features;
const byNumeric = new Map(PLACES.filter((p) => p.numeric).map((p) => [p.numeric, p]));
/** The map has no code for Kosovo, and draws two regions apart from the countries they are in. */
const BY_NAME: Record<string, string> = { Kosovo: "xk", "N. Cyprus": "cy", Somaliland: "so", Antarctica: "antarctica" };

const SHAPES = LAND.map((shape: Feature<Geometry, { name: string }>) => {
  const place = byNumeric.get(Number(shape.id)) ?? findPlace(BY_NAME[shape.properties.name]);
  return { shape, place, inside: new Set(place ? [place.id, ...above(place).map((p) => p.id)] : []), centre: geoCentroid(shape) };
});
const GRID = geoGraticule10();

const SIZE = 720;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The shortest way round from one angle to another. */
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

/**
 * A globe you can spin. It turns to the place you're reading about, and a tap on a
 * country opens its news. `pins` are the countries in today's stories.
 */
export default function Globe({ place, pins, onPick, className }: { place: Place; pins: string[]; onPick: (id: string) => void; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [over, setOver] = useState<Place | null>(null);
  const view = useRef({ rotate: [-place.at[0], -place.at[1] * 0.7] as [number, number], held: false, busyUntil: 0, over: null as string | null, dirty: true });
  const projection = useMemo(() => geoOrthographic().translate([SIZE / 2, SIZE / 2]).scale(SIZE / 2 - 8).clipAngle(90), []);
  const marks = useMemo(() => [...new Set(pins)].map((id) => findPlace(id)).filter((p): p is Place => Boolean(p)), [pins]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return undefined;
    const path = geoPath(projection, ctx);
    const v = view.current;
    const still = reduced();
    const target: [number, number] = [-place.at[0], Math.max(-55, Math.min(55, -place.at[1] * 0.8))];
    v.dirty = true;
    v.busyUntil = 0;
    let arrived = false;
    let frame = 0;
    let seen = true;
    let last = performance.now();
    const visible = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
    visible.observe(canvas.current!);

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const step = Math.min(50, now - last);
      last = now;
      if (!seen) return;
      if (!v.held && now > v.busyUntil) {
        if (!arrived) {
          const dx = turn(v.rotate[0], target[0]);
          const dy = target[1] - v.rotate[1];
          const pull = still ? 1 : 1 - Math.exp(-step / 190);
          v.rotate = [v.rotate[0] + dx * pull, v.rotate[1] + dy * pull];
          arrived = Math.abs(dx) + Math.abs(dy) < 0.3;
          v.dirty = true;
        } else if (place.kind === "world" && !still) {
          v.rotate = [v.rotate[0] + step * 0.006, v.rotate[1]];
          v.dirty = true;
        }
      }
      if (!v.dirty && !marks.length) return;
      if (!v.dirty && still) return;
      v.dirty = false;

      projection.rotate([v.rotate[0], v.rotate[1], 0]);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.beginPath(); path({ type: "Sphere" }); ctx.fillStyle = "#0D0D0D"; ctx.fill();
      ctx.beginPath(); path(GRID); ctx.strokeStyle = "rgba(255,255,255,0.09)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.lineJoin = "round";
      const middle: [number, number] = [-v.rotate[0], -v.rotate[1]];
      for (const { shape, place: at, inside } of SHAPES) {
        const chosen = place.kind !== "world" && inside.has(place.id);
        ctx.beginPath(); path(shape);
        ctx.fillStyle = at && at.id === v.over ? "#FFFFFF" : chosen ? "#FF4D2E" : place.kind === "world" ? "#59F0A7" : "#2F7F5B";
        ctx.fill();
        ctx.strokeStyle = "#0D0D0D"; ctx.lineWidth = 1.4; ctx.stroke();
      }
      const pulse = still ? 0.4 : (now % 1800) / 1800;
      // A country too small for the map still gets a mark.
      const small = place.kind === "country" && !SHAPES.some((s) => s.place?.id === place.id) && !marks.some((m) => m.id === place.id) ? [place] : [];
      for (const mark of [...marks, ...small]) {
        if (geoDistance(mark.at, middle) > 1.45) continue;
        const [x, y] = projection(mark.at)!;
        ctx.beginPath(); ctx.arc(x, y, 9 + pulse * 22, 0, 7); ctx.strokeStyle = `rgba(255,199,44,${1 - pulse})`; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fillStyle = "#FFC72C"; ctx.fill(); ctx.strokeStyle = "#0D0D0D"; ctx.lineWidth = 3; ctx.stroke();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); visible.disconnect(); };
  }, [place, marks, projection]);

  const start = useRef<{ x: number; y: number; rotate: [number, number]; moved: boolean } | null>(null);

  const placeAt = (e: { clientX: number; clientY: number }): Place | null => {
    const box = canvas.current!.getBoundingClientRect();
    const point: [number, number] = [((e.clientX - box.left) / box.width) * SIZE, ((e.clientY - box.top) / box.height) * SIZE];
    if (Math.hypot(point[0] - SIZE / 2, point[1] - SIZE / 2) > SIZE / 2 - 8) return null;
    const near = marks.find((m) => { const at = projection(m.at); return at && geoDistance(m.at, projection.invert!(point)!) < 0.12 && Math.hypot(at[0] - point[0], at[1] - point[1]) < 18; });
    if (near) return near;
    const at = projection.invert!(point);
    return (at && SHAPES.find((s) => geoContains(s.shape, at))?.place) ?? null;
  };

  const point = (found: Place | null) => {
    if ((found?.id ?? null) === view.current.over) return;
    view.current.over = found?.id ?? null;
    view.current.dirty = true;
    setOver(found);
  };

  return (
    <div className={className}>
      <canvas
        ref={canvas}
        width={SIZE}
        height={SIZE}
        aria-hidden="true"
        className="block aspect-square w-full touch-pan-y select-none"
        style={{ cursor: over ? "pointer" : "grab" }}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY, rotate: view.current.rotate, moved: false };
          view.current.held = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const from = start.current;
          if (!from) { if (e.pointerType === "mouse") point(placeAt(e)); return; }
          const dx = e.clientX - from.x;
          const dy = e.clientY - from.y;
          if (!from.moved && Math.hypot(dx, dy) < 6) return;
          from.moved = true;
          point(null);
          const degrees = 150 / e.currentTarget.clientWidth;
          view.current.rotate = [from.rotate[0] + dx * degrees, Math.max(-80, Math.min(80, from.rotate[1] - dy * degrees))];
          view.current.dirty = true;
        }}
        onPointerUp={(e) => {
          const tapped = start.current && !start.current.moved;
          start.current = null;
          view.current.held = false;
          // It stays where you left it for a while.
          view.current.busyUntil = performance.now() + (tapped ? 0 : 6000);
          const found = tapped ? placeAt(e) : null;
          if (found) onPick(found.id);
        }}
        onPointerCancel={() => { start.current = null; view.current.held = false; }}
        onPointerLeave={() => point(null)}
      />
      <p className="mt-2 min-h-6 text-center text-sm font-bold" aria-hidden="true">{over ? over.name : place.kind === "world" ? "Tap a country, or drag to spin" : place.name}</p>
    </div>
  );
}
