import express, { type ErrorRequestHandler, type Express } from "express";
import pinoHttp from "pino-http";
import { AiNotConfiguredError, withGatewayToken } from "@workspace/integrations-openai-ai-server";
import router from "./routes";
import { authRouter, requireAuth } from "./lib/auth";
import { logger } from "./lib/logger";
import healthRouter from "./routes/health";

const app: Express = express();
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
app.use("/api", requireAuth, express.json({ limit: "25mb" }));

app.use("/api", (req, _res, next) => {
  const token = req.headers["x-vercel-oidc-token"];
  withGatewayToken(typeof token === "string" ? token : undefined, next);
});
app.use("/api", router);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const handleError: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof AiNotConfiguredError) {
    res.status(503).json({ error: err.message });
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
app.use(handleError);

export default app;
