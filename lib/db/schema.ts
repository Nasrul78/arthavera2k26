import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  serial,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const photoboothOrderStatusEnum = pgEnum("photobooth_order_status", [
  "pending",
  "paid",
  "cancelled",
  "expired",
]);

export const photoboothQueueStatusEnum = pgEnum("photobooth_queue_status", [
  "waiting",
  "called",
  "completed",
  "no_show",
]);

/** Sequential 001..999 identification code sequence for 25.xxx unique payment totals. */
export const photoboothOrderCodeSeq = pgSequence("photobooth_order_code_seq", {
  startWith: 1,
  increment: 1,
  minValue: 1,
  maxValue: 999,
  cycle: true,
});

export const photoboothOrders = pgTable(
  "photobooth_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 60 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 20 }).notNull(),
    groupSize: integer("group_size").notNull(),
    socialConsent: boolean("social_consent").notNull().default(false),
    packageId: varchar("package_id", { length: 64 }).notNull(),
    basePrice: integer("base_price").notNull(),
    uniqueCode: integer("unique_code").notNull(),
    total: integer("total").notNull(),
    paymentMethod: varchar("payment_method", { length: 32 }).notNull().default("QRIS"),
    status: photoboothOrderStatusEnum("status").notNull().default("pending"),
    paymentRef: varchar("payment_ref", { length: 128 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("photobooth_orders_pending_total_uidx")
      .on(table.total)
      .where(sql`${table.status} = 'pending'`),
    index("photobooth_orders_status_total_idx").on(table.status, table.total),
    index("photobooth_orders_whatsapp_idx").on(table.whatsapp),
  ],
);

export const photoboothTickets = pgTable("photobooth_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => photoboothOrders.id, { onDelete: "cascade" })
    .unique(),
  queueSequence: serial("queue_sequence").notNull().unique(),
  queueNumber: varchar("queue_number", { length: 16 }).notNull().unique(),
  ticketCode: varchar("ticket_code", { length: 32 }).notNull().unique(),
  queueStatus: photoboothQueueStatusEnum("queue_status").notNull().default("waiting"),
  checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const photoboothPaymentEvents = pgTable(
  "photobooth_payment_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: varchar("provider", { length: 64 }).notNull().default("qris"),
    externalId: varchar("external_id", { length: 128 }),
    amount: integer("amount").notNull(),
    matchedOrderId: uuid("matched_order_id").references(() => photoboothOrders.id, {
      onDelete: "set null",
    }),
    rawPayload: jsonb("raw_payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("photobooth_payment_events_amount_idx").on(table.amount)],
);

export const photoboothOrdersRelations = relations(photoboothOrders, ({ one, many }) => ({
  ticket: one(photoboothTickets, {
    fields: [photoboothOrders.id],
    references: [photoboothTickets.orderId],
  }),
  paymentEvents: many(photoboothPaymentEvents),
}));

export const photoboothTicketsRelations = relations(photoboothTickets, ({ one }) => ({
  order: one(photoboothOrders, {
    fields: [photoboothTickets.orderId],
    references: [photoboothOrders.id],
  }),
}));

export const photoboothPaymentEventsRelations = relations(photoboothPaymentEvents, ({ one }) => ({
  matchedOrder: one(photoboothOrders, {
    fields: [photoboothPaymentEvents.matchedOrderId],
    references: [photoboothOrders.id],
  }),
}));

export type PhotoboothOrderRow = typeof photoboothOrders.$inferSelect;
export type NewPhotoboothOrderRow = typeof photoboothOrders.$inferInsert;
export type PhotoboothTicketRow = typeof photoboothTickets.$inferSelect;
export type PhotoboothPaymentEventRow = typeof photoboothPaymentEvents.$inferSelect;
