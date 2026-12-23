import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Person, restingFace } from "@/components/practice/person";
import { cn } from "@/lib/utils";
import { EMOTION_CONFIG, SCENE_CONFIGS, type EmotionState, type Participant, type SceneType } from "./data";
import type { FloatingReaction } from "./types";

// ─── Backdrops ────────────────────────────────────────────────────────────────

type Backdrop = { wall: string; table: string; art: ReactNode };

const lines = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

/** One flat illustration per scene, drawn on a 400 × 240 wall. */
const BACKDROPS: Record<SceneType, Backdrop> = {
  boardroom: {
    wall: "#4B1A10", table: "#2A0E08",
    art: (
      <>
        {[30, 148, 266].map((x) => <rect key={x} x={x} y="22" width="104" height="120" fill="#FFB43A" />)}
        <circle cx="318" cy="66" r="24" fill="#FFE9A8" />
        <path d="M30 142V96h20V72h22v34h16V84h24v58zM148 142v-60h26v24h18V58h22v48h16v-14h22v50zM266 142v-34h22V92h20v26h20V98h24v44z" fill="#B23A1E" />
      </>
    ),
  },
  stage: {
    wall: "#1C0A07", table: "#FF4D2E",
    art: (
      <>
        <path d="M200-20L70 240h260z" fill="#FFC72C" opacity=".16" className="ar-beam" />
        <path d="M60-20L20 240h200zM340-20L180 240h200z" fill="#FF8A3D" opacity=".14" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${i * 24} 0h24v${240 - i * 26}q-12 10-24 0z`} fill={i % 2 ? "#C9331A" : "#FF4D2E"} />)}
        {[0, 1, 2].map((i) => <path key={i} d={`M${376 - i * 24} 0h24v${240 - i * 26}q-12 10-24 0z`} fill={i % 2 ? "#C9331A" : "#FF4D2E"} />)}
      </>
    ),
  },
  office: {
    wall: "#15386F", table: "#0C2145",
    art: (
      <>
        <rect x="40" y="20" width="150" height="118" fill="#9AD4FF" />
        {lines(7, (i) => <rect key={i} x="40" y={24 + i * 16} width="150" height="7" fill="#15386F" opacity=".55" />)}
        <rect x="248" y="34" width="60" height="78" fill="#FFC72C" />
        <circle cx="278" cy="66" r="15" fill="#FF4D2E" />
        <path d="M346 150c-22-24-20-62-8-84 12 22 16 58 8 84zM350 150c0-26 12-48 34-58 2 26-10 50-34 58z" fill="#2FBF8F" />
      </>
    ),
  },
  conference: {
    wall: "#3A2480", table: "#21134F",
    art: (
      <>
        <rect x="78" y="18" width="244" height="112" rx="4" fill="#F4F1FF" />
        <path d="M104 100l40-30 34 16 46-42" fill="none" stroke="#FF4D2E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="ar-draw" pathLength="1" />
        <rect x="246" y="40" width="28" height="28" fill="#FFC72C" />
        <rect x="280" y="40" width="28" height="28" fill="#5AA2FF" />
        <rect x="246" y="74" width="28" height="28" fill="#3DDC9F" />
      </>
    ),
  },
  "interview-room": {
    wall: "#2C2F86", table: "#191B52",
    art: (
      <>
        <path d="M40 240V30h84v210z" fill="#8B95FF" />
        <circle cx="110" cy="136" r="5" fill="#FFC72C" />
        <circle cx="286" cy="66" r="36" fill="#F4F1FF" />
        <path d="M286 44v22l16 10" fill="none" stroke="#0D0D0D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  casual: {
    wall: "#7A4300", table: "#4A2800",
    art: (
      <>
        <path d="M200 74L90 240h220z" fill="#FFD35C" opacity=".28" />
        <path d="M200 0v44" stroke="#FFD35C" strokeWidth="3" />
        <path d="M160 78a40 36 0 0 1 80 0z" fill="#FFC72C" />
        <rect x="24" y="80" width="92" height="7" fill="#FF8A3D" />
        <rect x="34" y="46" width="14" height="34" fill="#FF4D2E" /><rect x="50" y="38" width="12" height="42" fill="#3DDC9F" /><rect x="64" y="50" width="16" height="30" fill="#F4F1FF" />
        <rect x="290" y="38" width="82" height="60" fill="#FF8A3D" /><path d="M290 98l28-32 18 18 14-12 22 26z" fill="#7A4300" />
      </>
    ),
  },
  "press-room": {
    wall: "#7C1509", table: "#3D0A04",
    art: (
      <>
        {lines(18, (i) => (
          <g key={i} transform={`translate(${34 + (i % 6) * 66 + (Math.floor(i / 6) % 2) * 20} ${34 + Math.floor(i / 6) * 52})`} fill="none" stroke="#FF4D2E" strokeWidth="4">
            <circle r="13" /><circle r="3" fill="#FF4D2E" />
          </g>
        ))}
        {[[70, 40], [320, 70], [210, 24]].map(([x, y], i) => (
          <path key={i} d="M0-34L6-6 34 0 6 6 0 34-6 6-34 0-6-6z" fill="#FFF6DC" className="ar-flash" style={{ "--x": `${x}px`, "--y": `${y}px`, animationDelay: `${i * 1.3}s` } as CSSProperties} />
        ))}
      </>
    ),
  },
  classroom: {
    wall: "#0F5A45", table: "#083528",
    art: (
      <>
        <rect x="60" y="18" width="280" height="116" fill="#0A3B2D" stroke="#FFC72C" strokeWidth="7" />
        <path d="M96 100V56M96 100h64M96 96c20-2 40-14 56-44" fill="none" stroke="#EAFBF3" strokeWidth="4" strokeLinecap="round" className="ar-draw" pathLength="1" />
        <circle cx="232" cy="74" r="25" fill="none" stroke="#FF8A3D" strokeWidth="4" /><path d="M282 98l22-44 22 44z" fill="none" stroke="#5AA2FF" strokeWidth="4" />
      </>
    ),
  },
  "event-hall": {
    wall: "#54208A", table: "#311152",
    art: (
      <>
        <path d="M-10 20Q95 96 200 26T410 26" fill="none" stroke="#EE7BFF" strokeWidth="2.5" />
        <path d="M-10 66Q95 142 200 72T410 72" fill="none" stroke="#EE7BFF" strokeWidth="2.5" opacity=".5" />
        {[[30, 43], [70, 58], [112, 58], [154, 45], [244, 16], [290, 7], [338, 9], [380, 18]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y + 9} r="8" fill={["#FFC72C", "#FF4D2E", "#FF7AB8", "#35D4EE"][i % 4]} className="ar-bulb" style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
      </>
    ),
  },
  outdoor: {
    wall: "#2C9CC4", table: "#12573F",
    art: (
      <>
        <circle cx="308" cy="58" r="34" fill="#FFC72C" />
        <path d="M-10 170Q80 90 190 150T410 120v130H-10z" fill="#3DDC9F" />
        <path d="M-10 200Q130 130 260 180t150-10v80H-10z" fill="#1C8C62" />
      </>
    ),
  },
  custom: {
    wall: "#FF4D2E", table: "#8F2110",
    art: <>{[40, 80, 120, 160, 200].map((r) => <circle key={r} cx="200" cy="130" r={r} fill="none" stroke="#FFC72C" strokeWidth="3" />)}</>,
  },
};

export const sceneConfig = (scene: string) => SCENE_CONFIGS[scene as SceneType] ?? SCENE_CONFIGS.office;

// ─── Room ─────────────────────────────────────────────────────────────────────


/**
 * A scene with its people behind the table. They follow the pointer with their eyes,
 * or, once someone speaks, look at the speaker. Without `emotions` they wear their resting face.
 */
export function Room({
  scene, participants, emotions, speakingId = null, pulsingId = null, floating = [], names = false, thinking = false, className, children,
}: {
  scene: string;
  participants: Participant[];
  emotions?: Record<string, EmotionState>;
  speakingId?: string | null;
  pulsingId?: string | null;
  floating?: FloatingReaction[];
  names?: boolean;
  thinking?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const castRef = useRef<HTMLDivElement>(null);
  const { wall, table, art } = BACKDROPS[scene as SceneType] ?? BACKDROPS.office;
  const n = participants.length;
  const speaker = participants.findIndex((p) => p.id === speakingId);

  const eachPerson = (apply: (el: HTMLElement) => void) =>
    castRef.current?.querySelectorAll<HTMLElement>("[data-person]").forEach(apply);

  const follow = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    eachPerson((el) => {
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left - box.width / 2) / (box.width * 1.5);
      const y = (e.clientY - box.top - box.height / 3) / box.height;
      el.style.setProperty("--px", String(Math.max(-1, Math.min(1, x))));
      el.style.setProperty("--py", String(Math.max(-1, Math.min(1, y))));
    });
  };
  const rest = () => eachPerson((el) => { el.style.removeProperty("--px"); el.style.removeProperty("--py"); });

  return (
    <div
      className={cn("ar-room relative isolate overflow-hidden", className)}
      style={{ background: wall, "--n": Math.max(n, 1) } as CSSProperties}
      data-live={speaker >= 0 || undefined}
      onPointerMove={follow}
      onPointerLeave={rest}
    >
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {art}
      </svg>
      <div className="ar-dim absolute inset-0" />

      <div ref={castRef} className="ar-cast">
        {participants.map((p, i) => {
          const talking = i === speaker;
          const look = speaker < 0
            ? { "--gx": 0, "--gy": thinking ? -0.9 : 0.25 }
            : { "--gx": talking ? 0 : Math.sign(speaker - i), "--gy": talking ? 0.3 : 0 };
          return (
            <div
              key={p.id}
              data-person=""
              className="ar-seat"
              data-talking={talking || undefined}
              data-pulse={pulsingId === p.id || undefined}
              style={{ ...look, "--i": i, "--who": p.color } as CSSProperties}
            >
              {talking && <><i className="ar-sound" /><i className="ar-sound" /><i className="ar-sound" /></>}
              {floating.filter((r) => r.participantId === p.id).map((r) => (
                <span key={r.id} className="ar-float">{EMOTION_CONFIG[r.emotion as EmotionState]?.label ?? r.emotion}</span>
              ))}
              <Person bust color={p.color} index={i} emotion={emotions ? emotions[p.id] ?? "neutral" : restingFace(p.personality)} speaking={talking} className="h-full w-full" />
            </div>
          );
        })}
      </div>

      <div className="ar-table" style={{ background: table }} data-names={names || undefined}>
        {names && participants.map((p) => (
          <div key={p.id} className="ar-card" data-talking={p.id === speakingId || undefined} style={{ "--who": p.color } as CSSProperties}>
            <b>{p.name}</b>
            <span className="capitalize">
              {p.id === speakingId ? "Speaking" : emotions?.[p.id] && emotions[p.id] !== "neutral" ? EMOTION_CONFIG[emotions[p.id]]?.label : p.role}
            </span>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
