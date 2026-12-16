import { connection, NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  extractAdminSecretFromRequest,
  getSignedAdminCookieValue,
  isAdminRequestAuthorized,
} from "@/lib/photobooth/admin";
import { verifySecretToken } from "@/lib/photobooth/server";

export async function GET(request: NextRequest) {
  await connection();
  const sp = request.nextUrl.searchParams;
  const adminParam = sp.get("admin");
  const wantsLogout =
    sp.get("guard") === "1" || adminParam === "0" || adminParam === "false";

  if (wantsLogout) {
    const res = NextResponse.json(
      { authorized: false },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
    res.cookies.delete(ADMIN_COOKIE_NAME);
    return res;
  }

  const provided = extractAdminSecretFromRequest(request);
  const expected = process.env.ADMIN_SECRET;
  const matchedProvided = Boolean(
    provided && expected && verifySecretToken(provided, expected),
  );
  const authorized =
    matchedProvided || (await isAdminRequestAuthorized(request));

  const res = NextResponse.json(
    { authorized },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );

  if (matchedProvided) {
    const signed = getSignedAdminCookieValue();
    if (signed) {
      res.cookies.set(ADMIN_COOKIE_NAME, signed, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12, // 12 hours
      });
    }
  }

  return res;
}
