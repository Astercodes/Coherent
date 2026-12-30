import { useState, type CSSProperties } from "react";
import { BookmarkCheck, BookmarkPlus, Check, Loader2, X } from "lucide-react";
import { Modal } from "@/components/practice/modal";
import { useBusy } from "@/components/practice/workbench";
import { KIND_LOOK } from "./look";
import { countUse, dropTool, keepTools, toolId, useKept } from "./saved";
import type { useRoom } from "./room";
import type { Tool } from "./types";

type Ask = ReturnType<typeof useRoom>["ask"];

export function KeepButton({ tool, from, className = "" }: { tool: Tool; from: string; className?: string }) {
  const id = toolId(tool);
  const has = useKept().some((k) => k.id === id);
  const Icon = has ? BookmarkCheck : BookmarkPlus;
  return (
    <button type="button" className={`wr-keep ${className}`} aria-pressed={has} aria-label={`Keep ${tool.name}`} title={has ? "Kept. Press to let it go" : "Keep it"} onClick={() => (has ? dropTool(id) : keepTools([tool], from))}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

type Verdict = { works: boolean; says: string; better: string };

/** Write a sentence with it, and hear whether it works. */
function TryIt({ tool, ask }: { tool: Tool; ask: Ask }) {
  const [sentence, setSentence] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [busy, run] = useBusy();
  const check = () => run(async () => {
    const said = await ask<Verdict>("try", { tool, sentence });
    setVerdict(said);
    if (said?.works) countUse([toolId(tool)]);
  });
  return (
    <div>
      <label className="block">
        <span className="font-bold">Try it on something of your own</span>
        <textarea rows={2} maxLength={800} className="ar-field mt-2 resize-none" placeholder={tool.kind === "pattern" ? "Write a sentence built this way" : "Write a sentence with it"} value={sentence} onChange={(e) => { setSentence(e.target.value); setVerdict(null); }} />
      </label>
      {verdict && (
        <div className="ar-rise mt-3 rounded-2xl bg-[#0D0D0D] p-4 text-white" role="status">
          <p className="flex items-start gap-2.5 font-semibold leading-snug">
            {verdict.works ? <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]" strokeWidth={3} aria-label="It works" /> : <X className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6A4A]" strokeWidth={3} aria-label="Not yet" />}
            {verdict.says}
          </p>
          {verdict.better && <p className="mt-3 border-t border-white/20 pt-3 font-serif text-lg leading-snug">{verdict.better}</p>}
        </div>
      )}
      <button type="button" className="wr-dark mt-3" disabled={busy || !sentence.trim()} onClick={check}>{busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}{busy ? "Reading it" : "Check it"}</button>
    </div>
  );
}

/** Everything about one word, phrase, pattern or structure. */
export function ToolCard({ tool, from, ask, onClose, onUse }: { tool: Tool; from: string; ask: Ask; onClose: () => void; /** Puts it in the draft. */ onUse?: () => void }) {
  const look = KIND_LOOK[tool.kind];
  return (
    <Modal open onClose={onClose} label={look.one} title={tool.name} hue={look.hue} paper>
      <div className="space-y-6 p-6 md:p-8" style={{ "--hue": look.hue } as CSSProperties}>
        {tool.meaning && <p className="text-lg font-semibold leading-snug">{tool.meaning}</p>}
        {tool.parts ? (
          <ol className="space-y-3">{tool.parts.map((p, i) => <li key={i} className="flex gap-3"><b className="wr-number">{i + 1}</b><span><b className="block">{p.name}</b><span className="font-medium text-black/70">{p.does}</span></span></li>)}</ol>
        ) : (
          <dl className="space-y-4">
            {[["In the piece", tool.quote, true], [tool.kind === "pattern" ? "The formula" : "When to use it", tool.use, false], ["Somewhere else", tool.example, true]].map(([label, words, quoted]) => words && (
              <div key={String(label)}><dt className="text-[15px] font-bold text-black/65">{label}</dt><dd className={quoted ? "mt-0.5 font-serif text-lg leading-snug" : "mt-0.5 text-lg font-semibold leading-snug"}>{words}</dd></div>
            ))}
          </dl>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <KeepButton tool={tool} from={from} className="wr-keep-paper" />
          {onUse && <button type="button" className="wr-dark" onClick={onUse}>Put it in my draft</button>}
        </div>
        {!tool.parts && <TryIt key={toolId(tool)} tool={tool} ask={ask} />}
      </div>
    </Modal>
  );
}
