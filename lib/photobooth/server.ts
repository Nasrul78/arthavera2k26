import "server-only";

import { timingSafeEqual } from "node:crypto";
import { and, asc, eq, lt, or, sql } from "drizzle-orm";
import { photoboothConfig } from "@/config/photobooth";
import {
  getDb,
  photoboothOrders,
  photoboothPaymentEvents,
  photoboothTickets,
  withDbTransaction,
  type DbTransaction,
  type PhotoboothOrderRow,
  type PhotoboothTicketRow,
} from "@/lib/db";
import {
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
const UNIQUE_CODE_POOL_SIZE = 999; // 001..999
const CONFIRM_ADVISORY_LOCK_KEY = 20261222;

export type QuotaStatus = {
  paidCount: number;
  maxFixOrders: number;
  remaining: number;
  isFull: boolean;
};

export function serializeOrder(row: PhotoboothOrderRow): Order {
  return {
    id: row.id,
    name: row.name,
    whatsapp: row.whatsapp,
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

/** Return current paid ("fix order") count against photoboothConfig.quota.maxFixOrders (85). */
export async function getPhotoboothQuotaStatus(): Promise<QuotaStatus> {
  const db = getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(photoboothOrders)
    .where(eq(photoboothOrders.status, "paid"));

  const paidCount = Number(row?.count ?? 0);
  const maxFixOrders = photoboothConfig.quota.maxFixOrders;
  const remaining = Math.max(0, maxFixOrders - paidCount);

  return {
    paidCount,
    maxFixOrders,
    remaining,
    isFull: paidCount >= maxFixOrders,
  };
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

/**
 * Allocate the next sequential 3-digit identification code (001, 002, 003, ...)
 * from PostgreSQL sequence `photobooth_order_code_seq`, skipping any currently active pending code.
 */
async function pickNextSequentialUniqueCode(): Promise<number> {
  const db = getDb();
  const activeRows = await db
    .select({ uniqueCode: photoboothOrders.uniqueCode })
    .from(photoboothOrders)
    .where(eq(photoboothOrders.status, "pending"));

  const used = new Set(activeRows.map((r) => r.uniqueCode));

  for (let step = 0; step < UNIQUE_CODE_POOL_SIZE; step++) {
    const seqResult = await db.execute(
      sql`SELECT nextval('photobooth_order_code_seq')::int AS code`,
    );
    const seqRow = seqResult.rows[0] as { code: number } | undefined;
    const candidate = Number(seqRow?.code ?? 1);
    if (!used.has(candidate)) {
      return candidate;
    }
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
  options?: { bypassSchedule?: boolean },
): Promise<CreateOrderResult> {
  if (!options?.bypassSchedule && !isPhotoboothOrderOpen(Date.now())) {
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

  const [quota] = await Promise.all([
    getPhotoboothQuotaStatus(),
    expireStalePendingOrders(),
  ]);

  if (quota.isFull) {
    return {
      ok: false,
      status: 409,
      message: `Mohon maaf, kuota ${quota.maxFixOrders} tiket photobooth telah penuh.`,
    };
  }

  const db = getDb();
  const whatsapp = normalizeWhatsapp(input.whatsapp)!;
  const name = input.name.trim();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PENDING_ORDER_TTL_MS);
  const basePrice = photoboothConfig.package.price;

  if (isValidUuid(existingOrderId)) {
    const updated = await db
      .update(photoboothOrders)
      .set({
        name,
        whatsapp,
        groupSize: input.groupSize,
        socialConsent: Boolean(input.socialConsent),
        basePrice,
        total: sql`${basePrice} + ${photoboothOrders.uniqueCode}`,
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

  for (let attempt = 0; attempt < 5; attempt++) {
    const uniqueCode = await pickNextSequentialUniqueCode();
    const total = basePrice + uniqueCode;

    try {
      const inserted = await db
        .insert(photoboothOrders)
        .values({
          name,
          whatsapp,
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

/** Fetch an order, its issued ticket (if paid), and current fix-order quota by order/ticket UUID. */
export async function getOrderWithTicket(
  id: string,
): Promise<{ order: Order; ticket: Ticket | null; quota: QuotaStatus } | null> {
  if (!isValidUuid(id)) return null;
  const db = getDb();
  const trimmedId = id.trim();

  const [rows, quota] = await Promise.all([
    db
      .select({
        order: photoboothOrders,
        ticket: photoboothTickets,
      })
      .from(photoboothOrders)
      .leftJoin(photoboothTickets, eq(photoboothTickets.orderId, photoboothOrders.id))
      .where(or(eq(photoboothOrders.id, trimmedId), eq(photoboothTickets.id, trimmedId)))
      .limit(1),
    getPhotoboothQuotaStatus(),
  ]);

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
  return { order, ticket, quota };
}

async function ensureTicketForOrderTx(
  tx: DbTransaction,
  orderId: string,
): Promise<PhotoboothTicketRow> {
  const existing = await tx
    .select()
    .from(photoboothTickets)
    .where(eq(photoboothTickets.orderId, orderId))
    .limit(1);

  if (existing[0]) return existing[0];

  const seqResult = await tx.execute(
    sql`SELECT nextval(pg_get_serial_sequence('photobooth_tickets', 'queue_sequence'))::int AS seq`,
  );
  const seqRow = seqResult.rows[0] as { seq: number } | undefined;
  const seq = Number(seqRow?.seq ?? 1);

  const inserted = await tx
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

  const fallback = await tx
    .select()
    .from(photoboothTickets)
    .where(eq(photoboothTickets.orderId, orderId))
    .limit(1);

  if (!fallback[0]) {
    throw new Error("Gagal menerbitkan tiket photobooth.");
  }
  return fallback[0];
}

export type ConfirmOrderPaymentResult =
  | { status: "ok"; order: Order; ticket: Ticket }
  | { status: "not_found" }
  | { status: "quota_full"; maxFixOrders: number };

/**
 * Idempotently confirm payment for an order ID and issue its sequential queue ticket,
 * strictly enforcing photoboothConfig.quota.maxFixOrders (85) under an ACID transaction lock.
 */
export async function confirmOrderPayment(
  orderId: string,
  meta?: { provider?: string; externalId?: string; rawPayload?: unknown },
): Promise<ConfirmOrderPaymentResult> {
  if (!isValidUuid(orderId)) return { status: "not_found" };
  const trimmedId = orderId.trim();
  const maxFixOrders = photoboothConfig.quota.maxFixOrders;

  return withDbTransaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${CONFIRM_ADVISORY_LOCK_KEY})`);

    const existingRows = await tx
      .select()
      .from(photoboothOrders)
      .where(eq(photoboothOrders.id, trimmedId))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) return { status: "not_found" };

    if (existing.status !== "paid") {
      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(photoboothOrders)
        .where(eq(photoboothOrders.status, "paid"));

      const paidCount = Number(countRow?.count ?? 0);
      if (paidCount >= maxFixOrders) {
        await tx.insert(photoboothPaymentEvents).values({
          provider: meta?.provider ?? "quota-overflow",
          externalId: meta?.externalId ?? null,
          amount: existing.total,
          matchedOrderId: existing.id,
          rawPayload: {
            quotaFull: true,
            maxFixOrders,
            attemptedOrderId: existing.id,
            payload: meta?.rawPayload ?? null,
          },
        });
        return { status: "quota_full", maxFixOrders };
      }
    }

    const now = new Date();
    const paidRows = await tx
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
    const ticketRow = await ensureTicketForOrderTx(tx, paidOrder.id);

    if (existing.status !== "paid" || meta?.rawPayload !== undefined) {
      await tx.insert(photoboothPaymentEvents).values({
        provider: meta?.provider ?? "manual-confirm",
        externalId: meta?.externalId ?? null,
        amount: paidOrder.total,
        matchedOrderId: paidOrder.id,
        rawPayload: meta?.rawPayload ?? { confirmedOrderId: paidOrder.id },
      });
    }

    return {
      status: "ok",
      order: serializeOrder(paidOrder),
      ticket: serializeTicket(paidOrder, ticketRow),
    };
  });
}

/**
 * Match an incoming QRIS transfer notification by exact unique nominal (Rp 25.xxx),
 * confirm the pending order, and issue its queue ticket (up to maxFixOrders = 85).
 */
export async function confirmPaymentByAmount(
  amount: number,
  meta?: { provider?: string; externalId?: string; rawPayload?: unknown },
): Promise<{
  matched: boolean;
  quotaFull?: boolean;
  order: Order | null;
  ticket: Ticket | null;
}> {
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

  if (confirmed.status === "quota_full") {
    return { matched: false, quotaFull: true, order: null, ticket: null };
  }

  if (confirmed.status !== "ok") {
    return { matched: false, order: null, ticket: null };
  }

  return { matched: true, order: confirmed.order, ticket: confirmed.ticket };
}
