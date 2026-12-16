"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  PHOTOBOOTH_ORDER_OPENS_AT_MS,
  getPhotoboothCountdown,
  type CountdownParts,
} from "./schedule";

let clockOffsetMs = 0;
let currentTickMs: number | null = null;
let syncInFlight = false;
let lastSyncClientMs = 0;

const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;
let openTimeoutId: ReturnType<typeof setTimeout> | null = null;

function getSyncedNowMs(): number {
  return Date.now() + clockOffsetMs;
}

function computeCurrentTickMs(): number {
  const now = getSyncedNowMs();
  if (now >= PHOTOBOOTH_ORDER_OPENS_AT_MS) {
    return PHOTOBOOTH_ORDER_OPENS_AT_MS;
  }
  const remainingSeconds = Math.ceil((PHOTOBOOTH_ORDER_OPENS_AT_MS - now) / 1000);
  return PHOTOBOOTH_ORDER_OPENS_AT_MS - remainingSeconds * 1000;
}

function clearTimers(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  if (openTimeoutId !== null) {
    clearTimeout(openTimeoutId);
    openTimeoutId = null;
  }
}

function emitIfChanged(): void {
  const next = computeCurrentTickMs();
  if (next !== currentTickMs) {
    currentTickMs = next;
    for (const listener of listeners) {
      listener();
    }
  }
  if (currentTickMs !== null && currentTickMs >= PHOTOBOOTH_ORDER_OPENS_AT_MS) {
    clearTimers();
  }
}

function scheduleTimers(): void {
  if (typeof window === "undefined" || listeners.size === 0) return;

  const remainingMs = PHOTOBOOTH_ORDER_OPENS_AT_MS - getSyncedNowMs();
  if (remainingMs <= 0) {
    clearTimers();
    return;
  }

  if (intervalId === null) {
    intervalId = setInterval(emitIfChanged, 250);
  }

  if (openTimeoutId !== null) {
    clearTimeout(openTimeoutId);
  }
  // Exact wakeup right at the opening timestamp (capped to safe 32-bit timeout range)
  const delayMs = Math.min(remainingMs + 15, 2_147_483_647);
  openTimeoutId = setTimeout(emitIfChanged, delayMs);
}

async function syncServerClock(force = false): Promise<void> {
  if (typeof window === "undefined" || syncInFlight) return;
  const clientNow = Date.now();
  if (!force && lastSyncClientMs > 0 && clientNow - lastSyncClientMs < 30_000) {
    return;
  }

  syncInFlight = true;
  try {
    const t0 = Date.now();
    const res = await fetch("/api/photobooth/time", { cache: "no-store" });
    const t1 = Date.now();
    if (!res.ok) return;

    const data = (await res.json()) as { nowMs?: unknown };
    if (typeof data.nowMs === "number" && Number.isFinite(data.nowMs)) {
      const midpoint = t0 + (t1 - t0) / 2;
      clockOffsetMs = Math.round(data.nowMs - midpoint);
      lastSyncClientMs = t1;
      emitIfChanged();
      scheduleTimers();
    }
  } catch {
    // Keep local clock fallback if offline
  } finally {
    syncInFlight = false;
  }
}

function handleVisibilityChange(): void {
  if (typeof document !== "undefined" && document.visibilityState === "visible") {
    emitIfChanged();
    scheduleTimers();
    void syncServerClock();
  }
}

function subscribeOrderClock(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  if (currentTickMs === null) {
    currentTickMs = computeCurrentTickMs();
  }

  const wasEmpty = listeners.size === 0;
  listeners.add(onStoreChange);

  if (wasEmpty) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  scheduleTimers();
  void syncServerClock();

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0) {
      clearTimers();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

function getClientClockSnapshot(): number | null {
  if (currentTickMs === null) {
    currentTickMs = computeCurrentTickMs();
  }
  return currentTickMs;
}

const getServerClockSnapshot = (): number | null => null;

export type OrderScheduleState = {
  hydrated: boolean;
  isOpen: boolean;
  countdown: CountdownParts | null;
};

export function usePhotoboothOrderSchedule(): OrderScheduleState {
  const tickMs = useSyncExternalStore(
    subscribeOrderClock,
    getClientClockSnapshot,
    getServerClockSnapshot,
  );

  return useMemo<OrderScheduleState>(() => {
    if (tickMs === null) {
      return {
        hydrated: false,
        isOpen: false,
        countdown: null,
      };
    }
    const countdown = getPhotoboothCountdown(tickMs);
    return {
      hydrated: true,
      isOpen: countdown.isOpen,
      countdown,
    };
  }, [tickMs]);
}
