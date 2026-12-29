import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Light through a glass prism, drawn on the graphics card. White light goes in on the left, and
 * comes out on the right as every colour, or as only one.
 */
export type Light = {
  /** How bright the white beam is, and how bright the colours are. 0 to 1. */
  beam: number; colours: number;
  /** How far the colours fan out. The surer you are, the narrower. */
  spread: number;
  /** One colour instead of all of them. */
  only?: string;
  /** Where the prism is, as parts of the width and height, and its size. */
  x: number; y: number; size: number;
};

const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }";
const FRAGMENT = `
precision highp float;
uniform vec2 res, at, look;
uniform float time, size, beam, colours, spread, one;
uniform vec3 hue;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float line(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.));
}
/* An upright triangle around 0,0 whose sides are 2 long. Negative inside. */
float triangle(vec2 p) {
  const float k = 1.7320508;
  p.x = abs(p.x) - 1.; p.y += 1. / k;
  if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.;
  p.x -= clamp(p.x, -2., 0.);
  return -length(p) * sign(p.y);
}
vec3 rainbow(float t) {
  vec3 c = mix(vec3(1., .13, .10), vec3(1., .36, .06), smoothstep(.0, .18, t));
  c = mix(c, vec3(1., .72, .08), smoothstep(.16, .36, t));
  c = mix(c, vec3(.16, .86, .36), smoothstep(.34, .54, t));
  c = mix(c, vec3(.08, .66, .98), smoothstep(.52, .70, t));
  c = mix(c, vec3(.30, .30, 1.), smoothstep(.68, .84, t));
  return mix(c, vec3(.72, .22, 1.), smoothstep(.82, 1., t));
}
void main() {
  vec2 p = (gl_FragCoord.xy - at * res) / size;
  float d = triangle(p);
  float outside = smoothstep(-.01, .02, d);
  vec3 c = vec3(0.);

  /* In: a white beam to the middle of the left face. */
  vec2 enter = vec2(-.55, .2), leave = vec2(.55, .2);
  vec2 dir = normalize(vec2(1., .42));
  vec2 e = p - enter;
  float along = dot(e, dir), off = abs(dot(e, vec2(-dir.y, dir.x)));
  float dust = .72 + .5 * noise(vec2(along * 2.2 - time * .25, off * 14.));
  c += outside * step(p.x, 0.) * smoothstep(.12, -.02, along) * beam
     * (vec3(1.) * exp(-off * off / .0009) * 1.5 + vec3(.72, .82, 1.) * exp(-off / .07) * .3 * dust);

  /* Through: it starts to come apart. */
  vec2 q = p - enter;
  float part = (.5 - q.y / max(q.x, .001) / .2);
  float within = smoothstep(.0, .12, part) * smoothstep(1., .88, part);
  vec3 split = one > .5 ? hue : rainbow(clamp(part, 0., 1.));
  c += (1. - outside) * step(0., q.x) * within * mix(vec3(1.), split, clamp(q.x * .9, 0., 1.) * colours) * max(beam * .32, colours * .55);

  /* Out: a fan of colour. */
  vec2 source = vec2(.22, .2);
  vec2 o = p - source;
  float angle = atan(o.y, o.x), far = length(o);
  float wide = mix(.16, .62, spread) * mix(1., .42, one);
  float t = (.10 - .24 * (spread - .4) + wide * .28 - angle) / wide;
  float soft = .10 + .08 * one;
  float inside = smoothstep(-soft * .5, soft, t) * smoothstep(1. + soft * .5, 1. - soft, t);
  float haze = exp(-pow(max(abs(t - .5) - .5, 0.) * wide * 7., 1.)) * .16;
  float streak = .74 + .34 * noise(vec2(angle * 90., far * .5 - time * .12)) + .2 * noise(vec2(angle * 26. + 7., far * 1.1 - time * .2));
  vec3 ray = one > .5 ? hue * (1. - .55 * abs(t - .5)) : rainbow(clamp(t, 0., 1.));
  c += outside * step(0., p.x) * smoothstep(.0, .5, far) * ray * (inside * streak + haze) * colours * 1.5 / (1. + far * .13);

  /* The glass, with its back edge a little behind. */
  vec2 shift = vec2(.17, .11) + look * vec2(.07, .05);
  float back = triangle((p - shift) / .93) * .93;
  vec2 A = vec2(0., 1.1547), B = vec2(-1., -.5774), C = vec2(1., -.5774);
  float edges = min(line(p, A, A * .93 + shift), min(line(p, B, B * .93 + shift), line(p, C, C * .93 + shift)));
  float sheen = .5 + .5 * sin(p.x * 2.4 - p.y * 1.7 + time * .35 + look.x * 1.5);
  vec3 cold = vec3(.62, .76, 1.);
  c += (1. - outside) * (cold * .030 + cold * exp(min(d, 0.) * 11.) * .20 * sheen);
  c += cold * exp(-abs(d) * 85.) * (.35 + .55 * sheen);
  c += cold * (exp(-abs(back) * 110.) * .16 + exp(-edges * 110.) * .16);
  c += vec3(1.) * exp(-length(p - enter) * 16.) * beam * .7;
  c += (one > .5 ? hue : vec3(1., .9, .8)) * exp(-length(p - leave) * 13.) * colours * .5;

  /* The colours light the room a little. */
  c += (one > .5 ? hue : vec3(.35, .30, .55)) * colours * .05 * exp(-length(p - vec2(2.5, -.4)) * .35);
  c = 1. - exp(-c * 1.35);
  c += vec3(.028, .028, .036) + (hash(gl_FragCoord.xy + fract(time)) - .5) / 160.;
  gl_FragColor = vec4(c, 1.);
}`;

function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  return (name: string) => gl.getUniformLocation(program, name);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.7);

export function Stage({ light, className }: { light: Light; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(light);
  wanted.current = light;
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    const uniform = gl && build(gl);
    // Without it there's still a dark room, and everything in it works.
    if (!gl || !uniform) return;
    const u = Object.fromEntries(["res", "at", "look", "time", "size", "beam", "colours", "spread", "one", "hue"].map((n) => [n, uniform(n)]));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = { ...wanted.current, hue: rgb(wanted.current.only ?? "#ffffff"), lookX: 0, lookY: 0 };
    // The light comes up as you arrive.
    if (!still) { now.beam = 0; now.colours = 0; }
    const pointer = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    let seen = true;

    const draw = (ms: number) => {
      const to = wanted.current;
      const k = still ? 1 : 1 - Math.exp(-Math.min(0.1, (ms - last) / 1000) * 3.2);
      last = ms;
      for (const key of ["beam", "colours", "spread", "x", "y", "size"] as const) now[key] += (to[key] - now[key]) * k;
      if (to.only) { const hue = rgb(to.only); now.hue = now.only ? now.hue.map((v, i) => v + (hue[i] - v) * k) : hue; }
      now.only = to.only;
      now.lookX += (pointer.x - now.lookX) * k;
      now.lookY += (pointer.y - now.lookY) * k;

      // The light is soft, so it doesn't need every pixel of a sharp screen.
      const sharp = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.round(canvas.clientWidth * sharp);
      const height = Math.round(canvas.clientHeight * sharp);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); }
      gl.uniform2f(u.res, width, height);
      gl.uniform2f(u.at, now.x, 1 - now.y);
      gl.uniform2f(u.look, now.lookX, -now.lookY);
      gl.uniform1f(u.time, still ? 4 : ms / 1000);
      gl.uniform1f(u.size, now.size * Math.min(height, width * 1.25));
      for (const key of ["beam", "colours", "spread"] as const) gl.uniform1f(u[key], now[key]);
      gl.uniform1f(u.one, now.only ? 1 : 0);
      gl.uniform3f(u.hue, now.hue[0], now.hue[1], now.hue[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && seen) frame = requestAnimationFrame(draw);
    };
    const start = () => { cancelAnimationFrame(frame); last = performance.now(); frame = requestAnimationFrame(draw); };
    redraw.current = still ? start : undefined;
    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) start(); });
    watch.observe(canvas);
    const size = new ResizeObserver(() => { if (still) start(); });
    size.observe(canvas);
    const move = (e: PointerEvent) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); size.disconnect(); window.removeEventListener("pointermove", move); };
  }, []);

  useEffect(() => redraw.current?.(), [light]);

  return <canvas ref={ref} className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} aria-hidden="true" />;
}
