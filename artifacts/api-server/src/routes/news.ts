import { Router, type Request, type Response } from "express";
import { AiBusyError, AiNotConfiguredError, askTheWeb } from "@workspace/integrations-openai-ai-server";
import {
  answerPrompt, answerSchema, clip, deskPrompt, deskSchema, factsPrompt, factsSchema, MAX_TITLE, readAnswer, readBriefing, readDay, readDesk, readEvent, readFacts,
  readWider, shift, system, widerPrompt, widerSchema, type Asked,
} from "../lib/news";
import { anySites, sitesFor } from "../lib/news-sites";

const router = Router();

/** Most answers take 5 to 20 seconds. */
const PATIENCE = 50_000;

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Everyone who asks for the same news gets the same copy, kept by Vercel's network, so
 * the web is searched once and not once for each reader. A day that is over hardly changes.
 */
function share(res: Response, day: string) {
  const over = day < shift(today(), -1);
  res.set("Cache-Control", `public, max-age=300, s-maxage=${over ? 604_800 : 10_800}, stale-while-revalidate=${over ? 604_800 : 21_600}`);
}

function failed(req: Request, res: Response, err: unknown, message: string) {
  if (err instanceof AiNotConfiguredError) throw err;
  if (err instanceof AiBusyError) {
    res.status(503).set("Retry-After", "60").json({ error: "A lot of people are asking at once. Please try again in a minute." });
    return;
  }
  req.log.error({ err }, "News failed");
  res.status(502).json({ error: message });
}

/** The day's news for a place, a topic, or both. */
router.get("/briefing", async (req, res): Promise<void> => {
  const desk = readDesk(req.query);
  if (!desk) { res.status(400).json({ error: "There's no news desk for that." }); return; }
  try {
    const { data, sources } = await askTheWeb({
      system, prompt: deskPrompt(desk), schema: deskSchema, maxTokens: 5000, after: shift(desk.day, -9), before: shift(desk.day, 2), sites: sitesFor(desk),
    }, PATIENCE);
    const briefing = readBriefing(data, sources, desk);
    if (!briefing.stories.length) req.log.warn({ found: sources.length }, "No stories could be backed by a source");
    // Nothing found may be bad luck, so it isn't kept for the next reader.
    else share(res, desk.day);
    res.json({ ...briefing, at: new Date().toISOString() });
  } catch (err) {
    failed(req, res, err, "The news couldn't be fetched. Please try again.");
  }
});

/** One event in detail. `facts` is what happened and `wider` is what it's tied to, asked for side by side. */
router.get("/event/:part", async (req, res): Promise<void> => {
  const event = readEvent(req.query);
  const { part } = req.params;
  if (!event || (part !== "facts" && part !== "wider")) { res.status(400).json({ error: "That event can't be looked up." }); return; }
  try {
    const { data, sources } = await askTheWeb({
      system, maxTokens: 5000, before: shift(event.day, 2), sites: anySites,
      ...(part === "facts" ? { prompt: factsPrompt(event), schema: factsSchema } : { prompt: widerPrompt(event), schema: widerSchema }),
    }, PATIENCE);
    const read = part === "facts" ? readFacts(data, sources) : readWider(data, sources, event);
    if ("happened" in read ? read.happened.length : read.connections.length) share(res, event.day);
    res.json(read);
  } catch (err) {
    failed(req, res, err, "This event couldn't be looked up. Please try again.");
  }
});

router.post("/ask", async (req, res): Promise<void> => {
  const { subject, known, question, before } = req.body as Record<string, unknown>;
  const asked = clip(question, 500);
  const day = readDay(req.body.day);
  if (!asked || !day) { res.status(400).json({ error: "Ask a question first." }); return; }
  const earlier = (Array.isArray(before) ? before as Partial<Asked>[] : []).slice(-5).map((b) => ({ question: clip(b?.question, 500), answer: clip(b?.answer, 1500) }));
  try {
    const { data, sources } = await askTheWeb({
      system, prompt: answerPrompt({ subject: clip(subject, MAX_TITLE), known: clip(known, 6000), before: earlier, question: asked, day }),
      schema: answerSchema, maxTokens: 1500, sites: anySites,
    }, PATIENCE);
    const answer = readAnswer(data, sources);
    if (!answer.answer) throw new Error("The answer was empty");
    res.json(answer);
  } catch (err) {
    failed(req, res, err, "That question couldn't be answered. Please try again.");
  }
});

export default router;
