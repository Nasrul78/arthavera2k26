"use client";

import { Fragment } from "react";
import Link from "next/link";
import { photoboothConfig } from "@/config/photobooth";
import { Icon } from "@/components/ui/icon";
import { padCountdownUnit } from "@/lib/photobooth/schedule";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";
import { cn } from "@/lib/utils";

const COMPACT_UNITS: ReadonlyArray<{
  key: "days" | "hours" | "minutes" | "seconds";
  shortLabel: string;
}> = [
  { key: "days", shortLabel: "Hari" },
  { key: "hours", shortLabel: "Jam" },
  { key: "minutes", shortLabel: "Mnt" },
  { key: "seconds", shortLabel: "Dtk" },
];

export function HomePhotoboothCountdownBanner() {
  const { hydrated, isOpen, countdown } = usePhotoboothOrderSchedule();
  const { orderSchedule } = photoboothConfig;

  if (hydrated && isOpen) {
    return (
      <section
        aria-label="Pengumuman pembukaan tiket photobooth"
        className="relative overflow-hidden border-b border-gold-400/75 bg-banner shadow-emboss ring-1 ring-inset ring-gold-300/25"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2.5 text-center sm:px-6">
          <span className="badge-seal gap-1.5 bg-crimson-950/90">
            <Icon name="crown" size={12} className="icon-gilded" />
            Telah Dibuka
          </span>
          <p className="text-sm font-medium text-parchment-50 sm:text-base">
            Pemesanan Tiket Photobooth telah dibuka! Amankan antreanmu sekarang.
          </p>
          <Link
            href="/photobooth/order"
            className="btn-gold px-3.5 py-1 text-sm"
          >
            Pesan Sekarang <Icon name="arrowRight" size={14} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Hitung mundur pembukaan tiket photobooth"
      className="relative overflow-hidden border-b border-gold-400/75 bg-banner shadow-emboss ring-1 ring-inset ring-gold-300/25"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:flex-row lg:gap-4 lg:py-3">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center lg:justify-start lg:text-left">
          <span className="badge-seal gap-1 bg-crimson-950/90 px-2.5 py-0.5">
            <Icon
              name="bugle"
              size={12}
              className="icon-gilded motion-safe:animate-flicker"
            />
            Pengumuman
          </span>
          <p className="text-sm text-parchment-50 sm:text-base">
            <span className="font-semibold">
              Pemesanan Tiket Photobooth dibuka dalam:
            </span>{" "}
            <time
              dateTime={orderSchedule.opensAt}
              className="font-label text-xs tracking-wide text-parchment-200 sm:text-sm"
            >
              ({orderSchedule.opensAtTimeLabel} ·{" "}
              {orderSchedule.opensAtDateLabel})
            </time>
          </p>
        </div>

        <div
          role="timer"
          aria-label="Waktu tersisa hingga pembukaan pemesanan tiket photobooth"
          className="flex items-center gap-1.5 sm:gap-2"
        >
          {COMPACT_UNITS.map(({ key, shortLabel }, index) => {
            const value =
              hydrated && countdown ? padCountdownUnit(countdown[key]) : "--";

            return (
              <Fragment key={key}>
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className="font-label text-sm font-bold text-gold-200"
                  >
                    :
                  </span>
                )}
                <div
                  className={cn(
                    "inline-flex items-baseline gap-1 rounded-sm border border-gold-700 bg-linear-to-b from-gold-100 via-gold-300 to-gold-500 px-2 py-0.5 text-crimson-950 shadow-emboss sm:px-2.5 sm:py-1",
                    !hydrated && "opacity-80",
                  )}
                >
                  <span className="font-label text-base font-bold leading-none tabular-nums sm:text-lg">
                    {value}
                  </span>
                  <span className="font-label text-[11px] font-bold leading-none text-crimson-900">
                    {shortLabel}
                  </span>
                </div>
              </Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}
