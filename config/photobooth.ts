/**
 * Photobooth configuration — edit values here only.
 * One-day event, one location, one package, first-come-first-served queue.
 */
export const photoboothConfig = {
  event: {
    name: "Arthavera Photobooth",
    date: "2026-12-22", // ISO date of the single event day (placeholder)
    dateLabel: "Selasa, 22 Desember 2026",
    hours: "09.00 – 15.00 WIB",
    location: "Lapangan Utama SMKN 2 Buduran",
  },
  package: {
    id: "royal-portrait",
    name: "Royal Portrait",
    description: "Sesi foto bertema kerajaan dengan properti mahkota & jubah.",
    price: 25000, // IDR
    sessionMinutes: 5,
    prints: 2,
    includesSoftCopy: true,
    perks: ["2 lembar cetak 4R", "Soft copy via WhatsApp", "Bingkai Arthavera eksklusif", "Properti kerajaan"],
  },
  group: {
    min: 1,
    max: 6,
  },
  payment: {
    method: "QRIS",
    provider: "GoPay Merchant",
    merchantName: "ARTHAVERA 2K26 PHOTOBOOTH",
    nmid: "ID000000000000000",
    /** Nomor WhatsApp panitia untuk verifikasi manual jika pembayaran belum masuk otomatis (placeholder). */
    supportWhatsapp: "6281234567890",
    /** Path/URL gambar QRIS GoPay Merchant (null = tampilkan placeholder). */
    qrImage: null as string | null,
  },
  steps: ["Isi data diri", "Bayar via QRIS", "Ambil antrean"],
  /** Session-storage key used to hand the order to /photobooth/payment. */
  storageKey: "arthavera:photobooth-order",
  /** Session-storage key used to persist the confirmed ticket for /photobooth/ticket. */
  ticketStorageKey: "arthavera:photobooth-ticket",
} as const;

export const formatIDR = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
