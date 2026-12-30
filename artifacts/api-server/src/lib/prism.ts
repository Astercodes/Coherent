import { AiBusyError, openai } from "@workspace/integrations-openai-ai-server";

/** What Prism, its drills and the Writers' Room share. */

/** Now and then an answer never comes, and asking again is quicker than waiting. */
const STALLED = 25_000;

export const text = (v: unknown, max = 600) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
export const percent = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : null);
export const list = (v: unknown) => (Array.isArray(v) ? v as Record<string, unknown>[] : []);

/** The same careful words every time, because this isn't the moment for the AI to improvise. */
const CARE = "What you wrote matters more than any question here. If you or someone else could be in danger, please call your local emergency number now. If you're thinking about hurting yourself, you don't have to face it alone: contact a crisis line, or tell someone you trust exactly what you wrote here.";

/** Each model answers only so many questions a minute, so when one has had enough, the next is asked. */
const MODELS = ["gpt-5.1", "gpt-4.1"];
const isBusy = (error: unknown) => (error as { status?: unknown } | null)?.status === 429;

async function firstToAnswer(params: Omit<Parameters<typeof openai.chat.completions.create>[0], "model">, timeout: number) {
  for (const model of MODELS) {
    // A stalled model is asked again. A busy one would only be busy still.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await openai.chat.completions.create({ ...params, model }, { timeout, maxRetries: 0 });
      } catch (error) {
        if (isBusy(error)) break;
        if (attempt === 1 && model === MODELS.at(-1)) throw error;
      }
    }
  }
  throw new AiBusyError();
}

/** Asks for JSON until `read` accepts it, twice at most, with twice the room if the first was cut short. A long answer needs longer than `stalled` ms. */
export async function askFor<T>(rules: string, prompt: string, maxTokens: number, read: (data: Record<string, unknown>) => T | null, stalled = STALLED): Promise<T | { care: string }> {
  let room = maxTokens;
  for (let attempt = 0; attempt < 2; attempt++) {
    const completion = await firstToAnswer({
      max_completion_tokens: room,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: rules }, { role: "user", content: prompt }],
    }, stalled);
    if (completion.choices[0]?.finish_reason === "length") {
      console.warn(`An answer was cut short at ${room} tokens`);
      room *= 2;
    }
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(completion.choices[0]?.message?.content?.match(/\{[\s\S]*\}/)?.[0] ?? "") as Record<string, unknown>;
    } catch {
      continue;
    }
    if (data.care) return { care: CARE };
    const answer = read(data);
    if (answer) return answer;
  }
  throw new Error("The AI's answer couldn't be read");
}
