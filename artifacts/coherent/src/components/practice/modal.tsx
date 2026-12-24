import type { CSSProperties, ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import "./practice.css";

/** A dialog whose head floods with a colour. `paper` gives it a white body, for forms. It rises from the bottom on phones. */
export function Modal({ open, onClose, title, label, hue = "#FFC72C", paper = false, wide = false, children }: {
  open: boolean; onClose: () => void; title: ReactNode; label?: ReactNode; hue?: string; paper?: boolean; wide?: boolean; children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[88dvh] overflow-y-auto rounded-[2rem] outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-10 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2",
            wide ? "max-w-2xl" : "max-w-lg",
            paper ? "bg-white text-[#0D0D0D]" : "bg-card",
          )}
          style={{ "--hue": hue } as CSSProperties}
        >
          <div className="ar-flood p-6 text-[#0D0D0D] md:p-8">
            <div className="flex items-start justify-between gap-4">
              {label
                ? <p className="font-bold">{label}</p>
                : <DialogPrimitive.Title className="break-words text-3xl font-bold leading-[1.02] tracking-tight text-balance">{title}</DialogPrimitive.Title>}
              <DialogPrimitive.Close className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0D0D0D] text-white outline-offset-2 transition-transform duration-200 hover:scale-105" aria-label="Close">
                <X className="h-5 w-5" />
              </DialogPrimitive.Close>
            </div>
            {label && <DialogPrimitive.Title className="mt-5 break-words text-3xl font-bold leading-[1.02] tracking-tight text-balance first-letter:uppercase">{title}</DialogPrimitive.Title>}
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
