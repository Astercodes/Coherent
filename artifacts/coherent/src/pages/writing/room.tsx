import { useState } from "react";
import { Modal } from "@/components/practice/modal";
import { toast } from "@/hooks/use-toast";
import { postJson } from "@/lib/api";

/**
 * Asks the Writers' Room. Nothing comes back when the writers turn a brief down, or when someone
 * may be in danger. `halt` is what to show then.
 */
export function useRoom() {
  const [care, setCare] = useState<string | null>(null);
  const ask = async <T,>(path: string, body: object): Promise<T | null> => {
    const data = await (await postJson(`/api/writing/${path}`, body)).json() as T & { care?: string; refused?: string };
    if (data.care) { setCare(data.care); return null; }
    if (data.refused) { toast({ variant: "destructive", title: "Not this one", description: data.refused }); return null; }
    return data;
  };
  const halt = care && (
    <Modal open onClose={() => setCare(null)} title="Let's stop here for a moment" paper>
      <div className="p-6 md:p-8">
        <p className="text-lg font-semibold leading-relaxed text-pretty">{care}</p>
        <a href="https://findahelpline.com" target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#0D0D0D] px-6 font-bold text-white">Find a helpline near you</a>
      </div>
    </Modal>
  );
  return { ask, halt };
}
