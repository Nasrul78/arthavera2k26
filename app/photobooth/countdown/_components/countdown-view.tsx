"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { photoboothConfig } from "@/config/photobooth";
import { OrderCountdownTiles } from "@/components/photobooth/order-countdown";
import { Icon, LoadingScreen } from "@/components/ui";
import { usePhotoboothAdminAccess } from "@/lib/photobooth/use-admin-access";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";

export function CountdownView() {
  const router = useRouter();
  const { hydrated, isOpen, countdown } = usePhotoboothOrderSchedule();
  const { authorized: isAdminAuthorized } = usePhotoboothAdminAccess(
    hydrated && !isOpen,
  );
  const { orderSchedule } = photoboothConfig;

  useEffect(() => {
    if (hydrated && (isOpen || isAdminAuthorized)) {
      router.replace("/photobooth/order");
    }
  }, [hydrated, isOpen, isAdminAuthorized, router]);

  if (hydrated && (isOpen || isAdminAuthorized)) {
    return (
      <LoadingScreen
        fullScreen={false}
        label="Membuka halaman pemesanan..."
      />
    );
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
      <div className="flex flex-col items-center gap-2.5">
        <span className="badge-seal gap-1.5">
          <Icon name="hourglass" size={13} className="icon-gilded" />
          Segera Dibuka
        </span>
        <h1 className="font-heading text-2xl text-parchment-50 sm:text-3xl">
          Pemesanan Tiket Photobooth Dibuka Dalam:
        </h1>
        <p className="text-sm text-parchment-300 sm:text-base">
          Dibuka pada{" "}
          <time
            dateTime={orderSchedule.opensAt}
            className="font-label font-bold tracking-wide text-parchment-100"
          >
            {orderSchedule.opensAtTimeLabel} · {orderSchedule.opensAtDateLabel}
          </time>
        </p>
      </div>

      <OrderCountdownTiles
        countdown={countdown}
        hydrated={hydrated}
        size="md"
      />

      <Link href="/" className="btn-gold mt-1">
        <Icon name="chevronLeft" size={18} />
        Kembali ke Beranda
      </Link>
    </div>
  );
}
