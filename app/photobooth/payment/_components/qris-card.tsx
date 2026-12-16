"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  photoboothConfig,
  formatIDR,
  formatUniqueCode,
} from "@/config/photobooth";
import { buildDynamicQrisPayload } from "@/lib/photobooth/qris";
import {
  clearStoredOrder,
  createPreviewOrder,
  isValidUuid,
  notifyPhotoboothStorage,
  parseStoredOrder,
  readAdminDevBypass,
  subscribePhotoboothStorage,
  syncAdminDevBypassStorage,
  writeStoredOrder,
  writeStoredTicket,
  type Order,
  type Ticket,
} from "@/lib/photobooth/order";
import { Button, Icon, LoadingScreen } from "@/components/ui";
import { PhotoboothSteps } from "../../_components/photobooth-steps";
import { QrMatrixSvg, renderQrPng } from "../../_components/qr-matrix";

const SSR_SENTINEL = "__SSR__";
const POLL_INTERVAL_MS = 4000;
const getServerSnapshot = () => SSR_SENTINEL;

function readPaymentStorage(): string {
  let rawOrder: string | null = null;
  let adminFlag: string | null = null;
  try {
    rawOrder = sessionStorage.getItem(photoboothConfig.storageKey);
    adminFlag =
      sessionStorage.getItem(photoboothConfig.adminBypassStorageKey) ??
      localStorage.getItem(photoboothConfig.adminBypassStorageKey);
  } catch {
    rawOrder = null;
    adminFlag = null;
  }
  return JSON.stringify({ rawOrder, adminFlag });
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export type QrisCardProps = {
  /** Optional QRIS image URL override (falls back to config or dynamic QRIS). */
  qrUrl?: string | null;
  /** Static EMVCo QRIS payload from QRIS_STATIC_PAYLOAD env var. */
  qrisStaticPayload?: string | null;
  /** Merchant display name from QRIS_MERCHANT_NAME env var. */
  merchantName?: string | null;
  /** Merchant NMID from QRIS_NMID env var. */
  nmid?: string | null;
  /** Panitia WhatsApp number (628...) from SUPPORT_WHATSAPP env var. */
  supportWhatsapp?: string | null;
};

export function QrisCard({
  qrUrl,
  qrisStaticPayload,
  merchantName,
  nmid,
  supportWhatsapp,
}: QrisCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawStorage = useSyncExternalStore(
    subscribePhotoboothStorage,
    readPaymentStorage,
    getServerSnapshot,
  );
  const hydrated = rawStorage !== SSR_SENTINEL;

  const urlOrderId = searchParams.get("id");

  const snapshot = useMemo(() => {
    if (!hydrated) {
      return { storedOrder: null, targetOrderId: null, bypass: false };
    }
    try {
      const parsed = JSON.parse(rawStorage) as {
        rawOrder: string | null;
        adminFlag: string | null;
      };
      const storedOrder = parseStoredOrder(parsed.rawOrder);
      const storedId = storedOrder?.id;
      const targetOrderId =
        urlOrderId !== null
          ? isValidUuid(urlOrderId)
            ? urlOrderId.trim()
            : null
          : isValidUuid(storedId)
            ? storedId
            : null;
      const bypass = readAdminDevBypass(searchParams);
      return { storedOrder, targetOrderId, bypass };
    } catch {
      return { storedOrder: null, targetOrderId: null, bypass: false };
    }
  }, [hydrated, rawStorage, urlOrderId, searchParams]);

  const [remoteState, setRemoteState] = useState<{
    fetchedId: string;
    order: Order | null;
    quotaFull?: boolean;
  } | null>(null);

  const matchingStoredOrder =
    snapshot.storedOrder &&
    (!snapshot.targetOrderId || snapshot.storedOrder.id === snapshot.targetOrderId)
      ? snapshot.storedOrder
      : null;

  const isFetchingInitialOrder = Boolean(
    snapshot.targetOrderId &&
      remoteState?.fetchedId !== snapshot.targetOrderId,
  );

  const order = useMemo<Order | null>(() => {
    if (!hydrated) return null;
    if (snapshot.targetOrderId) {
      if (remoteState?.fetchedId === snapshot.targetOrderId) {
        return remoteState.order;
      }
      return matchingStoredOrder;
    }
    if (urlOrderId === null && snapshot.bypass) return createPreviewOrder();
    return null;
  }, [hydrated, snapshot, urlOrderId, remoteState, matchingStoredOrder]);

  // Refresh storage snapshot whenever this route mounts or reactivates from React <Activity>.
  useEffect(() => {
    syncAdminDevBypassStorage(searchParams);
    notifyPhotoboothStorage();
  }, [searchParams]);

  // Poll Neon PostgreSQL for live QRIS payment confirmation so the page advances automatically.
  useEffect(() => {
    const orderId = snapshot.targetOrderId;
    if (!hydrated || !orderId) return;

    let cancelled = false;

    const syncOrderStatus = async () => {
      try {
        const res = await fetch(`/api/photobooth/orders/${encodeURIComponent(orderId)}`, {
          cache: "no-store",
        });
        if (cancelled) return;

        if (res.status === 404) {
          if (matchingStoredOrder?.id === orderId) {
            clearStoredOrder();
          }
          setRemoteState({ fetchedId: orderId, order: null });
          return;
        }
        if (!res.ok) {
          setRemoteState((prev) =>
            prev?.fetchedId === orderId ? prev : { fetchedId: orderId, order: matchingStoredOrder },
          );
          return;
        }

        const data = (await res.json()) as {
          order: Order;
          ticket: Ticket | null;
          quota?: { isFull?: boolean };
        };
        if (cancelled) return;

        if (data.order.status === "paid" && data.ticket) {
          writeStoredOrder(data.order);
          writeStoredTicket(data.ticket);
          router.replace(`/photobooth/ticket?id=${encodeURIComponent(orderId)}`);
          return;
        }

        if (data.order.status === "expired" || data.order.status === "cancelled") {
          clearStoredOrder();
          setRemoteState({ fetchedId: orderId, order: null });
          if (!snapshot.bypass) {
            router.replace("/photobooth/order");
          }
          return;
        }

        writeStoredOrder(data.order);
        setRemoteState({
          fetchedId: orderId,
          order: data.order,
          quotaFull: Boolean(data.quota?.isFull),
        });
      } catch {
        setRemoteState((prev) =>
          prev?.fetchedId === orderId ? prev : { fetchedId: orderId, order: matchingStoredOrder },
        );
      }
    };

    void syncOrderStatus();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncOrderStatus();
      }
    }, POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncOrderStatus();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hydrated, snapshot.targetOrderId, snapshot.bypass, matchingStoredOrder, router]);

  useEffect(() => {
    if (!hydrated || isFetchingInitialOrder || order) return;

    // Verify live storage & URL directly before redirecting in case <Activity> just reactivated.
    let liveRawOrder: string | null = null;
    try {
      liveRawOrder = sessionStorage.getItem(photoboothConfig.storageKey);
    } catch {
      liveRawOrder = null;
    }
    const liveOrder = parseStoredOrder(liveRawOrder);
    const liveUrlId = new URLSearchParams(window.location.search).get("id");
    const dbReturnedNull =
      snapshot.targetOrderId !== null && remoteState?.fetchedId === snapshot.targetOrderId;
    if (!dbReturnedNull && (liveOrder || isValidUuid(liveUrlId))) {
      notifyPhotoboothStorage();
      return;
    }

    router.replace("/photobooth/order");
  }, [hydrated, isFetchingInitialOrder, order, snapshot.targetOrderId, remoteState?.fetchedId, router]);

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const { package: pkg, payment, quota: quotaConfig } = photoboothConfig;
  const total = order?.total ?? pkg.price;
  const activeQrUrl = qrUrl ?? payment.qrImage;
  const activeMerchantName = merchantName || payment.merchantName;
  const activeNmid = nmid || payment.nmid;
  const confirmWhatsappUrl = supportWhatsapp
    ? `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(payment.confirmWhatsappMessage)}`
    : null;
  const isQuotaFull = Boolean(
    remoteState?.quotaFull && order?.status !== "paid",
  );
  const dynamicQrisPayload = useMemo(
    () =>
      qrisStaticPayload
        ? buildDynamicQrisPayload(qrisStaticPayload, total)
        : null,
    [qrisStaticPayload, total],
  );

  if (!hydrated || isFetchingInitialOrder || !order) {
    return (
      <LoadingScreen
        fullScreen={false}
        className="flex-1"
        label={
          !hydrated || isFetchingInitialOrder
            ? "Memeriksa data pemesan..."
            : "Data pemesan belum lengkap. Mengalihkan ke formulir..."
        }
      />
    );
  }

  const handleCopyNominal = async () => {
    const plainAmount = String(total);
    try {
      await navigator.clipboard.writeText(plainAmount);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = plainAmount;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQr = async () => {
    setDownloading(true);
    setDownloadNote(null);
    const filename = `qris-arthavera-${total}.png`;
    try {
      if (activeQrUrl) {
        const res = await fetch(activeQrUrl);
        if (!res.ok) throw new Error("fetch-failed");
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      } else if (dynamicQrisPayload) {
        const blob = await renderQrPng(dynamicQrisPayload);
        if (!blob) throw new Error("canvas-failed");
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      } else {
        throw new Error("qris-missing");
      }
      setDownloadNote("Berhasil mengunduh gambar QRIS.");
    } catch {
      if (activeQrUrl) window.open(activeQrUrl, "_blank", "noopener,noreferrer");
      else setDownloadNote("Gagal mengunduh gambar QRIS.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <PhotoboothSteps activeStep={1} className="w-full max-w-2xl" />

      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4">
        <div className="w-full overflow-hidden rounded-md bg-parchment text-parchment-950 shadow-parchment">
          <h1 className="sr-only">Pembayaran QRIS Photobooth</h1>

          {/* Customer Name */}
          <div className="border-b border-parchment-400 px-6 py-4 text-center">
            <p className="font-label text-xs tracking-wider text-parchment-700">Nama Pemesan</p>
            <p className="mt-0.5 truncate font-label text-xl font-bold text-parchment-950">{order.name}</p>
          </div>

          {/* Clean QR + Nominal + Short Steps */}
          {isQuotaFull ? (
            <div className="space-y-3 px-6 py-7 text-center">
              <p className="font-heading text-xl text-crimson-700">
                Kuota {quotaConfig.maxFixOrders} Tiket Telah Penuh
              </p>
              <p className="text-sm text-parchment-800">
                Seluruh kuota fix order photobooth telah terpenuhi sebelum pembayaran ini
                terkonfirmasi. Mohon jangan melakukan transfer baru. Jika kamu sudah
                mentransfer sebelumnya, segera hubungi CP panitia di bawah.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center px-6 py-6 text-center">
              <div className="rounded-md border border-parchment-400 bg-parchment-50 p-3.5 shadow-xs">
                {activeQrUrl ? (
                  <Image
                    src={activeQrUrl}
                    width={224}
                    height={224}
                    alt="Kode QRIS Pembayaran"
                    className="size-52 object-contain sm:size-56"
                    unoptimized
                  />
                ) : dynamicQrisPayload ? (
                  <QrMatrixSvg
                    seed={dynamicQrisPayload}
                    ariaLabel={`Kode QRIS Pembayaran ${formatIDR(total)}`}
                  />
                ) : (
                  <div className="grid size-52 place-items-center p-4 text-xs text-crimson-700 sm:size-56">
                    QRIS_STATIC_PAYLOAD belum dikonfigurasi pada server.
                  </div>
                )}
              </div>

              <p className="mt-2 font-label text-xs tracking-wide text-parchment-700">
                {activeMerchantName}
                {activeNmid ? ` · NMID ${activeNmid}` : ""}
              </p>

              <div className="mt-3.5 flex flex-col items-center gap-1.5">
                <p className="font-label text-xs tracking-wider text-parchment-700">
                  Nominal Pembayaran (ID #{formatUniqueCode(order.uniqueCode)})
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <p className="font-label text-2xl font-bold text-crimson-700 sm:text-3xl">
                    {formatIDR(total)}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyNominal}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xs border border-parchment-500 bg-parchment-50 px-2.5 py-1 font-label text-xs font-bold text-parchment-900 transition-colors hover:border-crimson-700 hover:text-crimson-700"
                  >
                    <Icon
                      name={copied ? "check" : "copy"}
                      size={13}
                      className={copied ? "text-forest-700" : undefined}
                    />
                    {copied ? "Disalin!" : "Salin Nominal"}
                  </button>
                </div>
              </div>

              <ol className="mt-5 w-full space-y-1.5 border-t border-parchment-300 pt-4 text-left text-sm text-parchment-800">
                <li>1. Scan atau unduh QRIS ini, lalu bayar lewat e-wallet atau m-banking.</li>
                <li>
                  2. Nominal {formatIDR(total)} otomatis terisi saat QRIS di-scan (pastikan
                  jumlahnya persis {formatIDR(total)} tanpa pembulatan).
                </li>
                <li>
                  3. Halaman berpindah otomatis setelah pembayaran masuk. Jika belum berpindah,
                  klik Konfirmasi Pembayaran untuk menghubungi CP.
                </li>
              </ol>

              <p className="mt-3.5 w-full rounded-xs border border-crimson-700/35 bg-crimson-100/55 px-3 py-2 text-center font-label text-xs font-bold tracking-wide text-crimson-800">
                Jangan lupa screenshot bukti pembayaran.
              </p>
            </div>
          )}

          {/* Waiting status + Bottom actions */}
          <div className="space-y-2.5 border-t-2 border-dashed border-parchment-500 bg-parchment-100/80 px-6 py-4">
            {!isQuotaFull && (
              <>
                <p
                  role="status"
                  className="flex items-center justify-center gap-2 pb-0.5 font-label text-xs tracking-wide text-parchment-700"
                >
                  <Icon
                    name="spinner"
                    size={14}
                    className="motion-safe:animate-spin text-crimson-700"
                  />
                  Waiting for payment
                </p>

                <Button
                  type="button"
                  variant="royal"
                  fullWidth
                  loading={downloading}
                  onClick={handleDownloadQr}
                >
                  <Icon name="download" size={18} /> Unduh QRIS
                </Button>

                {downloadNote && (
                  <p role="status" className="text-center text-xs font-medium text-forest-700">
                    {downloadNote}
                  </p>
                )}
              </>
            )}

            {confirmWhatsappUrl && (
              <a
                href={confirmWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold w-full"
              >
                <Icon name="whatsapp" size={18} /> Konfirmasi Pembayaran
              </a>
            )}
          </div>
        </div>

        <div className="flex w-full items-center justify-start px-1 text-sm text-parchment-300">
          <Link href="/photobooth/order" className="inline-flex items-center gap-1 transition-colors hover:text-gold-300">
            <Icon name="chevronLeft" size={16} /> Kembali ubah data
          </Link>
        </div>
      </div>
    </>
  );
}
