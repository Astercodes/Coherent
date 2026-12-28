import { Check, CircleDashed, MessageCircleQuestion, Minus, X } from "lucide-react";
import type { SubjectReview } from "./types";

const VERDICTS = {
  solid: { label: "Solid", color: "#22C55E", icon: Check },
  explored: { label: "Explored", color: "#5AA2FF", icon: MessageCircleQuestion },
  shaky: { label: "Shaky", color: "#FFC72C", icon: Minus },
  wrong: { label: "Not right", color: "#FF6B4E", icon: X },
  missed: { label: "Missed", color: "#D5DCE6", icon: CircleDashed },
};

/** What you know about the subject, idea by idea, and what to try next. */
export function KnowledgeReport({ ideas, next }: NonNullable<SubjectReview["subject"]>) {
  const solid = ideas.filter((i) => i.verdict === "solid").length;
  const explored = ideas.filter((i) => i.verdict === "explored").length;
  return (
    <>
      {ideas.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">What you know</h2>
          <p className="mt-1 text-muted-foreground">{solid} of {ideas.length} main ideas solid{explored > 0 && `, ${explored} explored`}. The AI checked these, so look up anything that matters.</p>
          <ul className="mt-4 divide-y divide-border">
            {ideas.map(({ idea, verdict, said, right }) => {
              const { label, color, icon: Icon } = VERDICTS[verdict];
              return (
                <li key={idea} className="grid gap-x-10 gap-y-3 py-5 md:grid-cols-[2fr_3fr]">
                  <div>
                    <p className="text-lg font-bold leading-snug first-letter:uppercase">{idea}</p>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold text-[#0D0D0D]" style={{ background: color }}><Icon className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {label}</span>
                  </div>
                  <div className="space-y-2 leading-snug">
                    {said && <p><span className="font-bold">You said:</span> “{said.replace(/^["“”]+|["“”]+$/g, "")}”</p>}
                    {right && <p className="text-muted-foreground"><span className="font-bold text-foreground">{verdict === "solid" || verdict === "explored" ? "In short:" : "What's right:"}</span> {right}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {next.length > 0 && (
        <section className="rounded-3xl bg-card p-5 md:p-8">
          <h2 className="text-2xl font-bold tracking-tight">Can you answer these yet?</h2>
          <ol className="mt-4 divide-y divide-border">
            {next.map((question, i) => (
              <li key={question} className="flex items-start gap-4 py-4 text-lg font-semibold leading-snug">
                <span className="w-5 shrink-0 font-bold tabular-nums text-secondary" aria-hidden="true">{i + 1}</span> {question}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
