import express, { type ErrorRequestHandler, type Express, type IRouter } from "express";
import pinoHttp from "pino-http";
import { AiBusyError, AiNotConfiguredError, withGatewayToken } from "@workspace/integrations-openai-ai-server";
import { authRouter, requireAuth } from "./lib/auth";
import { logger } from "./lib/logger";
import healthRouter from "./routes/health";

const handleError: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof AiNotConfiguredError) {
    res.status(503).json({ error: err.message });
    return;
  }
  if (err instanceof AiBusyError) {
    res.status(503).json({ error: "A lot is being asked of the AI right now. Wait a minute, then try again." });
    return;
  }
  const status = (err as { status?: unknown; type?: unknown }).type ? Number((err as { status?: unknown }).status) : 500;
  if (status >= 400 && status < 500) {
    // Raised by the body parser: malformed JSON, or a body over the limit.
    res.status(status).json({ error: status === 413 ? "That is too large to send." : "Invalid request" });
    return;
  }
  req.log.error({ err }, "Unhandled error");
  res.status(500).json({ error: "Something went wrong. Please try again." });
};

/** Everything around the routes: logging, sign-in, the AI's token and errors. */
export function createApp(router: IRouter, needs = { database: true }): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: req.url?.split("?")[0] }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );

  app.use("/api", healthRouter);
  app.use("/api/auth", express.json({ limit: "10kb" }), authRouter);
  app.use("/api", requireAuth(needs), express.json({ limit: "25mb" }));

  app.use("/api", (req, _res, next) => {
    const token = req.headers["x-vercel-oidc-token"];
    withGatewayToken(typeof token === "string" ? token : undefined, next);
  });
  app.use("/api", router);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(handleError);
  return app;
}
