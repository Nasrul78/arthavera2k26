import { photoboothConfig } from "@/config/photobooth";

export type OrderInput = {
  name: string;
  whatsapp: string;
  email: string;
  groupSize: number;
  socialConsent: boolean;
  agreeTerms: boolean;
};

export type Order = Omit<OrderInput, "agreeTerms"> & {
  packageId: string;
  basePrice: number;
  /** 3-digit unique payment suffix (101-999) so GoPay Merchant can match 25.xxx transfers automatically. */
  uniqueCode: number;
  total: number;
  createdAt: string;
};

export type Ticket = Order & {
  queueNumber: string;
  ticketCode: string;
  paidAt: string;
  paymentMethod: string;
};

export type OrderErrors = Partial<Record<keyof OrderInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Normalise Indonesian WhatsApp numbers to 62xxxxxxxxxx. Returns null if invalid. */
export function normalizeWhatsapp(raw: string): string | null {
  let digits = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  return /^628\d{7,11}$/.test(digits) ? digits : null;
}

export function validateOrder(input: OrderInput): OrderErrors {
  const errors: OrderErrors = {};
  const { min, max } = photoboothConfig.group;
  const name = input.name.trim();

  if (name.length < 3) errors.name = "Nama minimal 3 karakter.";
  else if (name.length > 60) errors.name = "Nama maksimal 60 karakter.";

  if (!input.whatsapp.trim()) errors.whatsapp = "Nomor WhatsApp wajib diisi.";
  else if (!normalizeWhatsapp(input.whatsapp)) errors.whatsapp = "Format nomor tidak valid. Contoh: 0812 3456 7890.";

  if (!input.email.trim()) errors.email = "Email wajib diisi.";
  else if (!EMAIL_RE.test(input.email.trim())) errors.email = "Format email tidak valid.";

  if (!Number.isInteger(input.groupSize) || input.groupSize < min || input.groupSize > max)
    errors.groupSize = `Jumlah orang antara ${min}–${max}.`;

  if (!input.agreeTerms) errors.agreeTerms = "Kamu harus menyetujui ketentuan photobooth.";

  return errors;
}

/** Deterministic 3-digit code (101-999) used as unique Rp 25.xxx suffix. */
export function computeUniqueCode(seedInput: string): number {
  const hash = Math.abs(
    Array.from(seedInput).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 17),
  );
  return 101 + (hash % 899);
}

export function toOrder(input: OrderInput): Order {
  const whatsapp = normalizeWhatsapp(input.whatsapp)!;
  const createdAt = new Date().toISOString();
  const basePrice = photoboothConfig.package.price;
  const uniqueCode = computeUniqueCode(`${whatsapp}:${createdAt}`);
  return {
    name: input.name.trim(),
    whatsapp,
    email: input.email.trim().toLowerCase(),
    groupSize: input.groupSize,
    socialConsent: input.socialConsent,
    packageId: photoboothConfig.package.id,
    basePrice,
    uniqueCode,
    total: basePrice + uniqueCode,
    createdAt,
  };
}

/** Generate a placeholder queue ticket from a confirmed order (no backend yet). */
export function createTicket(order: Order): Ticket {
  const seed = Math.abs(
    Array.from(`${order.whatsapp}:${order.createdAt}`).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
      7,
    ),
  );
  const num = String((seed % 99) + 1).padStart(3, "0");
  return {
    ...order,
    queueNumber: `A-${num}`,
    ticketCode: `AV26-PB-${num}`,
    paidAt: new Date().toISOString(),
    paymentMethod: photoboothConfig.payment.method,
  };
}
