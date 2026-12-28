import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowUp } from "lucide-react";
import { errorMessage, postJson } from "@/lib/api";
import { QUEUED, Sources } from "./parts";
import type { Answer } from "./types";
import { localDay, wait } from "./use-news";

type Exchange = { question: string } & Answer;

/** Questions about what's on the page. Each is looked up on the web before it is answered. */
export function Ask({ title, subject, known, ideas }: { title: string; subject: string; known: string; ideas: string[] }) {
  const [asked, setAsked] = useState<Exchange[]>([]);
  const [question, setQuestion] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const answer = useMutation({
    ...wait,
    mutationFn: async (q: string) => (await postJson("/api/news/ask", {
      subject, known, question: q, day: localDay(), before: asked.map(({ question: before, answer: said }) => ({ question: before, answer: said })),
    }, { quiet: true })).json() as Promise<Answer>,
    onSuccess: (reply, q) => setAsked((all) => [...all, { question: q, ...reply }]),
    // It goes back in the box, unless you've started on another.
    onError: (_error, q) => setQuestion((typed) => typed || q),
  });
  const send = (q: string) => {
    if (!q.trim() || answer.isPending) return;
    setQuestion("");
    answer.mutate(q.trim());
  };
  const suggested = asked.at(-1)?.next ?? ideas;

  return (
    <section id="ask" className="scroll-mt-6 rounded-3xl bg-card p-5 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
      <div className="mt-2 divide-y divide-border" aria-live="polite">
        {asked.map(({ question: q, answer: said, sources }, i) => (
          <article key={i} className="ar-rise py-6">
            <h3 className="text-xl font-bold leading-snug text-[#59F0A7]">{q}</h3>
            <div className="mt-3 max-w-3xl space-y-3 text-lg leading-relaxed text-pretty">
              {said.split(/\n+/).map((p, n) => <p key={n}>{p}</p>)}
            </div>
            <Sources sources={sources} className="mt-3" />
          </article>
        ))}
        {answer.isPending && (
          <div className="py-6">
            <p className="text-xl font-bold leading-snug text-[#59F0A7]">{answer.variables}</p>
            <p className="mt-3 text-lg text-muted-foreground">{answer.failureCount ? QUEUED : "Looking it up…"}</p>
          </div>
        )}
      </div>
      {answer.isError && <p className="mt-4 font-semibold" role="alert">{errorMessage(answer.error)}</p>}

      <form onSubmit={(e) => { e.preventDefault(); send(question); }} className="mt-4 flex items-end rounded-[1.75rem] bg-background p-1.5 ring-1 ring-border transition-shadow focus-within:ring-2 focus-within:ring-[#59F0A7]">
        <textarea
          ref={box}
          value={question}
          maxLength={500}
          rows={1}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(question); } }}
          aria-label="Your question"
          placeholder={asked.length ? "Ask something else…" : "Why now? Who gains? What happens next?"}
          className="field-sizing-content max-h-40 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-lg leading-6 outline-none placeholder:text-muted-foreground"
        />
        <button type="submit" disabled={!question.trim() || answer.isPending} aria-label="Ask" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#59F0A7] text-[#0D0D0D] transition-[background-color,color,transform] enabled:hover:scale-105 disabled:bg-muted disabled:text-muted-foreground">
          <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </form>
      {suggested.length > 0 && !answer.isPending && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {suggested.map((q) => <li key={q}><button type="button" onClick={() => send(q)} className="min-h-11 rounded-2xl bg-muted px-4 py-2 text-left font-semibold leading-snug transition-colors hover:bg-white hover:text-[#0D0D0D]">{q}</button></li>)}
        </ul>
      )}
    </section>
  );
}
