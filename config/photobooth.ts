/**
 * Photobooth configuration. Edit values here only.
 * One-day event, one location, one package, first-come-first-served queue.
 */
export const photoboothConfig = {
  event: {
    name: "Arthavera Photobooth",
    date: "2026-12-22", // ISO date of the single event day (placeholder)
    dateLabel: "Selasa, 22 Desember 2026",
    hours: "07.30 sampai 15.30 WIB",
    location: "Lapangan Utama SMKN 2 Buduran",
  },
  package: {
    id: "royal-portrait",
    name: "Royal Portrait",
    description: "Sesi foto lima menit lengkap dengan properti mahkota dan jubah kerajaan.",
    price: 25000, // IDR
    sessionMinutes: 5,
    prints: 2,
    includesSoftCopy: true,
    perks: [
      "2 lembar cetak 4R",
      "Soft copy via WhatsApp",
      "Bingkai eksklusif Arthavera",
      "Properti mahkota dan jubah",
    ],
  },
  group: {
    min: 1,
    max: 10,
  },
  payment: {
    method: "QRIS",
    provider: "GoPay Merchant",
    merchantName: "ARTHAVERA 2K26 PHOTOBOOTH",
    nmid: "ID000000000000000",
    /** Nomor WhatsApp CP panitia untuk konfirmasi manual pembayaran photobooth. */
    supportWhatsapp: "6285711151209",
    confirmWhatsappUrl:
      "https://wa.me/6285711151209?text=Halo%20Kak%2C%20mau%20mengkonfirmasi%20pembayaran%20photobooth%20Pensi",
    /** Path/URL gambar QRIS (null = tampilkan placeholder). */
    qrImage: null as string | null,
  },
  steps: ["Isi data diri", "Bayar via QRIS", "Ambil antrean"],
  /** Session-storage key used to hand the order to /photobooth/payment. */
  storageKey: "arthavera:photobooth-order",
  /** Session-storage key used to persist the confirmed ticket for /photobooth/ticket. */
  ticketStorageKey: "arthavera:photobooth-ticket",
  /** Storage key used when admin/dev opens payment or ticket pages directly via ?admin=1 or ?dev=1. */
  adminBypassStorageKey: "arthavera:photobooth-admin",
} as const;

export const formatIDR = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
