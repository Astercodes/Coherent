import type { ReactNode } from "react";
import { Person } from "@/components/practice/person";
import { Sources } from "./news/parts";
import type { SessionConfig, SessionMessage } from "./types";

/** One thing said, by you, by a character, or by the scene itself. */
export function Said({ message, config, speaking = false }: { message: SessionMessage; config: SessionConfig; speaking?: boolean }) {
  if (message.role === "scene") return <p className="ar-say text-[15px] italic leading-relaxed text-muted-foreground">{message.content}</p>;
  if (message.role === "user") {
    return (
      <div className="ar-say-me ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-primary px-5 py-3 text-base font-semibold leading-snug text-[#0D0D0D]">
        {message.slide !== undefined && <span className="mb-0.5 block text-sm font-bold opacity-65">Slide {message.slide}</span>}
        {message.content}
      </div>
    );
  }
  const { line } = message;
  const seat = config.participants.findIndex((p) => p.id === line.speakerId);
  return (
    <div className="ar-say flex gap-3">
      <Person color={config.participants[seat]?.color ?? "#FFC72C"} index={Math.max(0, seat)} speaking={speaking} className="mt-0.5 h-10 w-10" />
      <div className="min-w-0 flex-1">
        <p className="pb-1 text-sm leading-snug text-muted-foreground"><b className="font-bold text-foreground">{line.name}</b> <i>{line.action}</i>{line.slide !== undefined && <span className="ml-2 inline-block rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-bold text-foreground">Slide {line.slide}</span>}</p>
        <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">{line.text}</p>
        {line.sources && <Sources sources={line.sources} />}
      </div>
    </div>
  );
}

/** The whole conversation, to read back. */
export function Transcript({ messages, config, children }: { messages: SessionMessage[]; config: SessionConfig; children?: ReactNode }) {
  return (
    <section className="rounded-3xl bg-card p-5 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight">What was said</h2>
      <div className="mx-auto mt-6 max-w-3xl space-y-5">
        {messages.map((m, i) => <Said key={i} message={m} config={config} />)}
      </div>
      {children}
    </section>
  );
}
