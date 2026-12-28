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

/** Perplexity's model looks things up on the live web before it answers. It is only on the gateway. */
const WEB_MODEL = "perplexity/sonar";

type WebQuestion = {
  system: string; prompt: string; schema: Record<string, unknown>; maxTokens: number;
  /** Pages published between these days only, as YYYY-MM-DD. */
  after?: string; before?: string;
  /** Up to 20 sites: the only ones to search, or, each with a minus in front, ones to leave out. */
  sites?: string[];
};

/**
 * Asks something that needs today's web. Answers with JSON that follows `schema`, and
 * with the pages the search really found, so that a made-up link can be told apart.
 */
export async function askTheWeb({ system, prompt, schema, maxTokens, after, before, sites }: WebQuestion, timeoutMs: number): Promise<{ data: unknown; sources: WebSource[] }> {
  const american = (day: string) => day.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$2/$3/$1");
  let failure: unknown;
  // Now and then an answer never comes, or its JSON is cut short. A second try is nearly always fine.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { content } = await askGateway<{ content: { type: string; text?: string; url?: string; title?: string }[] }>("language", WEB_MODEL, {
        prompt: [{ role: "system", content: system }, { role: "user", content: [{ type: "text", text: prompt }] }],
        maxOutputTokens: maxTokens,
        temperature: 0.2,
        responseFormat: { type: "json", schema },
        providerOptions: {
          perplexity: {
            web_search_options: { search_context_size: "high" },
            ...(after && { search_after_date_filter: american(after) }),
            ...(sites && { search_domain_filter: sites }),
            ...(before && { search_before_date_filter: american(before) }),
          },
        },
      }, timeoutMs);
      const text = content.map((part) => (part.type === "text" ? part.text ?? "" : "")).join("");
      return {
        data: JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? ""),
        sources: content.flatMap((part) => (part.type === "source" && part.url ? [{ url: part.url, title: part.title ?? "" }] : [])),
      };
    } catch (error) {
      if (error instanceof AiNotConfiguredError) throw error;
      failure = error;
    }
  }
  throw failure;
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
      /** An answer that takes longer than `timeout` ms is asked for again, twice at most. */
      create: async (params: ChatParams, options?: { timeout: number }): Promise<OpenAI.Chat.Completions.ChatCompletion> => {
        const { client, viaGateway } = textClient();
        const model = viaGateway && !params.model.includes("/") ? `openai/${params.model}` : params.model;
        return client.chat.completions.create({ ...params, model }, options);
      },
    },
  },
};
