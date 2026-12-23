import pino from "pino";

/** Writes JSON lines. The dev script pipes them through pino-pretty. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"],
});
