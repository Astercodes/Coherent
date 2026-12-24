import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "./modal";

/** Asks before something that can't be undone. */
export function Confirm({ title, children, action, busy = false, onConfirm, onClose }: {
  title: string; children: ReactNode; action: string; busy?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open onClose={onClose} title={title} hue="#FF6A4A" paper>
      <div className="space-y-6 p-6 md:p-8">
        <div className="text-lg font-semibold leading-snug">{children}</div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button type="button" onClick={onConfirm} disabled={busy} className="ar-enter bg-[#0D0D0D]! text-white! hover:bg-[#E5311A]!">
            {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}{action}
          </button>
          <button type="button" onClick={onClose} className="ar-enter bg-[#0D0D0D]/10! hover:bg-[#0D0D0D]/20!">Keep it</button>
        </div>
      </div>
    </Modal>
  );
}
