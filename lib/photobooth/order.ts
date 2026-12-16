import { photoboothConfig } from "@/config/photobooth";

export type OrderStatus = "pending" | "paid" | "cancelled" | "expired";

export type OrderInput = {
  name: string;
  whatsapp: string;
  email: string;
  groupSize: number;
  socialConsent: boolean;
  agreeTerms: boolean;
};

export type Order = Omit<OrderInput, "agreeTerms"> & {
  id?: string;
  packageId: string;
  basePrice: number;
  /** 3-digit unique payment suffix (101-999) so QRIS transfers match 25.xxx automatically. */
  uniqueCode: number;
  total: number;
  status?: OrderStatus;
  expiresAt?: string;
  createdAt: string;
};

export type Ticket = Order & {
  ticketId?: string;
  queueNumber: string;
  ticketCode: string;
  paidAt: string;
  paymentMethod: string;
};

export type OrderErrors = Partial<Record<keyof OrderInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PHOTOBOOTH_STORAGE_EVENT = "arthavera:photobooth-storage";

export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

/** Notify same-tab `useSyncExternalStore` subscribers after mutating sessionStorage or reactivating `<Activity>`. */
export function notifyPhotoboothStorage(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PHOTOBOOTH_STORAGE_EVENT));
}

/** Subscribe to both same-tab and cross-tab photobooth storage updates. */
export function subscribePhotoboothStorage(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PHOTOBOOTH_STORAGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("focus", onStoreChange);
  return () => {
    window.removeEventListener(PHOTOBOOTH_STORAGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("focus", onStoreChange);
  };
}

export function writeStoredOrder(order: Order): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(photoboothConfig.storageKey, JSON.stringify(order));
  } catch {
    // Ignore storage quota / privacy errors
  }
  notifyPhotoboothStorage();
}

export function clearStoredOrder(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(photoboothConfig.storageKey);
  } catch {
    // Ignore storage errors
  }
  notifyPhotoboothStorage();
}

export function writeStoredTicket(ticket: Ticket): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(photoboothConfig.ticketStorageKey, JSON.stringify(ticket));
  } catch {
    // Ignore storage errors
  }
  notifyPhotoboothStorage();
}

export function clearStoredTicket(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(photoboothConfig.ticketStorageKey);
  } catch {
    // Ignore storage errors
  }
  notifyPhotoboothStorage();
}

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

  if (!input.whatsapp.trim()) errors.whatsapp = "Masukkan nomor WhatsApp aktif.";
  else if (!normalizeWhatsapp(input.whatsapp))
    errors.whatsapp = "Format nomor tidak valid. Contoh: 0812 3456 7890.";

  if (!input.email.trim()) errors.email = "Masukkan alamat email.";
  else if (!EMAIL_RE.test(input.email.trim()))
    errors.email = "Format email tidak valid.";

  if (
    !Number.isInteger(input.groupSize) ||
    input.groupSize < min ||
    input.groupSize > max
  )
    errors.groupSize = `Jumlah peserta harus ${min} sampai ${max} orang.`;

  if (!input.agreeTerms)
    errors.agreeTerms = "Centang persetujuan ketentuan photobooth terlebih dahulu.";

  return errors;
}

/** Deterministic 3-digit code (101-999) used as unique Rp 25.xxx suffix. */
export function computeUniqueCode(seedInput: string): number {
  const hash = Math.abs(
    Array.from(seedInput).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
      17,
    ),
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

/** Validate and parse a stored Order JSON string for route guards. Returns null if missing or invalid. */
export function parseStoredOrder(raw: string | null): Order | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<Order>;
    if (
      typeof obj.name !== "string" ||
      typeof obj.whatsapp !== "string" ||
      typeof obj.email !== "string" ||
      typeof obj.groupSize !== "number"
    ) {
      return null;
    }
    const checkErrors = validateOrder({
      name: obj.name,
      whatsapp: obj.whatsapp,
      email: obj.email,
      groupSize: obj.groupSize,
      socialConsent: Boolean(obj.socialConsent),
      agreeTerms: true,
    });
    if (Object.keys(checkErrors).length > 0) return null;

    const normalizedWa = normalizeWhatsapp(obj.whatsapp)!;
    const createdAt =
      typeof obj.createdAt === "string" && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString();
    const basePrice =
      typeof obj.basePrice === "number"
        ? obj.basePrice
        : photoboothConfig.package.price;
    const uniqueCode =
      typeof obj.uniqueCode === "number"
        ? obj.uniqueCode
        : computeUniqueCode(`${normalizedWa}:${createdAt}`);

    const validStatuses: OrderStatus[] = ["pending", "paid", "cancelled", "expired"];
    const status =
      typeof obj.status === "string" && validStatuses.includes(obj.status as OrderStatus)
        ? (obj.status as OrderStatus)
        : undefined;

    return {
      id: isValidUuid(obj.id) ? obj.id.trim() : undefined,
      name: obj.name.trim(),
      whatsapp: normalizedWa,
      email: obj.email.trim().toLowerCase(),
      groupSize: obj.groupSize,
      socialConsent: Boolean(obj.socialConsent),
      packageId:
        typeof obj.packageId === "string"
          ? obj.packageId
          : photoboothConfig.package.id,
      basePrice,
      uniqueCode,
      total: basePrice + uniqueCode,
      status,
      expiresAt: typeof obj.expiresAt === "string" ? obj.expiresAt : undefined,
      createdAt,
    };
  } catch {
    return null;
  }
}

/** Validate and parse a confirmed Ticket JSON string for /photobooth/ticket guard. Returns null if unpaid/invalid. */
export function parseStoredTicket(raw: string | null): Ticket | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<Ticket>;
    const baseOrder = parseStoredOrder(raw);
    if (
      !baseOrder ||
      typeof obj.queueNumber !== "string" ||
      !obj.queueNumber.trim() ||
      typeof obj.ticketCode !== "string" ||
      !obj.ticketCode.trim() ||
      typeof obj.paidAt !== "string" ||
      !obj.paidAt
    ) {
      return null;
    }
    return {
      ...baseOrder,
      ticketId: isValidUuid(obj.ticketId) ? obj.ticketId.trim() : undefined,
      queueNumber: obj.queueNumber.trim(),
      ticketCode: obj.ticketCode.trim(),
      paidAt: obj.paidAt,
      paymentMethod:
        typeof obj.paymentMethod === "string"
          ? obj.paymentMethod
          : photoboothConfig.payment.method,
    };
  } catch {
    return null;
  }
}

const PREVIEW_CREATED_AT = "2026-12-22T08:00:00.000Z";

/** Fallback order used when admin/dev opens /photobooth/payment or /photobooth/ticket directly. */
export function createPreviewOrder(): Order {
  const basePrice = photoboothConfig.package.price;
  const uniqueCode = 126;
  return {
    name: "Admin Preview",
    whatsapp: photoboothConfig.payment.supportWhatsapp,
    email: "admin@arthavera.id",
    groupSize: 2,
    socialConsent: false,
    packageId: photoboothConfig.package.id,
    basePrice,
    uniqueCode,
    total: basePrice + uniqueCode,
    createdAt: PREVIEW_CREATED_AT,
  };
}

/** Fallback ticket used when admin/dev opens /photobooth/ticket directly without a confirmed ticket. */
export function createPreviewTicket(order?: Order | null): Ticket {
  const baseOrder = order ?? createPreviewOrder();
  return {
    ...baseOrder,
    queueNumber: "A-001",
    ticketCode: "AV26-PB-001",
    paidAt: PREVIEW_CREATED_AT,
    paymentMethod: photoboothConfig.payment.method,
  };
}

/**
 * Pure read check for whether admin/dev bypass is active so /photobooth/payment and /photobooth/ticket
 * can be opened without filling in the identification form.
 *
 * Active automatically in `next dev` (`NODE_ENV === "development"`), or in any environment
 * via `?admin=1` / `?dev=1` / `?preview=1` (persisted in sessionStorage via `syncAdminDevBypassStorage`;
 * pass `=0` to exit, or `?guard=1` in development to test the redirect guard).
 */
export function readAdminDevBypass(
  searchParams?: Pick<URLSearchParams, "get" | "has"> | null,
): boolean {
  if (typeof window === "undefined") return false;
  const key = photoboothConfig.adminBypassStorageKey;

  try {
    const params = searchParams ?? new URLSearchParams(window.location.search);
    if (params.get("guard") === "1") return false;

    const explicitValues = [
      params.get("admin"),
      params.get("dev"),
      params.get("preview"),
    ].filter((v): v is string => v !== null);

    if (explicitValues.some((v) => v === "0" || v === "false")) {
      return false;
    }

    if (params.has("admin") || params.has("dev") || params.has("preview")) {
      return true;
    }

    if (
      sessionStorage.getItem(key) === "1" ||
      localStorage.getItem(key) === "1"
    ) {
      return true;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }

  return process.env.NODE_ENV === "development";
}

/** Sync `?admin` / `?dev` / `?preview` query flags to sessionStorage inside an effect. */
export function syncAdminDevBypassStorage(
  searchParams?: Pick<URLSearchParams, "get" | "has"> | null,
): void {
  if (typeof window === "undefined") return;
  const key = photoboothConfig.adminBypassStorageKey;

  try {
    const params = searchParams ?? new URLSearchParams(window.location.search);
    const explicitValues = [
      params.get("admin"),
      params.get("dev"),
      params.get("preview"),
    ].filter((v): v is string => v !== null);

    if (explicitValues.some((v) => v === "0" || v === "false")) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
      notifyPhotoboothStorage();
    } else if (
      params.has("admin") ||
      params.has("dev") ||
      params.has("preview")
    ) {
      sessionStorage.setItem(key, "1");
      notifyPhotoboothStorage();
    }
  } catch {
    // Ignore storage access errors
  }
}
