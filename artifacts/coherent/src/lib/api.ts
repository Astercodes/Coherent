import { toast } from "@/hooks/use-toast";

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const SIGNED_OUT_EVENT = "coherent:signed-out";

/** Errors that already have a toast, so the query cache doesn't show a second one. */
const announced = new WeakSet<Error>();
export const wasAnnounced = (error: Error) => announced.has(error);

const FALLBACK = "Something went wrong. Please try again.";

/** The server's own message where there is one, never a status line or a stack. */
export function errorMessage(error: unknown): string {
  const data = (error as { data?: { error?: unknown } } | null)?.data;
  if (typeof data?.error === "string") return data.error;
  if (error instanceof RequestError) return error.message;
  if (error instanceof TypeError) return "You seem to be offline. Check your connection and try again.";
  return FALLBACK;
}

export function announce(error: unknown) {
  toast({ variant: "destructive", title: "That didn't work", description: errorMessage(error) });
}

/** Rejects with a message, shown in a toast unless the page shows it itself. */
export function fail(message: string, status: number, quiet = false): never {
  const error = new RequestError(message, status);
  if (!quiet) {
    announced.add(error);
    announce(error);
  }
  throw error;
}

/**
 * fetch() for our own API. It rejects on an error status, with the server's message,
 * and shows that message in a toast. Pass `quiet` where the page shows the error itself.
 */
export async function apiFetch(input: string, { quiet = false, ...init }: RequestInit & { quiet?: boolean } = {}) {
  try {
    const response = await fetch(input, init);
    if (response.ok) return response;
    if (response.status === 401) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
    throw new RequestError(typeof body?.error === "string" ? body.error : FALLBACK, response.status);
  } catch (error) {
    if (!quiet && error instanceof Error && error.name !== "AbortError") {
      announced.add(error);
      announce(error);
    }
    throw error;
  }
}

export const postJson = (input: string, body: unknown, options: { quiet?: boolean } = {}) =>
  apiFetch(input, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...options,
  });

/** Base64 without spreading the whole file onto the call stack, which fails on long recordings. */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error ?? new Error("The recording couldn't be read."));
    reader.readAsDataURL(blob);
  });
}
