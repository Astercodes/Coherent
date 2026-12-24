import type { ReactNode } from "react";
import { X } from "lucide-react";
import { postJson } from "@/lib/api";
import { labLook, type LabId } from "./look";

export type LabProps = { sessionId: number; context?: string; onClearContext: () => void };

export const postLab = async <T,>(sessionId: number, lab: string, body: object) =>
  (await postJson(`/api/observatory/sessions/${sessionId}/labs/${lab}`, body)).json() as Promise<T>;

/** A lab's name, what it is for, and the passage it is working on. */
export function Lab({ id, context, onClear, children }: { id: LabId; context?: string; onClear?: () => void; children: ReactNode }) {
  const { name, intro } = labLook(id);
  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-3xl font-bold leading-none tracking-tight">{name}</h2>
        <p className="mt-2.5 font-semibold leading-snug text-pretty">{intro}</p>
      </header>
      {context && onClear && <Passage text={context} onClear={onClear} />}
      {children}
    </div>
  );
}

export function Passage({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="ar-rise flex items-start gap-2 rounded-2xl bg-black/10 py-2 pl-4 pr-1">
      <p className="min-w-0 flex-1 py-1.5 text-[15px] leading-snug"><b>Working on</b> <span className="line-clamp-3 font-medium">“{text}”</span></p>
      <button type="button" onClick={onClear} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10" aria-label="Use the whole text instead"><X className="h-5 w-5" /></button>
    </div>
  );
}
