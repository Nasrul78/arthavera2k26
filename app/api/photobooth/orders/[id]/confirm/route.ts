import { type NextRequest } from "next/server";
import { isValidUuid } from "@/lib/photobooth/order";
import { confirmOrderPayment, verifySecretToken } from "@/lib/photobooth/server";

function extractToken(request: NextRequest): string | null {
  const headerToken = request.headers.get("x-admin-secret");
  if (headerToken) return headerToken;
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7);
  }
  return null;
}

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/photobooth/orders/[id]/confirm">,
) {
  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return Response.json({ error: "ID pesanan tidak valid." }, { status: 400 });
  }

  const adminSecret = process.env.ADMIN_SECRET;
  const isDev = process.env.NODE_ENV === "development";

  if (!isDev) {
    if (!adminSecret) {
      return Response.json(
        { error: "ADMIN_SECRET belum dikonfigurasi pada server." },
        { status: 503 },
      );
    }
    if (!verifySecretToken(extractToken(request), adminSecret)) {
      return Response.json({ error: "Tidak memiliki akses admin." }, { status: 401 });
    }
  } else if (adminSecret && extractToken(request)) {
    if (!verifySecretToken(extractToken(request), adminSecret)) {
      return Response.json({ error: "Token admin tidak valid." }, { status: 401 });
    }
  }

  try {
    const body = await request.json().catch(() => ({}));
    const externalId =
      body && typeof body === "object" && typeof (body as { externalId?: unknown }).externalId === "string"
        ? (body as { externalId: string }).externalId
        : undefined;

    const confirmed = await confirmOrderPayment(id, {
      provider: isDev ? "dev-confirm" : "admin-confirm",
      externalId,
      rawPayload: body,
    });

    if (confirmed.status === "not_found") {
      return Response.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (confirmed.status === "quota_full") {
      return Response.json(
        {
          error: `Kuota ${confirmed.maxFixOrders} fix order photobooth telah penuh.`,
        },
        { status: 409 },
      );
    }

    return Response.json(
      { order: confirmed.order, ticket: confirmed.ticket },
      { status: 200 },
    );
  } catch (err) {
    console.error("[POST /api/photobooth/orders/[id]/confirm]", err);
    return Response.json({ error: "Gagal mengkonfirmasi pembayaran." }, { status: 500 });
  }
}
