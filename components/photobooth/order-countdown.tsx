"use client";

import {
  padCountdownUnit,
  type CountdownParts,
} from "@/lib/photobooth/schedule";
import { cn } from "@/lib/utils";

export type OrderCountdownTilesProps = {
  countdown: CountdownParts | null;
  hydrated: boolean;
  size?: "md" | "lg";
  className?: string;
};

const UNITS: ReadonlyArray<{
  key: "days" | "hours" | "minutes" | "seconds";
  label: string;
}> = [
  { key: "days", label: "Hari" },
  { key: "hours", label: "Jam" },
  { key: "minutes", label: "Menit" },
  { key: "seconds", label: "Detik" },
];

export function OrderCountdownTiles({
  countdown,
  hydrated,
  size = "lg",
  className,
}: OrderCountdownTilesProps) {
  const isLarge = size === "lg";

  return (
    <div
      role="timer"
      aria-label="Hitung mundur pembukaan pemesanan tiket photobooth"
      className={cn(
        "grid w-full grid-cols-4 gap-2.5 sm:gap-4",
        isLarge ? "max-w-2xl" : "max-w-xl",
        className,
      )}
    >
      {UNITS.map(({ key, label }) => {
        const displayValue =
          hydrated && countdown ? padCountdownUnit(countdown[key]) : "--";

        return (
          <div
            key={key}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-md border border-gold-500/75 bg-crimson-950/90 shadow-emboss ring-1 ring-inset ring-gold-300/20",
              isLarge
                ? "px-2 py-3.5 sm:px-4 sm:py-5"
                : "px-2 py-3 sm:px-3.5 sm:py-4",
            )}
          >
            <span
              className={cn(
                "font-heading font-bold leading-none tracking-wider text-gilded tabular-nums",
                isLarge
                  ? "text-3xl sm:text-5xl md:text-6xl"
                  : "text-2xl sm:text-4xl",
                !hydrated && "opacity-70",
              )}
            >
              {displayValue}
            </span>
            <span
              className={cn(
                "mt-1.5 font-label tracking-[0.14em] text-parchment-300 sm:mt-2",
                isLarge ? "text-xs sm:text-sm" : "text-xs",
              )}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
