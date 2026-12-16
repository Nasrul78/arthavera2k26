import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { verifySecretToken } from "./server";

export const ADMIN_TOKEN_TTL_MS = 36 * 60 * 60 * 1000; // 36 hours
const ADMIN_TOKEN_PAYLOAD = "arthavera-admin-v1";

function signAdminSession(secret: string): string {
  return createHmac("sha256", secret.trim())
    .update(ADMIN_TOKEN_PAYLOAD)
    .digest("hex");
}

export function verifyAdminToken(
  token: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!token || !secret) return false;
  const expected = signAdminSession(secret);
  const a = Buffer.from(token.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Extract a raw admin secret from headers (`x-admin-secret`, `Authorization: Bearer ...`) or URL query (`?admin=`, `?secret=`, `?admin_secret=`). */
export function extractAdminSecretFromRequest(request: NextRequest): string | null {
  const headerToken = request.headers.get("x-admin-secret");
  if (headerToken) return headerToken;

  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7);
  }

  const sp = request.nextUrl.searchParams;
  return (
    sp.get("admin_secret") ??
    sp.get("secret") ??
    sp.get("admin") ??
    null
  );
}

/** Extract a signed client admin token from `x-admin-token` header, `?admin_token=` query, or `arthavera_admin_token` cookie. */
export function extractSignedAdminTokenFromRequest(
  request: NextRequest,
): string | null {
  const fromHeader = request.headers.get("x-admin-token");
  if (fromHeader) return fromHeader;

  const fromQuery = request.nextUrl.searchParams.get("admin_token");
  if (fromQuery) return fromQuery;

  const rawCookie = request.cookies.get("arthavera_admin_token")?.value;
  if (rawCookie) {
    try {
      const parsed = JSON.parse(decodeURIComponent(rawCookie)) as {
        token?: unknown;
        expiresAt?: unknown;
      };
      if (
        typeof parsed.token === "string" &&
        typeof parsed.expiresAt === "number" &&
        Date.now() < parsed.expiresAt
      ) {
        return parsed.token;
      }
    } catch {
      // Ignore malformed cookie
    }
  }

  return null;
}

/** Verify whether an incoming request has valid admin authorization (header, URL query, or signed localStorage token). */
export async function isAdminRequestAuthorized(
  request: NextRequest,
): Promise<boolean> {
  const sp = request.nextUrl.searchParams;
  if (sp.get("guard") === "1") return false;
  const adminParam = sp.get("admin");
  if (adminParam === "0" || adminParam === "false") return false;

  const expected = process.env.ADMIN_SECRET;
  const provided = extractAdminSecretFromRequest(request);

  if (provided && expected && verifySecretToken(provided, expected)) {
    return true;
  }

  const signedToken = extractSignedAdminTokenFromRequest(request);
  if (verifyAdminToken(signedToken, expected)) {
    return true;
  }

  return false;
}

export function getSignedAdminToken(): string | null {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) return null;
  return signAdminSession(expected);
}
