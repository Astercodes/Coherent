import type { CSSProperties } from "react";
import { Star, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Item } from "./data";
import { itemLook, mastery } from "./look";

export type ItemActions = { onOpen: (item: Item) => void; onFavorite: (id: number) => void; onDelete: (item: Item) => void };

/** How well you know an item, as a dial that fills. */
export function MasteryDial({ item, className }: { item: Pick<Item, "type" | "masteryScore">; className?: string }) {
  const Icon = itemLook(item.type).icon;
  return (
    <span className={cn("vt-mastery", className)}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" pathLength="100" />
        {item.masteryScore > 0 && <circle cx="24" cy="24" r="21" pathLength="100" strokeDasharray={`${Math.min(100, item.masteryScore)} 100`} />}
      </svg>
      <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}

export function StarButton({ item, onFavorite }: { item: Item; onFavorite: (id: number) => void }) {
  return (
    <button type="button" className="vt-act" aria-pressed={item.isFavorite} onClick={() => onFavorite(item.id)} aria-label={item.isFavorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}>
      <Star key={String(item.isFavorite)} className={cn("h-5 w-5", item.isFavorite && "vt-star fill-current")} aria-hidden="true" />
    </button>
  );
}

export function Card({ item, index = 0, onOpen, onFavorite, onDelete }: { item: Item; index?: number } & ItemActions) {
  const { one, hue } = itemLook(item.type);
  return (
    <li className="vt-card ar-rise" style={{ "--hue": hue, "--i": Math.min(index, 12) } as CSSProperties}>
      <div className="flex items-center gap-3">
        <MasteryDial item={item} />
        <p className="min-w-0 flex-1 text-[15px] font-bold leading-tight">
          {one}
          <span className="block opacity-80">{item.usageCount ? `${mastery(item.masteryScore)}, drilled ${item.usageCount}×` : "Not drilled yet"}</span>
        </p>
        <div className="vt-acts -mr-2 flex">
          <StarButton item={item} onFavorite={onFavorite} />
          <button type="button" className="vt-act" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
        </div>
      </div>
      <h3 className="mt-5 text-2xl font-bold leading-[1.08] tracking-tight text-balance">
        <button type="button" className="vt-open" onClick={() => onOpen(item)}>{item.name}</button>
      </h3>
      <p className="mt-2 line-clamp-3 font-medium leading-snug opacity-85">{item.content}</p>
      {item.formula && <p className="vt-formula mt-4 line-clamp-2">{item.formula}</p>}
      <p className="mt-auto pt-4 text-[15px] font-semibold leading-snug opacity-85">{[item.sourcePerson, ...item.secondaryTags.slice(0, 2)].filter(Boolean).join(", ")}</p>
    </li>
  );
}

export function Grid({ items, ...actions }: { items: Item[] } & ItemActions) {
  return <ul className="vt-grid">{items.map((item, i) => <Card key={item.id} item={item} index={i} {...actions} />)}</ul>;
}

export function Ghosts({ count = 6 }: { count?: number }) {
  return <ul className="vt-grid" aria-label="Loading">{Array.from({ length: count }, (_, i) => <li key={i} className="vt-ghost" style={{ "--i": i } as CSSProperties} />)}</ul>;
}
