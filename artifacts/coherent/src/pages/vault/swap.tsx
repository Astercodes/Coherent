import { useMemo, useState, type CSSProperties } from "react";
import { Check, Copy } from "lucide-react";
import { Do, Less, useBusy } from "@/components/practice/workbench";
import { post } from "./data";
import { itemLook } from "./look";

type Suggestion = { weakPhrase: string; replacement: string; vaultItemName: string; type: string; reason: string };
type Part = { text: string; at?: number };

/** Cuts the text at each weak phrase. A phrase the AI misquoted, or one inside another, has no place and is left out. */
function cut(text: string, suggestions: Suggestion[]) {
  const spots = suggestions
    .map(({ weakPhrase }, at) => ({ at, from: weakPhrase ? text.toLowerCase().indexOf(weakPhrase.toLowerCase()) : -1, length: weakPhrase?.length ?? 0 }))
    .filter((s) => s.from >= 0).sort((a, b) => a.from - b.from);
  const parts: Part[] = [];
  let end = 0;
  for (const { at, from, length } of spots) {
    if (from < end) continue;
    parts.push({ text: text.slice(end, from) }, { text: text.slice(from, from + length), at });
    end = from + length;
  }
  parts.push({ text: text.slice(end) });
  return parts.filter((p) => p.text);
}

export function Swap() {
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<{ suggestions: Suggestion[]; message?: string } | null>(null);
  const [kept, setKept] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  const [busy, run] = useBusy();
  const parts = useMemo(() => cut(text, answer?.suggestions ?? []), [text, answer]);
  const swaps = parts.filter((p) => p.at !== undefined).map((p) => p.at!);

  const analyze = () => run(async () => {
    const next = await post<{ suggestions: Suggestion[]; message?: string }>("swap", { text });
    setAnswer(next); setKept(new Set()); setCopied(false);
  });
  const toggle = (at: number) => { setCopied(false); setKept((was) => { const next = new Set(was); if (!next.delete(at)) next.add(at); return next; }); };
  const copy = async () => {
    await navigator.clipboard.writeText(parts.map((p) => (p.at === undefined || kept.has(p.at) ? p.text : answer!.suggestions[p.at].replacement)).join(""));
    setCopied(true);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[7fr_5fr]">
      <section className="ar-open flex min-h-104 flex-col rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10 lg:min-h-136">
        {swaps.length ? (
          <>
            <p className="wb-paper whitespace-pre-wrap break-words text-xl font-semibold leading-[1.7] md:text-2xl md:leading-[1.7]" aria-live="polite">
              {parts.map((p, i) => {
                if (p.at === undefined) return <span key={i}>{p.text}</span>;
                const s = answer!.suggestions[p.at];
                const off = kept.has(p.at);
                return (
                  <button key={i} type="button" className="vt-swap" aria-pressed={!off} title={off ? "Use the swap" : "Put yours back"} onClick={() => toggle(p.at!)} style={{ "--hue": itemLook(s.type).hue, "--i": swaps.indexOf(p.at) } as CSSProperties}>
                    {off ? p.text : <><s>{p.text}</s> <b>{s.replacement}</b></>}
                  </button>
                );
              })}
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-8">
              <button type="button" className="wb-do w-auto! px-7!" onClick={copy}>{copied ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}{copied ? "Copied" : "Copy the new version"}</button>
              <Less onClick={() => setAnswer(null)}>Edit the text</Less>
            </div>
          </>
        ) : (
          <textarea aria-label="Your text" placeholder="Paste an email, a message or an opening line" value={text} onChange={(e) => { setText(e.target.value); setAnswer(null); }} className="wb-paper min-h-72 w-full flex-1 resize-none bg-transparent text-xl font-semibold leading-relaxed outline-none placeholder:text-black/60 md:text-2xl" />
        )}
      </section>

      <section className="ar-flood rounded-[2rem] p-6 text-[#0D0D0D] [--hue:#4ADE80] md:p-8">
        <h1 className="vt-head">Swap</h1>
        <p className="mt-4 text-lg font-semibold leading-snug">Trade the weak parts of a draft for something you already keep in your Vault.</p>
        {swaps.length ? (
          <ol className="mt-6 space-y-2">
            {swaps.map((at, i) => {
              const s = answer!.suggestions[at];
              return (
                <li key={at} className="ar-rise rounded-3xl bg-white p-5" style={{ "--i": i } as CSSProperties}>
                  <p className="text-xl font-bold leading-tight">{s.replacement}</p>
                  <p className="mt-2 font-medium leading-snug">{s.reason}</p>
                  <p className="mt-3 text-[15px] font-bold"><span className="mr-2 inline-block h-3 w-3 rounded-full align-[-0.05em]" style={{ background: itemLook(s.type).hue }} />{s.vaultItemName}</p>
                  <Less className="mt-3" onClick={() => toggle(at)}>{kept.has(at) ? "Use this" : "Keep mine"}</Less>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="mt-8 space-y-4">
            {answer && <p role="status" className="ar-rise rounded-3xl bg-white p-5 text-lg font-bold leading-snug">{answer.message ?? "Nothing to swap. This text already holds up, or your Vault has nothing that fits it yet."}</p>}
            <Do busy={busy} busyLabel="Going through your Vault…" disabled={!text.trim()} onClick={analyze}>Find the weak parts</Do>
          </div>
        )}
      </section>
    </div>
  );
}
