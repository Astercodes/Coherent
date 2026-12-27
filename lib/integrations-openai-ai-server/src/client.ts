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

async function askGateway<T>(kind: "speech" | "transcription", model: string, body: unknown, timeoutMs: number): Promise<T> {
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
