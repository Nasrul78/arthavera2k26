import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { verifySecretToken } from "./server";

export const ADMIN_COOKIE_NAME = "arthavera_admin_session";
const ADMIN_COOKIE_PAYLOAD = "arthavera-admin-v1";

function signAdminSession(secret: string): string {
  return createHmac("sha256", secret.trim())
    .update(ADMIN_COOKIE_PAYLOAD)
    .digest("hex");
}

function verifyAdminCookieValue(
  cookieVal: string | undefined,
  secret: string | undefined,
): boolean {
  if (!cookieVal || !secret) return false;
  const expected = signAdminSession(secret);
  const a = Buffer.from(cookieVal.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Extract an admin secret from headers (`x-admin-secret`, `Authorization: Bearer ...`) or URL query (`?admin=`, `?secret=`, `?admin_secret=`). */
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

/** Verify whether an incoming request has valid admin authorization (header, URL query, or signed HttpOnly cookie). */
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

  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminCookieValue(cookieVal, expected)) {
    return true;
  }

  return false;
}

export function getSignedAdminCookieValue(): string | null {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) return null;
  return signAdminSession(expected);
}
