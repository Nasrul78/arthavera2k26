import { type NextRequest } from "next/server";
import type { OrderInput } from "@/lib/photobooth/order";
import { createOrUpdateOrder } from "@/lib/photobooth/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<OrderInput> & { orderId?: string };

    const input: OrderInput = {
      name: typeof body.name === "string" ? body.name : "",
      whatsapp: typeof body.whatsapp === "string" ? body.whatsapp : "",
      email: typeof body.email === "string" ? body.email : "",
      groupSize: typeof body.groupSize === "number" ? body.groupSize : Number(body.groupSize),
      socialConsent: Boolean(body.socialConsent),
      agreeTerms: Boolean(body.agreeTerms),
    };

    const result = await createOrUpdateOrder(input, body.orderId);
    if (!result.ok) {
      return Response.json(
        { error: result.message ?? "Data pemesan belum valid.", errors: result.errors },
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
