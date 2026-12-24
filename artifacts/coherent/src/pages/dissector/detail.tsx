import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Modal } from "@/components/practice/modal";
import { KINDS } from "@/components/practice/kinds";
import type { Detail } from "./look";
import { Template } from "./template";

export function DetailDialog({ detail, onClose }: { detail: Detail | null; onClose: () => void }) {
  // Keeps the words in place while the dialog closes.
  const last = useRef<Detail | null>(detail);
  if (detail) last.current = detail;
  const shown = last.current;

  if (!shown) return null;

  return (
    <Modal open={detail !== null} onClose={onClose} title={shown.name} label={KINDS[shown.kind].one} hue={KINDS[shown.kind].hue}>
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
    </Modal>
  );
}
