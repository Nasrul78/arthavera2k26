"use client";

import Image from "next/image";
import Link from "next/link";
import { photoboothConfig } from "@/config/photobooth";
import { art } from "@/config/site";
import { Icon } from "@/components/ui/icon";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";
import { OrderCountdownTiles } from "./order-countdown";

export function HomePhotoboothCountdownBanner() {
  const { hydrated, isOpen, countdown } = usePhotoboothOrderSchedule();
  const { orderSchedule } = photoboothConfig;

  if (hydrated && isOpen) {
    return (
      <section
        aria-labelledby="photobooth-countdown-heading"
        className="relative overflow-hidden border-b-2 border-gold-500/70 bg-castle-night"
      >
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-7 text-center sm:px-6 sm:py-8">
          <span className="badge-seal gap-1.5">
            <Icon name="crown" size={14} className="icon-gilded" />
            Gerbang Telah Dibuka
          </span>
          <h2
            id="photobooth-countdown-heading"
            className="text-2xl text-parchment-50 sm:text-3xl md:text-4xl"
          >
            Pemesanan Tiket Photobooth Telah Dibuka
          </h2>
          <p className="max-w-xl text-parchment-200">
            Amankan tiket sesi Royal Portrait beserta nomor antreanmu sekarang
            sebelum kuota antrean penuh.
          </p>
          <Link href="/photobooth/order" className="btn-gold mt-1">
            Pesan Tiket Sekarang <Icon name="arrowRight" size={18} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="photobooth-countdown-heading"
      className="relative overflow-hidden border-b-2 border-gold-500/70 bg-castle-night"
    >
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="relative flex flex-col items-center gap-5 rounded-md border border-gold-500/60 bg-crimson-900/55 px-4 py-7 text-center shadow-parchment sm:px-8 sm:py-9">
          <Image
            src={art.watch.src}
            width={art.watch.w}
            height={art.watch.h}
            alt=""
            className="pointer-events-none w-14 drop-shadow-lg sm:w-16 md:absolute md:top-6 md:right-7 md:w-20"
          />

          <span className="badge-seal gap-1.5">
            <Icon name="hourglass" size={14} className="icon-gilded" />
            Pengumuman Kerajaan
          </span>

          <div className="max-w-2xl space-y-2">
            <h2
              id="photobooth-countdown-heading"
              className="text-2xl text-parchment-50 sm:text-3xl md:text-4xl"
            >
              Pemesanan Tiket Photobooth Dibuka Dalam:
            </h2>
            <p className="text-parchment-200">
              Siapkan dirimu dan teman-temanmu untuk mengamankan nomor antrean
              Official Photobooth Arthavera 2K26.
            </p>
          </div>

          <OrderCountdownTiles
            countdown={countdown}
            hydrated={hydrated}
            size="lg"
          />

          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-sm border border-gold-600/60 bg-crimson-950/80 px-4 py-2 text-parchment-100">
            <Icon name="clock" size={18} className="icon-gilded shrink-0" />
            <span className="text-sm text-parchment-300 sm:text-base">
              Jadwal pembukaan:
            </span>
            <time
              dateTime={orderSchedule.opensAt}
              className="font-label text-base font-bold tracking-wide text-parchment-50 sm:text-lg"
            >
              {orderSchedule.opensAtTimeLabel} · {orderSchedule.opensAtDateLabel}
            </time>
          </div>
        </div>
      </div>
    </section>
  );
}
