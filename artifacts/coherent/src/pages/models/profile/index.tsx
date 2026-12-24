import { useState } from "react";
import { Archive, Film, MicVocal, ScanFace, UserRound } from "lucide-react";
import { Link, useParams } from "wouter";
import { Tabs, tabPanel, type TabItem } from "@/components/practice/tabs";
import { RequestError, errorMessage } from "@/lib/api";
import { useModel, type FullModel } from "../data";
import { roomHue } from "../look";
import { Assets } from "./assets";
import { Hero } from "./hero";
import { Overview } from "./overview";
import { Practice } from "./practice";
import { Resources } from "./resources";
import { Shadow } from "./shadow";
import "@/components/practice/practice.css";
import "@/components/practice/workbench.css";
import "../models.css";

const TABS = [
  { id: "overview", label: "Overview", icon: UserRound },
  { id: "assets", label: "Assets", icon: Archive },
  { id: "resources", label: "Resources", icon: Film },
  { id: "shadow", label: "Shadow", icon: ScanFace },
  { id: "practice", label: "Practice", icon: MicVocal },
] as const satisfies readonly TabItem[];
type Tab = (typeof TABS)[number]["id"];

function Profile({ model }: { model: FullModel }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [video, setVideo] = useState<number | null>(null);
  return (
    <div className="space-y-4 pb-12">
      <Hero model={model} />
      <Tabs label={model.name} tabs={TABS} value={tab} onChange={setTab} hue={roomHue(model.category)} />
      <div {...tabPanel(tab)}>
        {tab === "overview" && <Overview model={model} onAssets={() => setTab("assets")} />}
        {tab === "assets" && <Assets model={model} />}
        {tab === "resources" && <Resources model={model} onShadow={(id) => { setVideo(id); setTab("shadow"); }} />}
        {tab === "shadow" && <Shadow model={model} chosen={video} onChoose={setVideo} onAdd={() => setTab("resources")} onPatterns={() => setTab("assets")} />}
        {tab === "practice" && <Practice model={model} />}
      </div>
    </div>
  );
}

export default function ModelPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data: model, error } = useModel(slug);
  if (model) return <Profile key={slug} model={model} />;
  if (error) return (
    <div className="py-24 text-center">
      <h1 className="text-4xl font-bold tracking-tight">{error instanceof RequestError && error.status === 404 ? "Nobody hangs here" : "This one didn't load"}</h1>
      {!(error instanceof RequestError && error.status === 404) && <p className="mt-3 text-lg">{errorMessage(error)}</p>}
      <Link href="/models" className="ar-enter mx-auto mt-6 w-fit! px-8">Back to the gallery</Link>
    </div>
  );
  return <div className="space-y-4" aria-busy="true" aria-label="Loading"><div className="h-104 animate-pulse rounded-[2rem] bg-card" /><div className="h-17 animate-pulse rounded-3xl bg-card" /></div>;
}
