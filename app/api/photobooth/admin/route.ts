import { connection, NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_TOKEN_TTL_MS,
  extractAdminSecretFromRequest,
  getSignedAdminToken,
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
    return NextResponse.json(
      { authorized: false },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const provided = extractAdminSecretFromRequest(request);
  const expected = process.env.ADMIN_SECRET;
  const matchedProvided = Boolean(
    provided && expected && verifySecretToken(provided, expected),
  );
  const authorized =
    matchedProvided || (await isAdminRequestAuthorized(request));

  if (!authorized) {
    return NextResponse.json(
      { authorized: false },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = matchedProvided ? getSignedAdminToken() : undefined;
  const expiresAt = matchedProvided ? Date.now() + ADMIN_TOKEN_TTL_MS : undefined;

  return NextResponse.json(
    { authorized: true, ...(token ? { token, expiresAt } : {}) },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
