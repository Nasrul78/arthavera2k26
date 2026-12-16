"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { photoboothConfig } from "@/config/photobooth";
import { art } from "@/config/site";
import { OrderCountdownTiles } from "@/components/photobooth/order-countdown";
import { Icon } from "@/components/ui";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";
import { PhotoboothSteps } from "../../_components/photobooth-steps";
import { OrderForm } from "./order-form";

export function OrderScheduleGate({ aside }: { aside: ReactNode }) {
  const { hydrated, isOpen, countdown } = usePhotoboothOrderSchedule();
  const { orderSchedule } = photoboothConfig;

  if (hydrated && isOpen) {
    return (
      <>
        <PhotoboothSteps
          activeStep={0}
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6"
        />
        <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_22rem]">
          <OrderForm />
          {aside}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div
          role="alert"
          className="flex items-start gap-3 rounded-md border border-gold-500/70 bg-crimson-900/80 px-4 py-3.5 text-parchment-100 shadow-emboss sm:items-center sm:px-5"
        >
          <Icon
            name="warning"
            size={20}
            className="mt-0.5 shrink-0 text-gold-300 sm:mt-0"
          />
          <p className="text-sm sm:text-base">
            <strong className="font-label tracking-wide text-parchment-50">
              Pemesanan Belum Dibuka:{" "}
            </strong>
            Formulir tiket photobooth masih dikunci dan baru dapat diakses pada{" "}
            <span className="font-semibold text-parchment-50">
              {orderSchedule.opensAtFullLabel}
            </span>
            .
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_22rem]">
        <section
          aria-labelledby="order-guard-heading"
          className="relative flex flex-col items-center justify-center gap-5 overflow-hidden rounded-md border border-gold-500/65 bg-castle-night p-6 text-center shadow-parchment sm:p-9"
        >
          <Image
            src={art.watch.src}
            width={art.watch.w}
            height={art.watch.h}
            alt=""
            className="pointer-events-none w-16 drop-shadow-lg sm:w-20"
          />

          <span className="badge-seal gap-1.5">
            <Icon name="lock" size={14} className="icon-gilded" />
            Gerbang Pemesanan Terkunci
          </span>

          <div className="max-w-xl space-y-2">
            <h2
              id="order-guard-heading"
              className="text-2xl text-parchment-50 sm:text-3xl"
            >
              Pemesanan Tiket Photobooth Dibuka Dalam:
            </h2>
            <p className="text-parchment-200">
              Kamu belum dapat mengisi data pemesanan sebelum waktu pembukaan.
              Formulir akan terbuka otomatis tepat saat hitung mundur selesai.
            </p>
          </div>

          <OrderCountdownTiles
            countdown={countdown}
            hydrated={hydrated}
            size="lg"
          />

          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-sm border border-gold-600/60 bg-crimson-950/85 px-4 py-2 text-parchment-100">
            <Icon name="clock" size={18} className="icon-gilded shrink-0" />
            <span className="text-sm text-parchment-300 sm:text-base">
              Dibuka pada:
            </span>
            <time
              dateTime={orderSchedule.opensAt}
              className="font-label text-base font-bold tracking-wide text-parchment-50 sm:text-lg"
            >
              {orderSchedule.opensAtTimeLabel} · {orderSchedule.opensAtDateLabel}
            </time>
          </div>

          <div className="pt-1">
            <Link href="/" className="btn-ghost">
              <Icon name="chevronLeft" size={18} />
              Kembali ke Beranda
            </Link>
          </div>
        </section>

        {aside}
      </div>
    </>
  );
}
