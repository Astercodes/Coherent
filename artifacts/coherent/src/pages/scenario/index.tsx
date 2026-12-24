import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useSearchScenario } from "@workspace/api-client-react";
import { ArrowRight, Loader2 } from "lucide-react";
import { readStored, store } from "@/lib/stored";
import { Bridge } from "./bridge";
import { Plan } from "./plan";
import { PLANS_KEY } from "./plans";
import "./scenario.css";

export default function ScenarioSearch() {
  const [situation, setSituation] = useState("");
  const [typing, setTyping] = useState(false);
  const search = useSearchScenario({ mutation: { onSuccess: () => store(PLANS_KEY, readStored(PLANS_KEY, 0) + 1) } });
  const planning = search.isPending;

  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(t);
  }, [typing, situation]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (situation.trim() && !planning) search.mutate({ data: { situation } });
  };

  if (search.data) return <Plan result={search.data} onBack={search.reset} />;

  // The more you describe, the more of the bridge there is. The plan lays the last stone.
  const words = situation.trim().split(/\s+/).filter(Boolean).length;
  const laid = words === 0 ? 0 : Math.min(4, 1 + Math.floor(words / 7));

  return (
    <div className="pb-12">
      <div className="ar-flood overflow-hidden rounded-[2rem] text-[#0D0D0D] [--hue:#5AA2FF]">
        <div className="grid gap-8 p-6 pb-0 md:p-10 md:pb-0 lg:grid-cols-2 lg:gap-12">
          <header className="flex flex-col justify-between gap-6" style={{ containerType: "inline-size" } as CSSProperties}>
            <h1 className="sc-title font-bold">Scenario Search</h1>
            <p className="max-w-md text-lg font-semibold leading-snug text-pretty">
              Describe a conversation you have coming up, and get a plan: what to open with, which patterns to use, and in what order.
            </p>
          </header>
          <form onSubmit={submit} className="sc-bubble">
            <label htmlFor="situation" className="block px-6 pt-5 text-lg font-bold">What's the situation?</label>
            <textarea
              id="situation"
              className="sc-field"
              placeholder="I need to ask for a raise, but my manager is very numbers-driven and the company missed its targets last quarter."
              value={situation}
              readOnly={planning}
              onChange={(e) => { setSituation(e.target.value); setTyping(true); }}
            />
            <div className="flex justify-end p-3 pt-0">
              <button type="submit" disabled={!situation.trim() || planning} className="ar-enter group w-full! px-8 sm:w-auto!">
                {planning
                  ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Planning…</>
                  : <>Plan it <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" /></>}
              </button>
            </div>
          </form>
        </div>
        <Bridge
          laid={laid}
          building={planning}
          talking={typing}
          yours={planning ? "engaged" : words ? "neutral" : "confused"}
          theirs={planning ? "neutral" : "skeptical"}
          className="mt-4 h-40 md:h-[21rem]"
        />
      </div>
    </div>
  );
}
