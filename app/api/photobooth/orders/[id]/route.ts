import { connection, type NextRequest } from "next/server";
import { isValidUuid } from "@/lib/photobooth/order";
import { getOrderWithTicket } from "@/lib/photobooth/server";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/photobooth/orders/[id]">,
) {
  await connection();
  const { id } = await ctx.params;

  if (!isValidUuid(id)) {
    return Response.json({ error: "ID pesanan tidak valid." }, { status: 400 });
  }

  try {
    const result = await getOrderWithTicket(id);
    if (!result) {
      return Response.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    return Response.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[GET /api/photobooth/orders/[id]]", err);
    return Response.json({ error: "Gagal memuat status pesanan." }, { status: 500 });
  }
}
