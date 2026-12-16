"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { photoboothConfig } from "@/config/photobooth";
import { art, site } from "@/config/site";
import {
  clearStoredOrder,
  clearStoredTicket,
  createPreviewTicket,
  isValidUuid,
  notifyPhotoboothStorage,
  parseStoredOrder,
  parseStoredTicket,
  readAdminDevBypass,
  subscribePhotoboothStorage,
  syncAdminDevBypassStorage,
  writeStoredOrder,
  writeStoredTicket,
  type Order,
  type Ticket,
} from "@/lib/photobooth/order";
import { Button, Icon, LoadingScreen } from "@/components/ui";
import { QrMatrixSvg } from "../../_components/qr-matrix";

const SSR_SENTINEL = "__SSR__";
const getServerSnapshot = () => SSR_SENTINEL;

function readStoragePair(): string {
  let ticket: string | null = null;
  let order: string | null = null;
  let adminFlag: string | null = null;
  try {
    ticket = sessionStorage.getItem(photoboothConfig.ticketStorageKey);
    order = sessionStorage.getItem(photoboothConfig.storageKey);
    adminFlag =
      sessionStorage.getItem(photoboothConfig.adminBypassStorageKey) ??
      localStorage.getItem(photoboothConfig.adminBypassStorageKey);
  } catch {
    ticket = null;
    order = null;
    adminFlag = null;
  }
  return JSON.stringify({ ticket, order, adminFlag });
}

const CELEBRATION_MS = 1800;

export function TicketView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawPair = useSyncExternalStore(
    subscribePhotoboothStorage,
    readStoragePair,
    getServerSnapshot,
  );
  const hydrated = rawPair !== SSR_SENTINEL;

  const urlOrderId = searchParams.get("id");

  const snapshot = useMemo(() => {
    if (!hydrated) {
      return {
        storedTicket: null,
        storedOrder: null,
        targetOrderId: null,
        bypass: false,
      };
    }
    try {
      const parsed = JSON.parse(rawPair) as {
        ticket: string | null;
        order: string | null;
        adminFlag: string | null;
      };
      const storedTicket = parseStoredTicket(parsed.ticket);
      const storedOrder = parseStoredOrder(parsed.order);
      const ticketId = storedTicket?.id;
      const orderId = storedOrder?.id;
      const targetOrderId =
        urlOrderId !== null
          ? isValidUuid(urlOrderId)
            ? urlOrderId.trim()
            : null
          : isValidUuid(ticketId)
            ? ticketId
            : isValidUuid(orderId)
              ? orderId
              : null;
      const bypass = readAdminDevBypass(searchParams);
      return {
        storedTicket,
        storedOrder,
        targetOrderId,
        bypass,
      };
    } catch {
      return {
        storedTicket: null,
        storedOrder: null,
        targetOrderId: null,
        bypass: false,
      };
    }
  }, [hydrated, rawPair, urlOrderId, searchParams]);

  const [remoteState, setRemoteState] = useState<{
    fetchedId: string;
    order: Order | null;
    ticket: Ticket | null;
  } | null>(null);

  const matchingStoredTicket =
    snapshot.storedTicket &&
    (!snapshot.targetOrderId ||
      snapshot.storedTicket.id === snapshot.targetOrderId ||
      snapshot.storedTicket.ticketId === snapshot.targetOrderId)
      ? snapshot.storedTicket
      : null;

  const isFetchingTicket = Boolean(
    snapshot.targetOrderId &&
      remoteState?.fetchedId !== snapshot.targetOrderId,
  );

  const ticket = useMemo<Ticket | null>(() => {
    if (!hydrated) return null;
    if (snapshot.targetOrderId) {
      if (remoteState?.fetchedId === snapshot.targetOrderId) {
        return remoteState.ticket;
      }
      return matchingStoredTicket;
    }
    if (urlOrderId === null && snapshot.bypass) {
      return createPreviewTicket(snapshot.storedOrder);
    }
    return null;
  }, [hydrated, snapshot, urlOrderId, remoteState, matchingStoredTicket]);

  const unpaidOrder = useMemo<Order | null>(() => {
    if (
      snapshot.targetOrderId &&
      remoteState?.fetchedId === snapshot.targetOrderId
    ) {
      return remoteState.order && !remoteState.ticket
        ? remoteState.order
        : null;
    }
    return snapshot.storedOrder;
  }, [snapshot, remoteState]);

  useEffect(() => {
    syncAdminDevBypassStorage(searchParams);
    notifyPhotoboothStorage();
  }, [searchParams]);

  useEffect(() => {
    const orderId = snapshot.targetOrderId;
    if (!hydrated || !orderId) return;

    let cancelled = false;
    fetch(`/api/photobooth/orders/${encodeURIComponent(orderId)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          if (res.status === 404) {
            clearStoredTicket();
            if (snapshot.storedOrder?.id === orderId) {
              clearStoredOrder();
            }
          }
          setRemoteState({ fetchedId: orderId, order: null, ticket: null });
          return;
        }
        const data = (await res.json()) as {
          order: Order;
          ticket: Ticket | null;
        };
        if (cancelled) return;
        if (data.order.status === "expired" || data.order.status === "cancelled") {
          clearStoredOrder();
          clearStoredTicket();
        } else {
          writeStoredOrder(data.order);
          if (data.ticket) {
            writeStoredTicket(data.ticket);
          } else {
            clearStoredTicket();
          }
        }
        setRemoteState({
          fetchedId: orderId,
          order: data.order,
          ticket: data.ticket,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteState({ fetchedId: orderId, order: null, ticket: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, snapshot.targetOrderId, snapshot.storedOrder?.id]);

  useEffect(() => {
    if (!hydrated || isFetchingTicket || ticket) return;

    let liveRawTicket: string | null = null;
    try {
      liveRawTicket = sessionStorage.getItem(photoboothConfig.ticketStorageKey);
    } catch {
      liveRawTicket = null;
    }
    const liveTicket = parseStoredTicket(liveRawTicket);
    const liveUrlId = new URLSearchParams(window.location.search).get("id");
    const dbReturnedNull =
      snapshot.targetOrderId !== null && remoteState?.fetchedId === snapshot.targetOrderId;
    if (
      !dbReturnedNull &&
      (liveTicket || (isValidUuid(liveUrlId) && remoteState?.fetchedId !== liveUrlId.trim()))
    ) {
      notifyPhotoboothStorage();
      return;
    }

    if (unpaidOrder?.id && unpaidOrder.status === "pending") {
      router.replace(
        `/photobooth/payment?id=${encodeURIComponent(unpaidOrder.id)}`,
      );
    } else {
      router.replace(
        unpaidOrder && unpaidOrder.status === "pending"
          ? "/photobooth/payment"
          : "/photobooth/order",
      );
    }
  }, [
    hydrated,
    isFetchingTicket,
    ticket,
    unpaidOrder,
    snapshot.targetOrderId,
    remoteState?.fetchedId,
    router,
  ]);

  const [showTicket, setShowTicket] = useState(false);

  // Reset transient celebration state when React <Activity> hides this route.
  useLayoutEffect(() => {
    return () => {
      setShowTicket(false);
    };
  }, []);

  useEffect(() => {
    if (!ticket) return;
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setShowTicket(true),
      reduced ? 450 : CELEBRATION_MS,
    );
    return () => window.clearTimeout(timer);
  }, [ticket]);

  if (!hydrated || isFetchingTicket || !ticket) {
    return (
      <LoadingScreen
        fullScreen={false}
        className="min-h-0 py-8"
        label={
          !hydrated || isFetchingTicket
            ? "Memeriksa status pembayaran..."
            : unpaidOrder
              ? "Pembayaran belum masuk. Mengalihkan ke halaman QRIS..."
              : "Data pemesan belum ada. Mengalihkan ke formulir..."
        }
      />
    );
  }

  if (!showTicket) {
    return (
      <section
        aria-live="polite"
        aria-busy="true"
        aria-label="Pembayaran masuk"
        className="flex w-full max-w-sm flex-col items-center justify-center gap-5 text-center"
      >
        <div className="motion-safe:animate-[float_1.8s_ease-in-out_infinite]">
          <div
            role="progressbar"
            aria-label="Menyiapkan tiket"
            className="relative grid size-28 place-items-center"
          >
            <svg
              viewBox="0 0 112 112"
              className="absolute inset-0 size-full -rotate-90 motion-safe:animate-[ring-spin-progressive_1.75s_cubic-bezier(0.4,0,0.2,1)_forwards]"
              aria-hidden
            >
              <circle
                cx="56"
                cy="56"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-crimson-800"
              />
              <circle
                cx="56"
                cy="56"
                r="52"
                pathLength={100}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="100"
                className="text-gold-300 drop-shadow-[0_0_8px_var(--color-gold-400)] motion-safe:animate-[ring-fill-progressive_1.75s_cubic-bezier(0.4,0,0.2,1)_forwards]"
              />
            </svg>
            <span
              aria-hidden
              className="absolute inset-2 rounded-full border border-gold-400/45 shadow-glow-gold"
            />
            <div className="grid size-20 place-items-center rounded-full border-2 border-gold-300 bg-banner text-parchment-50 shadow-emboss motion-safe:animate-[check-spin_0.95s_var(--ease-royal)_both]">
              <Icon name="check" size={40} />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="font-heading text-2xl text-parchment-50">
            Pembayaran Masuk!
          </h1>
          <p className="font-label text-sm text-gold-300">
            Menyiapkan tiket dan nomor antreanmu...
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTicket(true)}
          className="cursor-pointer text-xs text-parchment-400 underline underline-offset-4 transition-colors hover:text-parchment-100"
        >
          Lewati animasi
        </button>
      </section>
    );
  }

  const { package: pkg } = photoboothConfig;

  return (
    <article className="w-full max-w-sm overflow-hidden rounded-md bg-parchment text-parchment-950 shadow-parchment motion-safe:animate-unfurl sm:max-w-md">
      {/* Compact crimson header */}
      <header className="flex items-center justify-between gap-3 border-b-2 border-gold-500 bg-banner px-5 py-3 text-parchment-50">
        <div className="flex items-center gap-2.5">
          <Image
            src={art.logo.src}
            width={art.logo.w}
            height={art.logo.h}
            alt=""
            className="h-9 w-auto"
          />
          <div className="leading-tight">
            <p className="font-label text-[11px] tracking-wider text-gold-200">
              {site.name} {site.edition}
            </p>
            <h1 className="font-heading text-base text-parchment-50">
              Tiket Photobooth
            </h1>
          </div>
        </div>
      </header>

      {/* Queue number + Ticket QR side-by-side */}
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div>
          <p className="font-label text-[11px] font-bold tracking-widest text-parchment-700">
            Nomor Antrean
          </p>
          <p className="mt-1 font-label text-4xl font-bold leading-none tracking-wider text-crimson-700 sm:text-5xl">
            {ticket.queueNumber}
          </p>
          <p className="mt-2 font-mono text-xs text-parchment-700">
            {ticket.ticketCode}
          </p>
        </div>
        <div className="shrink-0 rounded-sm border border-parchment-400 bg-parchment-50 p-2 shadow-xs">
          <QrMatrixSvg
            seed={ticket.ticketCode}
            className="size-24 sm:size-28"
            ariaLabel={`Kode QR tiket ${ticket.ticketCode}`}
          />
        </div>
      </div>

      {/* Perforated tear-off divider */}
      <div className="relative flex items-center">
        <span
          aria-hidden
          className="absolute -left-2.5 size-5 rounded-full bg-crimson-950 print:bg-white"
        />
        <hr className="w-full border-t-2 border-dashed border-parchment-500" />
        <span
          aria-hidden
          className="absolute -right-2.5 size-5 rounded-full bg-crimson-950 print:bg-white"
        />
      </div>

      {/* Essential identification + Red LUNAS ink stamp */}
      <div className="px-5 py-3.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-label text-[11px] font-bold tracking-wider text-parchment-700">
              Nama Pemesan
            </p>
            <p className="truncate text-base font-bold text-parchment-950">
              {ticket.name}
            </p>
          </div>

          <div
            aria-label="Status pembayaran: Lunas"
            className="relative inline-flex shrink-0 -rotate-6 select-none items-center justify-center rounded-xs border-[2.5px] border-crimson-700 bg-crimson-700/[0.06] px-3 py-1 text-crimson-700 shadow-[inset_0_0_0_1.5px_var(--color-parchment-100),inset_0_0_0_2.5px_var(--color-crimson-700)] motion-safe:animate-[stamp-lunas_0.42s_var(--ease-royal)_0.58s_both]"
          >
            <span className="font-label text-sm font-bold uppercase tracking-[0.22em] leading-none sm:text-base">
              Lunas
            </span>
          </div>
        </div>

        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
          <div>
            <dt className="font-label text-[11px] font-bold tracking-wider text-parchment-700">
              WhatsApp
            </dt>
            <dd className="font-medium text-parchment-950">
              +{ticket.whatsapp}
            </dd>
          </div>
          <div>
            <dt className="font-label text-[11px] font-bold tracking-wider text-parchment-700">
              Sesi
            </dt>
            <dd className="font-medium text-parchment-950">
              {pkg.name} · {ticket.groupSize} org
            </dd>
          </div>
        </dl>
      </div>

      {/* Compact print / back actions */}
      <div className="flex items-center justify-between gap-3 border-t border-parchment-400/80 bg-parchment-100/85 px-5 py-3 print:hidden">
        <Button
          type="button"
          variant="royal"
          className="px-4 py-2 text-sm"
          onClick={() => window.print()}
        >
          <Icon name="download" size={16} /> Simpan / Cetak
        </Button>
        <Link
          href="/"
          className="font-label text-xs font-bold text-parchment-800 underline underline-offset-4 hover:text-crimson-700"
        >
          Beranda
        </Link>
      </div>
    </article>
  );
}
