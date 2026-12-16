import { photoboothConfig } from "@/config/photobooth";

export const PHOTOBOOTH_ORDER_OPENS_AT_MS = Date.parse(
  photoboothConfig.orderSchedule.opensAt,
);

export type CountdownParts = {
  totalMs: number;
  isOpen: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function isPhotoboothOrderOpen(
  nowMs: number,
  opensAtMs: number = PHOTOBOOTH_ORDER_OPENS_AT_MS,
): boolean {
  return nowMs >= opensAtMs;
}

export function getPhotoboothCountdown(
  nowMs: number,
  opensAtMs: number = PHOTOBOOTH_ORDER_OPENS_AT_MS,
): CountdownParts {
  const remainingMs = Math.max(0, opensAtMs - nowMs);
  if (remainingMs <= 0) {
    return {
      totalMs: 0,
      isOpen: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: remainingMs,
    isOpen: false,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function padCountdownUnit(value: number): string {
  return String(Math.max(0, value)).padStart(2, "0");
}
