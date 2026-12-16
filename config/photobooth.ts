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
  orderSchedule: {
    /** ISO 8601 timestamp when photobooth ticket ordering opens (19.00 WIB, 16 Dec 2026). */
    opensAt: "2026-12-16T19:00:00+07:00",
    opensAtDateLabel: "16 Desember 2026",
    opensAtTimeLabel: "19.00 WIB",
    opensAtFullLabel: "Rabu, 16 Desember 2026 pukul 19.00 WIB",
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
      "Soft file diberikan setelah sesi foto",
      "Bingkai eksklusif Arthavera",
      "Properti mahkota dan jubah",
    ],
  },
  group: {
    min: 1,
    max: 10,
  },
  quota: {
    /** Maximum number of confirmed (paid / fix) photobooth orders. */
    maxFixOrders: 85,
  },
  payment: {
    method: "QRIS",
    provider: "GoPay Merchant",
    merchantName: "ARTASYA SYAMUL FITRI",
    nmid: "ID1026662218365",
    /** Static EMVCo QRIS payload from GoPay Merchant; Tag 54 (price) & Tag 63 (CRC) are generated dynamically per order. */
    qrisStaticPayload:
      "00020101021126610014COM.GO-JEK.WWW01189360091430554996440210G0554996440303UMI51440014ID.CO.QRIS.WWW0215ID10266622183650303UMI5204792953033605802ID5920ARTASYA SYAMUL FITRI6008SIDOARJO61056125262070703A016304A0B9",
    /** Nomor WhatsApp CP panitia untuk konfirmasi manual pembayaran photobooth. */
    supportWhatsapp: "6285711151209",
    confirmWhatsappUrl:
      "https://wa.me/6285711151209?text=Halo%20Kak%2C%20mau%20mengkonfirmasi%20pembayaran%20photobooth%20Pensi",
    /** Optional static image override (null = render dynamic QRIS from qrisStaticPayload). */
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

export const formatUniqueCode = (code: number) =>
  String(Math.max(0, Math.trunc(code))).padStart(3, "0");
