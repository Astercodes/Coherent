import { useRef, type CSSProperties } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, X } from "lucide-react";
import { Link } from "wouter";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { KINDS, type Detail } from "./look";
import { Template } from "./template";

export function DetailDialog({ detail, onClose }: { detail: Detail | null; onClose: () => void }) {
  // Keeps the words in place while the dialog closes.
  const last = useRef<Detail | null>(detail);
  if (detail) last.current = detail;
  const shown = last.current;

  return (
    <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {shown && (
        <DialogPortal>
          <DialogOverlay />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[88dvh] max-w-lg overflow-y-auto rounded-[2rem] bg-card outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-10 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2"
            style={{ "--hue": KINDS[shown.kind].hue } as CSSProperties}
          >
            <div className="ar-flood p-6 pb-8 text-[#0D0D0D] md:p-8">
              <div className="flex items-center justify-between">
                <p className="font-bold">{KINDS[shown.kind].one}</p>
                <DialogPrimitive.Close className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#0D0D0D] text-white outline-offset-2 transition-transform duration-200 hover:scale-105" aria-label="Close">
                  <X className="h-5 w-5" />
                </DialogPrimitive.Close>
              </div>
              <DialogPrimitive.Title className="mt-5 text-3xl font-bold leading-[1.02] tracking-tight text-balance first-letter:uppercase">{shown.name}</DialogPrimitive.Title>
            </div>
            <div className="space-y-6 p-6 md:p-8">
              {shown.kind === "structure"
                ? <Template text={shown.content} className="text-lg font-semibold" />
                : <p className="text-lg leading-snug text-pretty">{shown.content}</p>}
              {shown.explanation && (
                <div>
                  <h3 className="font-bold">Why it works</h3>
                  <p className="mt-1 leading-snug text-pretty">{shown.explanation}</p>
                </div>
              )}
              {shown.example && (
                <div>
                  <h3 className="font-bold">Example</h3>
                  <p className="mt-1 leading-snug text-pretty">“{shown.example}”</p>
                </div>
              )}
              <div>
                <h3 className="font-bold">Practice challenge</h3>
                <p className="mt-1 leading-snug text-pretty">{shown.practice}</p>
              </div>
              <Link href="/arena" className="ar-enter group">
                Practice in the Arena <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
              </Link>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      )}
    </Dialog>
  );
}
