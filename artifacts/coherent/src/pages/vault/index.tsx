import { useState } from "react";
import { FolderOpen, RefreshCw, Sparkles, Swords, Vault as Safe } from "lucide-react";
import { Confirm } from "@/components/practice/confirm";
import { Tabs, tabPanel, type TabItem } from "@/components/practice/tabs";
import { Collections } from "./collections";
import { useDeleteItem, useFavorite, useItems, type Item } from "./data";
import { Detail } from "./detail";
import { Discover } from "./discover";
import { Items, type Filter } from "./items";
import { Scenario } from "./scenario";
import { Swap } from "./swap";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "./vault.css";

const TABS = [
  { id: "items", label: "Items", icon: Safe, hue: "#FFC72C" },
  { id: "collections", label: "Collections", icon: FolderOpen, hue: "#FF7AB8" },
  { id: "discover", label: "Discover", icon: Sparkles, hue: "#2DD4BF" },
  { id: "swap", label: "Swap", icon: RefreshCw, hue: "#4ADE80" },
  { id: "scenario", label: "Scenario", icon: Swords, hue: "#5AA2FF" },
] as const satisfies readonly (TabItem & { hue: string })[];
type Tab = (typeof TABS)[number]["id"];

export default function Vault() {
  const [tab, setTab] = useState<Tab>("items");
  const [filter, setFilter] = useState<Filter>({ kind: "all", favorites: false });
  const [opened, setOpened] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  /** The item in the address, when you came here to open one. */
  const [linked, setLinked] = useState(() => Number(new URLSearchParams(window.location.search).get("item")));
  const { data: all = [] } = useItems();
  const showing = opened ? (all.find((i) => i.id === opened.id) ?? opened) : all.find((i) => i.id === linked);
  const close = () => { setOpened(null); setLinked(0); };
  const favorite = useFavorite();
  const remove = useDeleteItem(() => { setDeleting(null); close(); });
  const onFavorite = (id: number) => favorite.mutate(id);
  const actions = { onOpen: setOpened, onFavorite, onDelete: setDeleting };

  return (
    <div className="space-y-4 pb-12">
      <Tabs label="Vault" tabs={TABS} value={tab} onChange={setTab} hue={TABS.find((t) => t.id === tab)!.hue} />
      <div {...tabPanel(tab)}>
        {tab === "items" && <Items filter={filter} onFilter={setFilter} {...actions} />}
        {tab === "collections" && <Collections {...actions} />}
        {tab === "discover" && <Discover {...actions} />}
        {tab === "swap" && <Swap />}
        {tab === "scenario" && <Scenario />}
      </div>
      {showing && <Detail key={showing.id} item={showing} onClose={close} onFavorite={onFavorite} onDelete={setDeleting} />}
      {deleting && (
        <Confirm title={`Delete ${deleting.name}?`} action="Delete" busy={remove.isPending} onConfirm={() => remove.mutate(deleting.id)} onClose={() => setDeleting(null)}>
          Your tries at it go too. This can't be undone.
        </Confirm>
      )}
    </div>
  );
}
