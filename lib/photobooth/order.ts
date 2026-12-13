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
  total: number;
  createdAt: string;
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

export function toOrder(input: OrderInput): Order {
  return {
    name: input.name.trim(),
    whatsapp: normalizeWhatsapp(input.whatsapp)!,
    email: input.email.trim().toLowerCase(),
    groupSize: input.groupSize,
    socialConsent: input.socialConsent,
    packageId: photoboothConfig.package.id,
    total: photoboothConfig.package.price,
    createdAt: new Date().toISOString(),
  };
}
