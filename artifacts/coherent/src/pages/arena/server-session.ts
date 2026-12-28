import { postJson, RequestError, announce } from "@/lib/api";
import type { SessionConfig, SessionMessage } from "./types";

/** What the server needs to set a scene. */
export const sceneRequest = ({ talk: _talk, ending: _ending, pitch, ...scene }: SessionConfig) => ({
  ...scene,
  // The pictures of the slides stay in the browser. The server only needs to know what's on them.
  ...(pitch && { pitch: { minutes: pitch.minutes, ...(pitch.deck && { deck: { name: pitch.deck.name, slides: pitch.deck.slides.map(({ title, text }) => ({ title, text })) } }) } }),
});

/**
 * The server's copy of a conversation. It can be gone: the session is from another day,
 * or the server restarted. Then it is made again from what this browser has.
 */
export class ServerSession {
  constructor(private id: number | null, private readonly config: SessionConfig) {}

  /** `before` is the conversation so far, without what `details` adds to it. */
  async post(action: "respond" | "score", before: SessionMessage[], details: object = {}, quiet = false): Promise<Response> {
    const { meeting, subject, news } = this.config;
    const body = { ...details, ...(meeting && { meeting }), ...(subject && { subject }), ...(news && { news }) };
    if (this.id !== null) {
      try {
        return await postJson(`/api/arena/${this.id}/${action}`, body, { quiet: true });
      } catch (error) {
        if (!(error instanceof RequestError && error.status === 404)) {
          if (!quiet) announce(error);
          throw error;
        }
        this.id = null;
      }
    }
    const history = before.filter((m) => m.role !== "scene");
    const response = await postJson("/api/arena/resume", { ...sceneRequest(this.config), history }, { quiet });
    this.id = ((await response.json()) as { sessionId: number }).sessionId;
    return postJson(`/api/arena/${this.id}/${action}`, body, { quiet });
  }
}
