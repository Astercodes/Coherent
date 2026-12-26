import { useEffect, useMemo, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { Participant } from "../data";
import { castVoices } from "./cast";
import { unlockAudio } from "./context";
import { Performer } from "./performer";

/** Only one sample plays at a time. */
let playing: Performer | null = null;

/** Lets you hear someone before you face them. */
export function VoiceSample({ participants, person }: { participants: Participant[]; person: Participant }) {
  const [on, setOn] = useState(false);
  const performer = useMemo(() => new Performer(castVoices(participants)), [participants]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; performer.stop(); };
  }, [performer]);

  const toggle = async () => {
    if (on) { performer.stop(); return; }
    unlockAudio();
    playing?.stop();
    playing = performer;
    setOn(true);
    await performer.perform(
      [{ speakerId: person.id, name: person.name, action: "", style: "neutral", text: "So, you're next. Take a seat, and let's hear what you've got." }],
      () => {},
    );
    if (mounted.current) setOn(false);
  };

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-label={on ? `Stop ${person.name}` : `Hear ${person.name}'s voice`}
      title={on ? "Stop" : "Hear their voice"}
      className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card transition-colors hover:bg-muted aria-[label^=Stop]:bg-white aria-[label^=Stop]:text-[#0D0D0D]"
    >
      {on ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );
}
