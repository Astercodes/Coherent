import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DeckError, openDeck, studyDeck } from "./deck";
import type { Deck, PitchSetup, Slide } from "./types";

export type Material = {
  withSlides: boolean;
  minutes: number | null;
  deck: Deck | null;
  /** What is being done with the file, and how far it has got. */
  busy: { doing: "opening" | "reading"; done: number; of: number } | null;
  problem: string | null;
};

const KEY = "coherent:pitch-minutes";

function savedMinutes(): number | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "none" ? null : Number(saved) || 5;
  } catch { return 5; }
}

/** What you bring to a pitch. It stays as you move between scenes. */
export function useMaterial() {
  const [material, setMaterial] = useState<Material>(() => ({ withSlides: false, minutes: savedMinutes(), deck: null, busy: null, problem: null }));
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);

  const add = useCallback(async (files: File[]) => {
    job.current?.abort();
    const mine = new AbortController();
    job.current = mine;
    const update = (change: Partial<Material>) => { if (!mine.signal.aborted) setMaterial((m) => ({ ...m, ...change })); };
    update({ withSlides: true, deck: null, problem: null, busy: { doing: "opening", done: 0, of: 0 } });
    try {
      const deck = await openDeck(files, (done, of) => update({ busy: { doing: "opening", done, of } }));
      update({ deck, busy: { doing: "reading", done: 0, of: deck.slides.length } });
      update({ deck: await studyDeck(deck, (done, of) => update({ busy: { doing: "reading", done, of } }), mine.signal), busy: null });
    } catch (error) {
      if (!(error instanceof DeckError) && !mine.signal.aborted) console.error(error);
      update({ busy: null, problem: error instanceof DeckError ? error.message : "The slides couldn't be read. Try again." });
    }
  }, []);

  const remove = useCallback(() => {
    job.current?.abort();
    setMaterial((m) => ({ ...m, deck: null, busy: null, problem: null }));
  }, []);

  const change = useCallback((next: Partial<Pick<Material, "withSlides" | "minutes">>) => {
    setMaterial((m) => ({ ...m, ...next }));
    if (next.minutes !== undefined) try { localStorage.setItem(KEY, String(next.minutes ?? "none")); } catch { /* Private browsing. */ }
  }, []);

  return { material, add, remove, change };
}

export type MaterialControls = ReturnType<typeof useMaterial>;

/** Why you can't walk in yet, or null when you can. */
export const notReady = ({ withSlides, deck, busy }: Material) =>
  !withSlides ? null : busy ? (busy.doing === "opening" ? "Opening your slides…" : "The room is reading your slides…") : deck ? null : "Add your slides first";

export const pitchSetup = ({ withSlides, minutes, deck }: Material): PitchSetup => ({ minutes, ...(withSlides && deck && { deck }) });

/** Addresses for the slide pictures, for as long as they're on the page. */
export function useSlideUrls(slides: Slide[] | undefined): string[] {
  const key = slides?.map((s) => s.image);
  const same = useRef<Blob[]>([]);
  // The words on a slide change while it's being read, but its picture doesn't.
  if (key?.length !== same.current.length || key.some((image, i) => image !== same.current[i])) same.current = key ?? [];
  const images = same.current;
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const made = images.map((image) => URL.createObjectURL(image));
    setUrls(made);
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);
  return useMemo(() => urls, [urls]);
}
