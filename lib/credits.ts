import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const FREE_CREDITS = 10;
export const CREDIT_COOKIE = "aligncv_free_credits";
export type AnalysisMode = "humanize" | "align" | "both";

export function costForMode(mode: AnalysisMode): number {
  return mode === "both" ? 3 : 1;
}

function secret(): string {
  const value = process.env.ALIGNCV_CREDIT_SECRET || (process.env.NODE_ENV !== "production" ? "local-aligncv-testing-secret-change-before-deploy" : "");
  if (!value) throw new Error("ALIGNCV_CREDIT_SECRET must be set in production.");
  return value;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function encodeBalance(remaining: number): string {
  const payload = Buffer.from(JSON.stringify({ v: 1, remaining, issuedAt: Date.now() })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeBalance(token?: string): number {
  if (!token) return FREE_CREDITS;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return FREE_CREDITS;
  try {
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return FREE_CREDITS;
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed.v !== 1 || !Number.isInteger(parsed.remaining) || parsed.remaining < 0 || parsed.remaining > FREE_CREDITS) return FREE_CREDITS;
    return parsed.remaining;
  } catch {
    return FREE_CREDITS;
  }
}

export function getRemainingCredits(request: NextRequest): number {
  return decodeBalance(request.cookies.get(CREDIT_COOKIE)?.value);
}

export function creditCookie(remaining: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${CREDIT_COOKIE}=${encodeBalance(remaining)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`;
}

export function creditResponseHeaders(remaining: number): HeadersInit {
  return { "Set-Cookie": creditCookie(remaining), "Cache-Control": "no-store" };
}
