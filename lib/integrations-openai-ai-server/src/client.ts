import OpenAI from "openai";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * AI provider, in order of preference:
 *  1. OPENAI_API_KEY (or the AI_INTEGRATIONS_* pair Replit sets): talks to OpenAI
 *     directly.
 *  2. Vercel AI Gateway, with AI_GATEWAY_API_KEY or the OIDC token Vercel attaches
 *     to every request. Text and voice both work with no key to manage.
 */
const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1";
/** Speech and transcription have their own endpoints on the gateway. */
const GATEWAY_AUDIO_URL = "https://ai-gateway.vercel.sh/v4/ai";

const requestToken = new AsyncLocalStorage<string | undefined>();

/** Runs `fn` with the per-request Vercel OIDC token available to the AI client. */
export function withGatewayToken<T>(token: string | undefined, fn: () => T): T {
  return requestToken.run(token, fn);
}

export class AiNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

const directKey = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
const directBaseUrl = process.env.OPENAI_BASE_URL || process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || undefined;

const directClient = directKey ? new OpenAI({ apiKey: directKey, baseURL: directBaseUrl }) : null;

/** The direct OpenAI client, or null when requests go through the gateway. */
export const directOpenAi = () => directClient;

const gatewayToken = () => process.env.AI_GATEWAY_API_KEY || requestToken.getStore() || process.env.VERCEL_OIDC_TOKEN;

export const hasGateway = () => Boolean(gatewayToken());

const notConfigured = () => new AiNotConfiguredError("AI is not set up yet. Add an OPENAI_API_KEY to the server's environment.");

/** Models that asked for a pause, and until when. */
const resting = new Map<string, number>();

/**
 * Calls a speech or transcription model on the gateway. The gateway limits how often each
 * model can be used (five times a minute on its free tier), so `models` lists equals, best
 * first, and the next one answers when the one before it is busy or fails.
 */
export async function gatewayAudio<T>(kind: "speech" | "transcription", models: string[], body: unknown, timeoutMs: number): Promise<T> {
  const ready = models.filter((m) => (resting.get(m) ?? 0) < Date.now());
  let failure: unknown;
  for (const model of ready.length ? ready : models) {
    try {
      return await askGateway<T>(kind, model, body, timeoutMs);
    } catch (error) {
      if (error instanceof AiNotConfiguredError) throw error;
      failure = error;
    }
  }
  throw failure;
}

/** A page an answer was drawn from. */
export type WebSource = { url: string; title: string };

/**
 * What can look things up on the live web, best first. The gateway allows each model only so
 * many questions a minute (five on its free tier), so the next one answers when one is busy.
 * Perplexity's searches by itself (its sonar-pro counts towards the same limit). The other is
 * given a search tool.
 */
const WEB_MODELS = ["perplexity/sonar", "openai/gpt-4.1"];

/** Every model that could answer has been asked too often in the last minute. */
export class AiBusyError extends Error {
  constructor() {
    super("Every web model has reached its limit for this minute");
    this.name = "AiBusyError";
  }
}

type WebQuestion = {
  system: string; prompt: string; schema: Record<string, unknown>; maxTokens: number;
  /** Pages published between these days only, as YYYY-MM-DD. */
  after?: string; before?: string;
  /** Up to 20 sites: the only ones to search, or, each with a minus in front, ones to leave out. */
  sites?: string[];
};

type WebAnswer = { data: unknown; sources: WebSource[] };

/** The parts of a model's answer that matter here. */
type Part =
  | { type: "text"; text: string }
  | { type: "source"; url?: string; title?: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; input: string | object }
  | { type: "tool-result"; toolCallId: string; toolName: string; result: { results?: { url: string; title?: string | null; publish_date?: string | null; excerpts: string[] }[]; message?: string } }
  | { type: "reasoning" };

const american = (day: string) => day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$2/$3/$1");

const readJson = (content: Part[]) => JSON.parse(content.map((part) => (part.type === "text" ? part.text : "")).join("").match(/\{[\s\S]*\}/)?.[0] ?? "");

/**
 * Asks something that needs today's web. Answers with JSON that follows `schema`, and
 * with the pages the search really found, so that a made-up link can be told apart.
 */
export async function askTheWeb(question: WebQuestion, timeoutMs: number): Promise<WebAnswer> {
  const until = Date.now() + timeoutMs * 2;
  const ready = WEB_MODELS.filter((m) => (resting.get(m) ?? 0) < Date.now());
  let failure: unknown = new AiBusyError();
  let busy = ready.length < WEB_MODELS.length;
  // Now and then an answer never comes, or its JSON is cut short, and then the next model is asked too.
  for (const model of ready) {
    const left = Math.min(timeoutMs, until - Date.now());
    if (left < 5000) break;
    try {
      return await (model.startsWith("perplexity/") ? askSearcher : askWithSearchTool)(model, question, left);
    } catch (error) {
      if (error instanceof AiNotConfiguredError) throw error;
      console.warn(`Web question failed on ${model}: ${error instanceof Error ? error.message : error}`);
      if (error instanceof AiBusyError) busy = true;
      else failure = error;
    }
  }
  // A busy model may well answer in a minute, so that is the thing to say.
  throw busy ? new AiBusyError() : failure;
}

async function askSearcher(model: string, { system, prompt, schema, maxTokens, after, before, sites }: WebQuestion, timeoutMs: number): Promise<WebAnswer> {
  const { content } = await askGateway<{ content: Part[] }>("language", model, {
    prompt: [{ role: "system", content: system }, { role: "user", content: [{ type: "text", text: prompt }] }],
    maxOutputTokens: maxTokens,
    temperature: 0.2,
    responseFormat: { type: "json", schema },
    providerOptions: {
      perplexity: {
        web_search_options: { search_context_size: "high" },
        ...(after && { search_after_date_filter: american(after) }),
        ...(before && { search_before_date_filter: american(before) }),
        ...(sites && { search_domain_filter: sites }),
      },
    },
  }, timeoutMs);
  return {
    data: readJson(content),
    sources: content.flatMap((part) => (part.type === "source" && part.url ? [{ url: part.url, title: part.title ?? "" }] : [])),
  };
}

/** The day, or the month, that a newspaper put in an article's address: /2026/12/28/, /28-12-2026/, -2026-12-28, /20261228 or /2026/12/. */
export function dayInAddress(url: string): string | null {
  const day = url.match(/(?<!\d)(20\d\d)[/-]?(0[1-9]|1[0-2])[/-]?(0[1-9]|[12]\d|3[01])(?!\d)/);
  if (day) return day.slice(1).join("-");
  const turned = url.match(/(?<!\d)(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])-(20\d\d)(?!\d)/);
  if (turned) return turned.slice(1).reverse().join("-");
  const month = url.match(/\/(20\d\d)[/-](0[1-9]|1[0-2])\//);
  return month ? month.slice(1).join("-") : null;
}

/** The gateway runs the searches. The model then gets the results back with the question, and answers. */
async function askWithSearchTool(model: string, { system, prompt, schema, maxTokens, after, before, sites }: WebQuestion, timeoutMs: number): Promise<WebAnswer> {
  const until = Date.now() + timeoutMs;
  const barred = sites?.filter((site) => site.startsWith("-")).map((site) => site.slice(1));
  const sourcePolicy = {
    ...(sites && (barred?.length ? { excludeDomains: barred } : { includeDomains: sites })),
    ...(after && { afterDate: after }),
  };
  // Some old pages come back dated today. Where dates matter, only an address that carries its date is believed.
  const inTime = ({ url }: { url: string }) => {
    if (!after) return true;
    const day = dayInAddress(url);
    return Boolean(day && day >= after.slice(0, day.length) && (!before || day <= before));
  };
  const messages: unknown[] = [
    { role: "system", content: `${system}\n\nSearch the web before you answer.${before ? ` Leave out anything published after ${before}.` : ""} Use only what the results say, date each event by when the results say it happened, and answer in JSON.` },
    { role: "user", content: [{ type: "text", text: prompt }] },
  ];
  const sources: WebSource[] = [];
  for (let step = 0; step < 3; step++) {
    const searched = sources.length > 0;
    const { content } = await askGateway<{ content: Part[] }>("language", model, {
      prompt: messages,
      maxOutputTokens: maxTokens,
      temperature: 0.2,
      ...(searched
        ? { responseFormat: { type: "json", schema } }
        : {
          tools: [{ type: "provider", id: "gateway.parallel_search", name: "parallel_search", args: { mode: "fast", maxResults: 20, maxCharsTotal: 40_000, sourcePolicy } }],
          toolChoice: { type: "required" },
        }),
    }, Math.max(1000, until - Date.now()));
    if (searched) return { data: readJson(content), sources };
    const found = content.flatMap((part) => (part.type === "tool-result" ? part.result.results ?? [] : [])).filter(inTime);
    if (!found.length) {
      const said = content.flatMap((part) => (part.type === "tool-result" && part.result.message ? [part.result.message] : []));
      console.warn(`${model}'s search came back empty: ${said.join(" ") || content.map((part) => part.type).join(", ")}`);
      continue;
    }
    sources.push(...found.map(({ url, title }) => ({ url, title: title ?? "" })));
    messages.push({ role: "user", content: [{ type: "text", text: `What the searches found:\n${JSON.stringify(found)}` }] });
  }
  throw new Error(`${model} found nothing`);
}

async function askGateway<T>(kind: "speech" | "transcription" | "language", model: string, body: unknown, timeoutMs: number): Promise<T> {
  const token = gatewayToken();
  if (!token) throw notConfigured();
  const response = await fetch(`${GATEWAY_AUDIO_URL}/${kind}-model`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "ai-gateway-protocol-version": "0.0.1",
      [`ai-${kind}-model-specification-version`]: "4",
      "ai-model-id": model,
      ...(kind === "language" && { "ai-language-model-id": model, "ai-language-model-streaming": "false" }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after"));
    resting.set(model, Date.now() + (seconds > 0 ? Math.min(seconds, 60) : 15) * 1000);
    if (kind === "language") throw new AiBusyError();
  }
  if (!response.ok) throw new Error(`${model} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return (await response.json()) as T;
}

function textClient(): { client: OpenAI; viaGateway: boolean } {
  if (directClient) return { client: directClient, viaGateway: false };
  const token = gatewayToken();
  if (token) return { client: new OpenAI({ apiKey: token, baseURL: GATEWAY_URL }), viaGateway: true };
  throw notConfigured();
}

type ChatParams = OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming;

export const openai = {
  chat: {
    completions: {
      /** An answer that takes longer than `timeout` ms is asked for again, twice at most, or `maxRetries` times. */
      create: async (params: ChatParams, options?: { timeout: number; maxRetries?: number }): Promise<OpenAI.Chat.Completions.ChatCompletion> => {
        const { client, viaGateway } = textClient();
        const model = viaGateway && !params.model.includes("/") ? `openai/${params.model}` : params.model;
        return client.chat.completions.create({ ...params, model }, options);
      },
    },
  },
};
