import "server-only";

import { timingSafeEqual } from "node:crypto";
import { and, asc, eq, lt, or, sql } from "drizzle-orm";
import { photoboothConfig } from "@/config/photobooth";
import {
  getDb,
  photoboothOrders,
  photoboothPaymentEvents,
  photoboothTickets,
  type PhotoboothOrderRow,
  type PhotoboothTicketRow,
} from "@/lib/db";
import {
  computeUniqueCode,
  isValidUuid,
  normalizeWhatsapp,
  validateOrder,
  type Order,
  type OrderErrors,
  type OrderInput,
  type Ticket,
} from "./order";
import { isPhotoboothOrderOpen } from "./schedule";

/** Pending orders expire after 60 minutes, releasing their 3-digit unique nominal suffix. */
const PENDING_ORDER_TTL_MS = 60 * 60 * 1000;
const UNIQUE_CODE_MIN = 101;
const UNIQUE_CODE_COUNT = 899; // 101..999

export function serializeOrder(row: PhotoboothOrderRow): Order {
  return {
    id: row.id,
    name: row.name,
    whatsapp: row.whatsapp,
    email: row.email,
    groupSize: row.groupSize,
    socialConsent: row.socialConsent,
    packageId: row.packageId,
    basePrice: row.basePrice,
    uniqueCode: row.uniqueCode,
    total: row.total,
    status: row.status,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeTicket(
  orderRow: PhotoboothOrderRow,
  ticketRow: PhotoboothTicketRow,
): Ticket {
  return {
    ...serializeOrder(orderRow),
    status: "paid",
    ticketId: ticketRow.id,
    queueNumber: ticketRow.queueNumber,
    ticketCode: ticketRow.ticketCode,
    paidAt: (orderRow.paidAt ?? ticketRow.createdAt).toISOString(),
    paymentMethod: orderRow.paymentMethod,
  };
}

function formatQueueNumber(seq: number): string {
  return `A-${String(seq).padStart(3, "0")}`;
}

function formatTicketCode(seq: number): string {
  return `AV26-PB-${String(seq).padStart(3, "0")}`;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; cause?: { code?: unknown } };
  return record.code === "23505" || record.cause?.code === "23505";
}

export function verifySecretToken(provided: string | null, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided.trim());
  const b = Buffer.from(expected.trim());
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Mark expired pending orders so their unique nominal codes return to the pool. */
export async function expireStalePendingOrders(): Promise<void> {
  const db = getDb();
  const now = new Date();
  await db
    .update(photoboothOrders)
    .set({ status: "expired", updatedAt: now })
    .where(and(eq(photoboothOrders.status, "pending"), lt(photoboothOrders.expiresAt, now)));
}

async function pickAvailableUniqueCode(seedInput: string): Promise<number> {
  const db = getDb();
  const activeRows = await db
    .select({ uniqueCode: photoboothOrders.uniqueCode })
    .from(photoboothOrders)
    .where(eq(photoboothOrders.status, "pending"));

  const used = new Set(activeRows.map((r) => r.uniqueCode));
  const preferred = computeUniqueCode(seedInput);

  for (let offset = 0; offset < UNIQUE_CODE_COUNT; offset++) {
    const candidate =
      UNIQUE_CODE_MIN + ((preferred - UNIQUE_CODE_MIN + offset) % UNIQUE_CODE_COUNT);
    if (!used.has(candidate)) return candidate;
  }

  throw new Error("Antrean pembayaran sedang penuh. Coba lagi beberapa saat.");
}

export type CreateOrderResult =
  | { ok: true; order: Order; created: boolean }
  | { ok: false; status: number; errors?: OrderErrors; message?: string };

/**
 * Create a new photobooth order in Neon PostgreSQL, or update an existing pending draft
 * in-place if the buyer clicked "Ubah Data" before paying.
 */
export async function createOrUpdateOrder(
  input: OrderInput,
  existingOrderId?: string | null,
): Promise<CreateOrderResult> {
  if (!isPhotoboothOrderOpen(Date.now())) {
    return {
      ok: false,
      status: 403,
      message: `Pemesanan tiket photobooth belum dibuka. Gerbang pemesanan dibuka pada ${photoboothConfig.orderSchedule.opensAtFullLabel}.`,
    };
  }

  const errors = validateOrder(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, status: 400, errors };
  }

  const db = getDb();
  await expireStalePendingOrders();

  const whatsapp = normalizeWhatsapp(input.whatsapp)!;
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PENDING_ORDER_TTL_MS);

  if (isValidUuid(existingOrderId)) {
    const updated = await db
      .update(photoboothOrders)
      .set({
        name,
        whatsapp,
        email,
        groupSize: input.groupSize,
        socialConsent: Boolean(input.socialConsent),
        expiresAt,
        updatedAt: now,
      })
      .where(
        and(
          eq(photoboothOrders.id, existingOrderId.trim()),
          eq(photoboothOrders.status, "pending"),
        ),
      )
      .returning();

    if (updated[0]) {
      return { ok: true, order: serializeOrder(updated[0]), created: false };
    }
  }

  const basePrice = photoboothConfig.package.price;

  for (let attempt = 0; attempt < 5; attempt++) {
    const uniqueCode = await pickAvailableUniqueCode(
      `${whatsapp}:${now.toISOString()}:${attempt}`,
    );
    const total = basePrice + uniqueCode;

    try {
      const inserted = await db
        .insert(photoboothOrders)
        .values({
          name,
          whatsapp,
          email,
          groupSize: input.groupSize,
          socialConsent: Boolean(input.socialConsent),
          packageId: photoboothConfig.package.id,
          basePrice,
          uniqueCode,
          total,
          paymentMethod: photoboothConfig.payment.method,
          status: "pending",
          expiresAt,
        })
        .returning();

      return { ok: true, order: serializeOrder(inserted[0]), created: true };
    } catch (err) {
      if (isPgUniqueViolation(err) && attempt < 4) {
        continue;
      }
      throw err;
    }
  }

  return {
    ok: false,
    status: 503,
    message: "Gagal mengalokasikan kode pembayaran unik. Silakan coba lagi.",
  };
}

/** Fetch an order and its issued ticket (if paid) by order UUID or ticket UUID. */
export async function getOrderWithTicket(
  id: string,
): Promise<{ order: Order; ticket: Ticket | null } | null> {
  if (!isValidUuid(id)) return null;
  const db = getDb();
  const trimmedId = id.trim();

  const rows = await db
    .select({
      order: photoboothOrders,
      ticket: photoboothTickets,
    })
    .from(photoboothOrders)
    .leftJoin(photoboothTickets, eq(photoboothTickets.orderId, photoboothOrders.id))
    .where(or(eq(photoboothOrders.id, trimmedId), eq(photoboothTickets.id, trimmedId)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  let orderRow = row.order;
  if (orderRow.status === "pending" && orderRow.expiresAt.getTime() < Date.now()) {
    const expired = await db
      .update(photoboothOrders)
      .set({ status: "expired", updatedAt: new Date() })
      .where(and(eq(photoboothOrders.id, orderRow.id), eq(photoboothOrders.status, "pending")))
      .returning();
    if (expired[0]) orderRow = expired[0];
  }

  const order = serializeOrder(orderRow);
  const ticket = row.ticket ? serializeTicket(orderRow, row.ticket) : null;
  return { order, ticket };
}

async function ensureTicketForOrder(orderId: string): Promise<PhotoboothTicketRow> {
  const db = getDb();

  const existing = await db
    .select()
    .from(photoboothTickets)
    .where(eq(photoboothTickets.orderId, orderId))
    .limit(1);

  if (existing[0]) return existing[0];

  const seqResult = await db.execute(
    sql`SELECT nextval(pg_get_serial_sequence('photobooth_tickets', 'queue_sequence'))::int AS seq`,
  );
  const seqRow = seqResult.rows[0] as { seq: number } | undefined;
  const seq = Number(seqRow?.seq ?? 1);

  const inserted = await db
    .insert(photoboothTickets)
    .values({
      orderId,
      queueSequence: seq,
      queueNumber: formatQueueNumber(seq),
      ticketCode: formatTicketCode(seq),
    })
    .onConflictDoNothing({ target: photoboothTickets.orderId })
    .returning();

  if (inserted[0]) return inserted[0];

  const fallback = await db
    .select()
    .from(photoboothTickets)
    .where(eq(photoboothTickets.orderId, orderId))
    .limit(1);

  if (!fallback[0]) {
    throw new Error("Gagal menerbitkan tiket photobooth.");
  }
  return fallback[0];
}

/** Idempotently confirm payment for an order ID and issue its sequential queue ticket. */
export async function confirmOrderPayment(
  orderId: string,
  meta?: { provider?: string; externalId?: string; rawPayload?: unknown },
): Promise<{ order: Order; ticket: Ticket } | null> {
  if (!isValidUuid(orderId)) return null;
  const db = getDb();

  const existingRows = await db
    .select()
    .from(photoboothOrders)
    .where(eq(photoboothOrders.id, orderId.trim()))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) return null;

  const now = new Date();
  const paidRows = await db
    .update(photoboothOrders)
    .set({
      status: "paid",
      paidAt: existing.paidAt ?? now,
      paymentRef: meta?.externalId ?? existing.paymentRef,
      updatedAt: now,
    })
    .where(eq(photoboothOrders.id, existing.id))
    .returning();

  const paidOrder = paidRows[0] ?? existing;
  const ticketRow = await ensureTicketForOrder(paidOrder.id);

  if (existing.status !== "paid" || meta?.rawPayload !== undefined) {
    await db.insert(photoboothPaymentEvents).values({
      provider: meta?.provider ?? "manual-confirm",
      externalId: meta?.externalId ?? null,
      amount: paidOrder.total,
      matchedOrderId: paidOrder.id,
      rawPayload: meta?.rawPayload ?? { confirmedOrderId: paidOrder.id },
    });
  }

  return {
    order: serializeOrder(paidOrder),
    ticket: serializeTicket(paidOrder, ticketRow),
  };
}

/**
 * Match an incoming QRIS transfer notification by exact unique nominal (Rp 25.xxx),
 * confirm the pending order, and issue its queue ticket.
 */
export async function confirmPaymentByAmount(
  amount: number,
  meta?: { provider?: string; externalId?: string; rawPayload?: unknown },
): Promise<{ matched: boolean; order: Order | null; ticket: Ticket | null }> {
  const db = getDb();
  await expireStalePendingOrders();

  const candidates = await db
    .select()
    .from(photoboothOrders)
    .where(and(eq(photoboothOrders.status, "pending"), eq(photoboothOrders.total, amount)))
    .orderBy(asc(photoboothOrders.createdAt))
    .limit(1);

  const match = candidates[0];
  if (!match) {
    await db.insert(photoboothPaymentEvents).values({
      provider: meta?.provider ?? "qris-webhook",
      externalId: meta?.externalId ?? null,
      amount,
      matchedOrderId: null,
      rawPayload: meta?.rawPayload ?? { amount, unmatched: true },
    });
    return { matched: false, order: null, ticket: null };
  }

  const confirmed = await confirmOrderPayment(match.id, {
    provider: meta?.provider ?? "qris-webhook",
    externalId: meta?.externalId,
    rawPayload: meta?.rawPayload,
  });

  if (!confirmed) {
    return { matched: false, order: null, ticket: null };
  }

  return { matched: true, order: confirmed.order, ticket: confirmed.ticket };
}
