"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { art, site } from "@/config/site";
import { createTicket, type Order, type Ticket } from "@/lib/photobooth/order";
import { Button, Icon } from "@/components/ui";
import { PhotoboothSteps } from "../../_components/photobooth-steps";

const subscribeStorage = () => () => {};
const getServerSnapshot = () => null;

function readStoragePair(): string | null {
  try {
    const ticket = sessionStorage.getItem(photoboothConfig.ticketStorageKey);
    const order = sessionStorage.getItem(photoboothConfig.storageKey);
    return JSON.stringify({ ticket, order });
  } catch {
    return null;
  }
}

const DEMO_BASE = photoboothConfig.package.price;
const DEMO_UNIQUE_CODE = 107;

const DEMO_ORDER: Order = {
  name: "Lucy Pevensie",
  whatsapp: "6281234567890",
  email: "lucy@narnia.id",
  groupSize: 2,
  socialConsent: true,
  packageId: photoboothConfig.package.id,
  basePrice: DEMO_BASE,
  uniqueCode: DEMO_UNIQUE_CODE,
  total: DEMO_BASE + DEMO_UNIQUE_CODE,
  createdAt: "2026-12-22T02:00:00.000Z",
};

const DEMO_TICKET: Ticket = {
  ...DEMO_ORDER,
  queueNumber: "A-007",
  ticketCode: "AV26-PB-007",
  paidAt: "2026-12-22T02:05:00.000Z",
  paymentMethod: photoboothConfig.payment.method,
};

function formatPaidAt(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

const CELEBRATION_MS = 1900;

export function TicketView() {
  const rawPair = useSyncExternalStore(subscribeStorage, readStoragePair, getServerSnapshot);

  const { ticket, isDemo } = useMemo<{ ticket: Ticket; isDemo: boolean }>(() => {
    if (!rawPair) return { ticket: DEMO_TICKET, isDemo: true };
    try {
      const parsed = JSON.parse(rawPair) as { ticket: string | null; order: string | null };
      if (parsed.ticket) {
        return { ticket: JSON.parse(parsed.ticket) as Ticket, isDemo: false };
      }
      if (parsed.order) {
        return { ticket: createTicket(JSON.parse(parsed.order) as Order), isDemo: false };
      }
    } catch {
      // fall back to demo ticket when storage is corrupted
    }
    return { ticket: DEMO_TICKET, isDemo: true };
  }, [rawPair]);

  const [showTicket, setShowTicket] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShowTicket(true), reduced ? 450 : CELEBRATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const { event, package: pkg } = photoboothConfig;

  if (!showTicket) {
    return (
      <section
        aria-live="polite"
        aria-label="Pembayaran terkonfirmasi"
        className="mx-auto flex min-h-[28rem] w-full max-w-md flex-col items-center justify-center gap-6 py-12 text-center"
      >
        <div className="motion-safe:animate-[float_1.8s_ease-in-out_infinite]">
          <div className="relative grid size-32 place-items-center">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full border-2 border-dashed border-gold-300/80 motion-safe:animate-[spin_3s_linear_infinite]"
            />
            <span
              aria-hidden
              className="absolute inset-2.5 rounded-full border border-gold-400/50 shadow-glow-gold"
            />
            <div className="grid size-22 place-items-center rounded-full border-2 border-gold-200 bg-forest-500 text-parchment-50 shadow-emboss motion-safe:animate-[check-spin_0.95s_var(--ease-royal)_both]">
              <Icon name="check" size={44} />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl text-parchment-50 sm:text-3xl">Pembayaran Terkonfirmasi!</h1>
          <p className="font-label text-base text-gold-300">Menyiapkan tiket &amp; nomor antrean...</p>
        </div>

        <button
          type="button"
          onClick={() => setShowTicket(true)}
          className="text-sm text-parchment-400 underline underline-offset-4 hover:text-parchment-100 transition-colors"
        >
          Lewati animasi
        </button>
      </section>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 motion-safe:animate-unfurl">
      <PhotoboothSteps activeStep={2} className="w-full print:hidden" />

      {rawPair !== null && isDemo && (
        <div className="flex w-full max-w-lg items-center justify-between gap-3 rounded-sm border border-gold-600/60 bg-crimson-900/70 px-4 py-3 text-sm text-parchment-200 print:hidden">
          <span>Menampilkan contoh tiket — belum ada pesanan aktif.</span>
          <Link href="/photobooth/order" className="shrink-0 font-label font-bold text-gold-300 underline underline-offset-4">
            Pesan Sekarang
          </Link>
        </div>
      )}

      <article className="w-full max-w-lg overflow-hidden rounded-md bg-parchment text-parchment-950 shadow-parchment">
        {/* Royal crimson pass header */}
        <header className="flex items-center justify-between gap-3 border-b-2 border-gold-500 bg-banner px-6 py-4 text-parchment-50">
          <div className="flex items-center gap-3">
            <Image src={art.logo.src} width={art.logo.w} height={art.logo.h} alt="" className="h-10 w-auto" />
            <div className="leading-tight">
              <p className="font-label text-xs tracking-wider text-gold-200">
                {site.name} {site.edition}
              </p>
              <h1 className="font-heading text-lg text-parchment-50">Tiket Photobooth</h1>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border border-gold-300/70 bg-forest-500 px-2.5 py-1 font-label text-xs font-bold tracking-wider text-parchment-50">
            <Icon name="check" size={14} /> Lunas · {ticket.paymentMethod}
          </span>
        </header>

        {/* Queue number spotlight */}
        <div className="flex items-center justify-between gap-4 px-6 py-6">
          <div>
            <p className="font-label text-xs font-bold tracking-widest text-parchment-700">Nomor Antrean</p>
            <p className="mt-1 font-label text-5xl font-bold leading-none tracking-wider text-crimson-700 sm:text-6xl">
              {ticket.queueNumber}
            </p>
            <p className="mt-2 font-mono text-xs text-parchment-700">Kode: {ticket.ticketCode}</p>
          </div>
          <Image src={art.crown.src} width={art.crown.w} height={art.crown.h} alt="" className="w-20 shrink-0 sm:w-24" />
        </div>

        {/* Perforated ticket divider */}
        <div className="relative flex items-center">
          <span aria-hidden className="absolute -left-3 size-6 rounded-full bg-crimson-950 print:bg-white" />
          <hr className="w-full border-t-2 border-dashed border-parchment-500" />
          <span aria-hidden className="absolute -right-3 size-6 rounded-full bg-crimson-950 print:bg-white" />
        </div>

        {/* Customer & identification details */}
        <dl className="grid gap-x-6 gap-y-4 px-6 py-6 sm:grid-cols-2">
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Nama Pemesan</dt>
            <dd className="break-words text-lg font-bold text-parchment-950">{ticket.name}</dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">WhatsApp</dt>
            <dd className="text-lg font-medium text-parchment-950">+{ticket.whatsapp}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Email</dt>
            <dd className="break-all text-base text-parchment-900">{ticket.email}</dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Paket &amp; Nominal Dibayar</dt>
            <dd className="font-medium text-parchment-950">
              {pkg.name} · <span className="font-bold text-crimson-700">{formatIDR(ticket.total)}</span>
              {ticket.uniqueCode ? (
                <span className="block text-xs text-parchment-700">
                  ({formatIDR(ticket.basePrice ?? pkg.price)} + kode unik {ticket.uniqueCode})
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Jumlah Orang</dt>
            <dd className="font-medium text-parchment-950">{ticket.groupSize} orang</dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Jadwal</dt>
            <dd className="text-sm text-parchment-900">
              {event.dateLabel} · {event.hours}
            </dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Lokasi Booth</dt>
            <dd className="text-sm text-parchment-900">{event.location}</dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Izin Sosmed</dt>
            <dd className="text-sm text-parchment-900">{ticket.socialConsent ? "Bersedia" : "Tidak"}</dd>
          </div>
          <div>
            <dt className="font-label text-xs font-bold tracking-wider text-parchment-700">Terkonfirmasi</dt>
            <dd className="text-sm text-parchment-900" suppressHydrationWarning>
              {formatPaidAt(ticket.paidAt)}
            </dd>
          </div>
        </dl>

        {/* Ticket stub footer */}
        <div className="border-t-2 border-dashed border-parchment-500 bg-parchment-100/90 px-6 py-4">
          <p className="flex items-start gap-2 text-sm text-parchment-800">
            <Icon name="info" size={16} className="mt-0.5 shrink-0 text-crimson-700" />
            Simpan atau screenshot tiket ini dan tunjukkan kepada panitia di booth sesuai urutan antrean.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row print:hidden">
            <Button type="button" variant="royal" fullWidth onClick={() => window.print()}>
              <Icon name="download" size={18} /> Cetak Tiket
            </Button>
            <Link href="/photobooth/order" className="btn-gold w-full">
              Pesan Lagi
            </Link>
          </div>
        </div>
      </article>

      <div className="flex w-full max-w-lg items-center justify-between px-1 text-sm text-parchment-300 print:hidden">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-gold-300 transition-colors">
          <Icon name="chevronLeft" size={16} /> Kembali ke Beranda
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs text-parchment-400">Partner</span>
          <Image src={art.pixl.src} width={art.pixl.w} height={art.pixl.h} alt={site.sponsor.name} className="h-5 w-auto opacity-90" />
        </div>
      </div>
    </div>
  );
}
