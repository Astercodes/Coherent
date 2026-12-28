import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type RequestHandler } from "express";
import { databaseUrl, isTemporary } from "@workspace/db/where";

/**
 * Coherent is a single workspace: every table is shared by whoever can reach
 * the API. Sign-in is off for now, so that is anyone with the site's address.
 * Set REQUIRE_SIGN_IN=true, along with APP_PASSWORD, to put the password back.
 */
const signInRequired = process.env.REQUIRE_SIGN_IN === "true";
const password = process.env.APP_PASSWORD ?? "";
const isProduction = process.env.NODE_ENV === "production";

const COOKIE = "coherent_session";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const digest = (value: string) => createHmac("sha256", password).update(value).digest();
const safeEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

function sessionToken(expires: number) {
  return `${expires}.${digest(`session:${expires}`).toString("base64url")}`;
}

function isSignedIn(req: Request): boolean {
  const cookie = (req.headers.cookie ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`));
  if (!cookie) return false;
  const [expires = "", signature = ""] = cookie.slice(COOKIE.length + 1).split(".");
  if (!(Number(expires) > Date.now())) return false;
  return safeEqual(Buffer.from(signature, "base64url"), digest(`session:${expires}`));
}

const missingForSignIn = signInRequired && !password ? ["APP_PASSWORD"] : [];

/** Settings the workspace can't open without. */
const missing = [
  ...missingForSignIn,
  ...(!databaseUrl && !isTemporary ? ["DATABASE_URL"] : []),
];

type AuthState = "open" | "signed_in" | "signed_out" | "not_configured";

function authState(req: Request, needed = missing): AuthState {
  if (needed.length) return "not_configured";
  if (!signInRequired) return "open";
  return isSignedIn(req) ? "signed_in" : "signed_out";
}

/** Lets nobody in who has to sign in first. Routes that keep nothing work without a database. */
export const requireAuth = ({ database }: { database: boolean }): RequestHandler => (req, res, next) => {
  const needed = database ? missing : missingForSignIn;
  const state = authState(req, needed);
  if (state === "signed_out") {
    res.status(401).json({ error: "Please sign in." });
  } else if (state === "not_configured") {
    res.status(503).json({ error: `The server still needs ${needed.join(" and ")}.` });
  } else {
    next();
  }
};

export const authRouter = Router();

authRouter.get("/status", (req, res) => {
  res.json({ state: authState(req), missing, temporary: isTemporary });
});

authRouter.post("/login", async (req, res): Promise<void> => {
  const attempt = (req.body as { password?: unknown } | undefined)?.password;
  if (!password || typeof attempt !== "string" || !safeEqual(digest(attempt), digest(password))) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    res.status(401).json({ error: "That password isn't right." });
    return;
  }
  res.cookie(COOKIE, sessionToken(Date.now() + MAX_AGE_MS), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: MAX_AGE_MS,
    path: "/",
  });
  res.json({ state: "signed_in" satisfies AuthState });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ state: "signed_out" satisfies AuthState });
});
