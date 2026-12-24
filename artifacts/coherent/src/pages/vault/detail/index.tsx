import { useState } from "react";
import { Dumbbell, History as Clock, ScrollText, Trash2 } from "lucide-react";
import { IconChoice } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { StarButton } from "../card";
import type { Item } from "../data";
import { itemLook } from "../look";
import { Filing } from "./filing";
import { History } from "./history";
import { Practice } from "./practice";
import { useDrill } from "./use-drill";

const VIEWS = [
  { id: "details", label: "Details", icon: ScrollText },
  { id: "practice", label: "Practice", icon: Dumbbell },
  { id: "history", label: "Your tries", icon: Clock },
] as const;
type View = (typeof VIEWS)[number]["id"];

const word = (text: string) => text.replace(/_/g, " ");

function Details({ item, onDelete }: { item: Item; onDelete: () => void }) {
  return (
    <div className="space-y-7">
      <p className="text-2xl font-bold leading-snug tracking-tight text-pretty">{item.content}</p>
      {item.formula && <section><h3 className="font-bold">The formula</h3><p className="mt-2 rounded-3xl bg-[#0D0D0D] p-5 text-lg font-bold leading-snug text-white">{item.formula}</p></section>}
      {item.explanation && <section><h3 className="font-bold">Why it works</h3><p className="mt-1 text-lg font-medium leading-snug">{item.explanation}</p></section>}
      {item.examples.length > 0 && (
        <section>
          <h3 className="font-bold">In use</h3>
          <ul className="mt-2 space-y-2">{item.examples.map((e) => <li key={e} className="rounded-3xl rounded-bl-md bg-[var(--hue)] px-5 py-4 text-lg font-semibold leading-snug">{e}</li>)}</ul>
        </section>
      )}
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {([["From", item.sourcePerson], ["Level", item.difficulty], ["Formality", item.formality], ["Tone", item.tone]] as const).filter(([, v]) => v).map(([name, value]) => (
          <div key={name}><dt className="text-[15px] font-semibold">{name}</dt><dd className="text-lg font-bold leading-tight first-letter:uppercase">{value}</dd></div>
        ))}
      </dl>
      {item.secondaryTags.length > 0 && <ul className="flex flex-wrap gap-1.5" aria-label="Tags">{item.secondaryTags.map((t) => <li key={t} className="rounded-full bg-[#0D0D0D]/[0.07] px-3.5 py-1.5 text-[15px] font-bold">{t}</li>)}</ul>}
      <Filing itemId={item.id} />
      <button type="button" className="wb-less" onClick={onDelete}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete from the Vault</button>
    </div>
  );
}

export function Detail({ item, onClose, onFavorite, onDelete }: { item: Item; onClose: () => void; onFavorite: (id: number) => void; onDelete: (item: Item) => void }) {
  const [view, setView] = useState<View>("details");
  const drill = useDrill(item);
  const { one, hue } = itemLook(item.type);
  return (
    <Modal
      open onClose={onClose} hue={hue} paper wide title={item.name}
      label={<span className="-my-2 flex items-center gap-1"><StarButton item={item} onFavorite={onFavorite} />{one}, {word(item.category)}</span>}
    >
      <div className="p-5 md:p-8">
        <IconChoice<View> legend="View" name="vault-view" options={[...VIEWS]} value={view} onChange={(v) => { drill.player.stop(); setView(v); }} />
        <div key={view} className="ar-rise mt-7">
          {view === "details" && <Details item={item} onDelete={() => onDelete(item)} />}
          {view === "practice" && <Practice item={item} drill={drill} />}
          {view === "history" && <History itemId={item.id} drill={drill} onRetry={() => setView("practice")} />}
        </div>
      </div>
    </Modal>
  );
}
