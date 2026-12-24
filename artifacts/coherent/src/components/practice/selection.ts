import { useEffect, useRef, type RefObject } from "react";

/** Where a floating bar for the selection goes: centred above it, in window pixels. */
export type Spot = { x: number; y: number };

/**
 * Reports text selected inside `ref`, and an empty string once it is cleared there. With a mouse it
 * waits for the button to come up. On touch screens it follows the selection handles.
 */
export function useTextSelection(ref: RefObject<HTMLElement | null>, onSelect: (text: string, spot: Spot | null) => void, min = 6) {
  const report = useRef(onSelect);
  report.current = onSelect;

  useEffect(() => {
    let touch = false;
    let timer: ReturnType<typeof setTimeout>;

    const read = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? "";
      if (!selection?.rangeCount || text.length < min) return report.current("", null);
      const range = selection.getRangeAt(0);
      if (!ref.current?.contains(range.commonAncestorContainer)) return;
      const box = range.getBoundingClientRect();
      report.current(text, { x: box.left + box.width / 2, y: box.top });
    };
    const down = (e: PointerEvent) => { touch = e.pointerType === "touch"; };
    // The selection settles just after the button comes up.
    const up = (e: PointerEvent) => { if (!touch && ref.current?.contains(e.target as Node)) setTimeout(read); };
    const change = () => {
      if (!touch || !window.getSelection()?.toString()) return;
      clearTimeout(timer);
      timer = setTimeout(read, 350);
    };

    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("selectionchange", change);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("selectionchange", change);
    };
  }, [ref, min]);
}

/** Keeps a floating bar of about `width` by `height` inside the window, below the selection if there's no room above. */
export const floatAt = ({ x, y }: Spot, width: number, height: number) => ({
  left: Math.max(8, Math.min(x - width / 2, window.innerWidth - width - 8)),
  top: y - height - 12 < 8 ? Math.min(y + 36, window.innerHeight - height - 8) : y - height - 12,
});
