import OpenAI from "openai";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * AI provider, in order of preference:
 *  1. OPENAI_API_KEY (or the AI_INTEGRATIONS_* pair Replit sets): talks to OpenAI
 *     directly. Needed for the voice features.
 *  2. Vercel AI Gateway, with AI_GATEWAY_API_KEY or the OIDC token Vercel attaches
 *     to every request. Text features work with no key to manage.
 */
const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1";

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

/** OpenAI client for audio, which the gateway's chat API does not cover. */
export function audioClient(): OpenAI {
  if (!directClient) {
    throw new AiNotConfiguredError("Voice features need an OPENAI_API_KEY. Add one to the server's environment.");
  }
  return directClient;
}

function textClient(): { client: OpenAI; viaGateway: boolean } {
  if (directClient) return { client: directClient, viaGateway: false };
  const token = process.env.AI_GATEWAY_API_KEY || requestToken.getStore() || process.env.VERCEL_OIDC_TOKEN;
  if (token) return { client: new OpenAI({ apiKey: token, baseURL: GATEWAY_URL }), viaGateway: true };
  throw new AiNotConfiguredError("AI is not set up yet. Add an OPENAI_API_KEY to the server's environment.");
}

type ChatParams = OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming;

export const openai = {
  chat: {
    completions: {
      create: async (params: ChatParams): Promise<OpenAI.Chat.Completions.ChatCompletion> => {
        const { client, viaGateway } = textClient();
        const model = viaGateway && !params.model.includes("/") ? `openai/${params.model}` : params.model;
        return client.chat.completions.create({ ...params, model });
      },
    },
  },
};
