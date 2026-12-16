import { connection, type NextRequest } from "next/server";
import type { OrderInput } from "@/lib/photobooth/order";
import { isAdminRequestAuthorized } from "@/lib/photobooth/admin";
import {
  createOrUpdateOrder,
  getPhotoboothQuotaStatus,
} from "@/lib/photobooth/server";

export async function GET() {
  await connection();
  try {
    const quota = await getPhotoboothQuotaStatus();
    return Response.json(
      { quota },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (err) {
    console.error("[GET /api/photobooth/orders]", err);
    return Response.json(
      { error: "Gagal memuat kuota pemesanan photobooth." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<OrderInput> & {
      orderId?: string;
    };

    const input: OrderInput = {
      name: typeof body.name === "string" ? body.name : "",
      whatsapp: typeof body.whatsapp === "string" ? body.whatsapp : "",
      groupSize:
        typeof body.groupSize === "number"
          ? body.groupSize
          : Number(body.groupSize),
      socialConsent: Boolean(body.socialConsent),
      agreeTerms: Boolean(body.agreeTerms),
    };

    const isAdmin = await isAdminRequestAuthorized(request);
    const result = await createOrUpdateOrder(input, body.orderId, {
      bypassSchedule: isAdmin,
    });
    if (!result.ok) {
      return Response.json(
        {
          error: result.message ?? "Data pemesan belum valid.",
          errors: result.errors,
        },
        { status: result.status },
      );
    }

    return Response.json(
      { order: result.order },
      { status: result.created ? 201 : 200 },
    );
  } catch (err) {
    console.error("[POST /api/photobooth/orders]", err);
    const message =
      err instanceof Error && err.message.startsWith("Antrean pembayaran")
        ? err.message
        : "Gagal menyimpan pesanan ke database. Coba lagi sebentar.";
    return Response.json({ error: message }, { status: 500 });
  }
}
