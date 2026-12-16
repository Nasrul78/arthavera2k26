"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { photoboothConfig } from "@/config/photobooth";
import { Icon } from "@/components/ui/icon";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";
import { cn } from "@/lib/utils";

export type HomePhotoboothOrderCtaProps = {
  variant: "gold" | "royal";
  surface?: "crimson" | "parchment";
  children: ReactNode;
  className?: string;
};

export function HomePhotoboothOrderCta({
  variant,
  surface = "crimson",
  children,
  className,
}: HomePhotoboothOrderCtaProps) {
  const { hydrated, isOpen } = usePhotoboothOrderSchedule();
  const baseClass = variant === "gold" ? "btn-gold" : "btn-royal";
  const { orderSchedule } = photoboothConfig;

  if (hydrated && isOpen) {
    return (
      <Link href="/photobooth/order" className={cn(baseClass, className)}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled
      title={`Pemesanan dibuka pada ${orderSchedule.opensAtTimeLabel}, ${orderSchedule.opensAtDateLabel}`}
      className={cn(
        baseClass,
        surface === "parchment" &&
          "disabled:border-parchment-500 disabled:bg-parchment-300 disabled:text-parchment-700",
        className,
      )}
    >
      <Icon name="lock" size={16} />
      {children}
    </button>
  );
}
