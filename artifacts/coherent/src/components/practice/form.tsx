import { useState, type ReactNode } from "react";
import { AlertCircle, Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import "./practice.css";

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Drop a file or choose one. `what` reads as "a document", and `busy` replaces it all while the file is read. */
export function FileDrop({ accept, what, file, busy, onPick }: {
  accept: string; what: string; file?: File | null; busy?: ReactNode; onPick: (file: File) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <label
      className="ar-drop"
      data-over={over || undefined}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f && !busy) onPick(f); }}
    >
      <input type="file" accept={accept} disabled={!!busy} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); }} />
      {busy || (file ? (
        <>
          <Check className="ar-rise h-10 w-10 rounded-full bg-[#0D0D0D] p-2 text-white" strokeWidth={3} aria-hidden="true" />
          <span className="mt-3 max-w-full break-words text-lg font-bold leading-tight">{file.name}</span>
          <span className="mt-1 text-sm font-semibold">{fileSize(file.size)}. Choose another</span>
        </>
      ) : (
        <>
          <span className="text-xl font-bold leading-tight">Drop {what} here</span>
          <span className="mt-1 font-semibold underline underline-offset-4">or choose one</span>
        </>
      ))}
    </label>
  );
}

/** One choice out of a few, each an icon over a word. */
export function IconChoice<T extends string>({ legend, name, options, value, onChange }: {
  legend: string; name: string; options: { id: T; label: string; icon: LucideIcon }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-3xl bg-[#0D0D0D]/[0.07] p-1">
        {options.map(({ id, label, icon: Icon }) => (
          <label key={id} className="ar-mode">
            <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} className="sr-only" />
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Labelled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-bold">{label}</span>
      {hint && <span className="ml-2 text-[15px] font-semibold text-black/65">{hint}</span>}
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

export function FormError({ children, className }: { children?: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={cn("ar-rise flex items-start gap-2.5 rounded-2xl bg-[#0D0D0D] p-4 font-semibold leading-snug text-white", className)}>
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /> {children}
    </p>
  );
}
