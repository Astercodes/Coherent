import { openai } from "@workspace/integrations-openai-ai-server";

/** What Prism, its drills and the Writers' Room share. */

/** Now and then an answer never comes, and asking again is quicker than waiting. */
const STALLED = 25_000;

export const text = (v: unknown, max = 600) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
export const percent = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : null);
export const list = (v: unknown) => (Array.isArray(v) ? v as Record<string, unknown>[] : []);

/** The same careful words every time, because this isn't the moment for the AI to improvise. */
const CARE = "What you wrote matters more than any question here. If you or someone else could be in danger, please call your local emergency number now. If you're thinking about hurting yourself, you don't have to face it alone: contact a crisis line, or tell someone you trust exactly what you wrote here.";

/** Asks for JSON until `read` accepts it, twice at most. A long answer needs longer than `stalled` ms. */
export async function askFor<T>(rules: string, prompt: string, maxTokens: number, read: (data: Record<string, unknown>) => T | null, stalled = STALLED): Promise<T | { care: string }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: rules }, { role: "user", content: prompt }],
    }, { timeout: stalled });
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
