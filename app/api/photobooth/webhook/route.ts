import { type NextRequest } from "next/server";
import { confirmPaymentByAmount, verifySecretToken } from "@/lib/photobooth/server";

function extractWebhookSecret(request: NextRequest): string | null {
  const headerSecret = request.headers.get("x-webhook-secret");
  if (headerSecret) return headerSecret;
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7);
  }
  return null;
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;
  const isDev = process.env.NODE_ENV === "development";

  if (!isDev) {
    if (!webhookSecret) {
      return Response.json(
        { error: "PAYMENT_WEBHOOK_SECRET belum dikonfigurasi pada server." },
        { status: 503 },
      );
    }
    if (!verifySecretToken(extractWebhookSecret(request), webhookSecret)) {
      return Response.json({ error: "Signature webhook tidak valid." }, { status: 401 });
    }
  } else if (webhookSecret && extractWebhookSecret(request)) {
    if (!verifySecretToken(extractWebhookSecret(request), webhookSecret)) {
      return Response.json({ error: "Signature webhook tidak valid." }, { status: 401 });
    }
  }

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const rawAmount = payload.amount ?? payload.gross_amount ?? payload.total;
    const amount = typeof rawAmount === "number" ? Math.round(rawAmount) : Number(rawAmount);

    if (!Number.isInteger(amount) || amount <= 0) {
      return Response.json({ error: "Nominal pembayaran tidak valid." }, { status: 400 });
    }

    const externalId =
      typeof payload.externalId === "string"
        ? payload.externalId
        : typeof payload.transaction_id === "string"
          ? payload.transaction_id
          : undefined;

    const provider = typeof payload.provider === "string" ? payload.provider : "qris-webhook";

    const result = await confirmPaymentByAmount(amount, {
      provider,
      externalId,
      rawPayload: payload,
    });

    return Response.json(result, { status: 200 });
  } catch (err) {
    console.error("[POST /api/photobooth/webhook]", err);
    return Response.json({ error: "Gagal memproses notifikasi pembayaran." }, { status: 500 });
  }
}
