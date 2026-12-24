import { Archive, ArrowRight, Copy, FolderInput, Pencil, RotateCcw, Trash2, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/practice/modal";
import { STATUSES, TYPES, coverHue, timeAgo, type ProgressStatus, type Resource } from "./data";

export type CardAction = "edit" | "move" | "duplicate" | "archive" | "restore" | "delete";

/** A book taken off the shelf: what it is, how far you are, and everything you can do with it. */
export function BookCard({ resource, shelfName, onClose, onOpen, onStatus, onAction }: {
  resource: Resource; shelfName: string; onClose: () => void; onOpen: () => void;
  onStatus: (status: ProgressStatus) => void; onAction: (action: CardAction) => void;
}) {
  const facts = [
    TYPES[resource.type].label,
    shelfName,
    resource.minedCount > 0 && `${resource.minedCount} mined`,
    resource.transcript && "Has a transcript",
    resource.lastStudiedAt ? `Studied ${timeAgo(resource.lastStudiedAt)}` : "Not studied yet",
  ].filter(Boolean);
  const actions: { id: CardAction; label: string; icon: LucideIcon }[] = [
    { id: "edit", label: "Edit", icon: Pencil },
    { id: "move", label: "Move", icon: FolderInput },
    { id: "duplicate", label: "Duplicate", icon: Copy },
    resource.isArchived ? { id: "restore", label: "Restore", icon: RotateCcw } : { id: "archive", label: "Archive", icon: Archive },
    { id: "delete", label: "Delete", icon: Trash2 },
  ];

  return (
    <Modal open onClose={onClose} title={resource.title} label={resource.source || TYPES[resource.type].label} hue={coverHue(resource.id)}>
      <div className="space-y-6 p-6 md:p-8">
        {resource.description && <p className="line-clamp-6 text-lg font-medium leading-snug text-pretty">{resource.description}</p>}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-semibold text-white/80">{facts.map((f) => <li key={String(f)}>{f}</li>)}</ul>
        {resource.tags.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label="Tags">{resource.tags.map((t) => <li key={t} className="rounded-full bg-muted px-3.5 py-1.5 text-[15px] font-semibold">{t}</li>)}</ul>}

        {resource.isArchived ? (
          <button type="button" className="ar-enter" onClick={() => onAction("restore")}><RotateCcw className="h-5 w-5" aria-hidden="true" /> Put it back on the shelf</button>
        ) : (
          <>
            <div className="lb-steps" role="group" aria-label="How far you are">
              {STATUSES.map((s) => (
                <button key={s.id} type="button" aria-pressed={resource.progressStatus === s.id} onClick={() => onStatus(s.id)}>{s.label}</button>
              ))}
            </div>
            <button type="button" className="ar-enter group" onClick={onOpen}>Open it <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></button>
          </>
        )}
        <div className="-mx-2 grid grid-cols-5">
          {actions.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => onAction(id)} className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl text-sm font-semibold transition-colors hover:bg-muted">
              <Icon className="h-5 w-5" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
