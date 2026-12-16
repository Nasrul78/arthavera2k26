import { connection } from "next/server";
import { PHOTOBOOTH_ORDER_OPENS_AT_MS } from "@/lib/photobooth/schedule";

export async function GET() {
  await connection();
  return Response.json(
    {
      nowMs: Date.now(),
      opensAtMs: PHOTOBOOTH_ORDER_OPENS_AT_MS,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
