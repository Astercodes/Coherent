import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Line } from "@/pages/arena/types";
import { castVoices } from "@/pages/arena/voice/cast";
import { Listener, SHORTEST } from "@/pages/arena/voice/listener";
import { closeMic, openMic } from "@/pages/arena/voice/mic";
import { Performer } from "@/pages/arena/voice/performer";
import { readAll, writeDown, type Part } from "@/pages/arena/voice/write-down";
import { castable, type Person } from "./data";

/** The two characters' voices, and yours. Nothing you say is sent until you say you've finished. */
export function useVoice(people: Person[]) {
  const performer = useMemo(() => new Performer(castVoices(castable(people))), [people]);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [hearing, setHearing] = useState(false);
  const listener = useRef<Listener | null>(null);
  const parts = useRef<Part[]>([]);
  const meter = useRef<HTMLElement | null>(null);
  const gone = useRef(false);

  /** True once every line has been said. */
  const perform = useCallback(async (lines: Line[], onLine: (line: Line) => void) => {
    const finished = await performer.perform(lines, (line) => { setSpeaking(line.speakerId); onLine(line); });
    if (finished && !gone.current) setSpeaking(null);
    return finished && !gone.current;
  }, [performer]);
  const hush = useCallback(() => { performer.stop(); setSpeaking(null); }, [performer]);

  const hangUp = useCallback(() => {
    closeMic();
    listener.current = null;
    setHearing(false);
  }, []);

  /** Rejects when there's no microphone to use. */
  const listen = useCallback(async () => {
    if (listener.current) return;
    hush();
    const mic = await openMic();
    if (gone.current) { closeMic(); return; }
    const ear = new Listener(mic.rate, {
      level: (level) => meter.current?.style.setProperty("--level", level.toFixed(2)),
      part: (recording) => { parts.current.push({ recording, text: writeDown(recording) }); },
      start: () => {}, end: () => {}, doubt: () => {}, nothing: () => {},
    });
    ear.patient = true;
    parts.current = [];
    ear.hold();
    mic.onChunk = (samples) => ear.hear(samples);
    listener.current = ear;
    setHearing(true);
  }, [hush]);

  /** What you said, in words. Rejects when it couldn't be written down, and then it can be tried again. */
  const finish = useCallback(async () => {
    const last = listener.current?.release();
    if (last && last.seconds > 0.4 && (last.voiced >= SHORTEST || !parts.current.length)) parts.current.push({ recording: last, text: writeDown(last) });
    hangUp();
    const { text } = await readAll(parts.current);
    parts.current = [];
    return text;
  }, [hangUp]);

  const startOver = useCallback(() => { parts.current = []; listener.current?.hold(); }, []);

  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; performer.stop(); closeMic(); listener.current = null; };
  }, [performer]);

  return { speaking, hearing, meter, perform, hush, listen, finish, startOver, hangUp };
}
