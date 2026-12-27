import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";

/**
 * Tells visitors apart without accounts, so one can't open or carry on another's
 * conversation. It says nothing about who they are.
 */
const COOKIE = "coherent_visitor";
/** The longest browsers allow. */
const MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

export function visitorId(req: Request): string | undefined {
  return (req.headers.cookie ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f-]{36})(?:;|$)`))?.[1];
}

/** The visitor's id, giving them one if this is their first time. */
export function knownVisitor(req: Request, res: Response): string {
  const id = visitorId(req) ?? randomUUID();
  res.cookie(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_MS,
    path: "/",
  });
  return id;
}
