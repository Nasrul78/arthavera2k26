"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { art, site } from "@/config/site";
import { computeUniqueCode, type Order } from "@/lib/photobooth/order";
import { Button, Icon } from "@/components/ui";

const subscribeStorage = () => () => {};
const getServerSnapshot = () => null;

function readStoredOrderRaw(): string | null {
  try {
    return sessionStorage.getItem(photoboothConfig.storageKey);
  } catch {
    return null;
  }
}

const QR_SIZE = 25;

/** Build a deterministic 25x25 QR-style matrix for the placeholder code. */
function buildPlaceholderMatrix(): [number, number][] {
  const cells: [number, number][] = [];
  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= QR_SIZE - 7) || (r >= QR_SIZE - 7 && c < 7);

  const isFinderOn = (r: number, c: number) => {
    const lr = r >= QR_SIZE - 7 ? r - (QR_SIZE - 7) : r;
    const lc = c >= QR_SIZE - 7 ? c - (QR_SIZE - 7) : c;
    return (
      lr === 0 || lr === 6 || lc === 0 || lc === 6 ||
      (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4)
    );
  };

  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (inFinder(r, c)) {
        if (isFinderOn(r, c)) cells.push([r, c]);
        continue;
      }
      if ((r === 7 && (c <= 7 || c >= QR_SIZE - 8)) ||
          (c === 7 && (r <= 7 || r >= QR_SIZE - 8)) ||
          (r === QR_SIZE - 8 && c <= 7) ||
          (c === QR_SIZE - 8 && r <= 7)) {
        continue;
      }
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) cells.push([r, c]);
        continue;
      }
      const hash = ((r * 37 + c * 53) ^ (r * c * 17 + 11)) % 11;
      if (hash < 5) cells.push([r, c]);
    }
  }
  return cells;
}

const QR_CELLS = buildPlaceholderMatrix();

function PlaceholderQr() {
  return (
    <svg
      viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
      className="size-52 sm:size-56"
      role="img"
      aria-label="Placeholder kode QRIS GoPay Merchant"
    >
      <rect width={QR_SIZE} height={QR_SIZE} fill="#ffffff" />
      <g fill="#2a1912">
        {QR_CELLS.map(([r, c]) => (
          <rect key={`${r}-${c}`} x={c} y={r} width={0.92} height={0.92} rx={0.1} />
        ))}
      </g>
    </svg>
  );
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderPlaceholderPng(): Promise<Blob | null> {
  const scale = 20;
  const pad = 40;
  const size = QR_SIZE * scale + pad * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#2a1912";
  for (const [r, c] of QR_CELLS) {
    ctx.fillRect(pad + c * scale, pad + r * scale, scale * 0.92, scale * 0.92);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const DEMO_UNIQUE_CODE = 147;

export type QrisCardProps = {
  /** Optional QRIS image URL override (falls back to config or placeholder). */
  qrUrl?: string | null;
};

export function QrisCard({ qrUrl }: QrisCardProps) {
  const rawOrder = useSyncExternalStore(subscribeStorage, readStoredOrderRaw, getServerSnapshot);
  const order = useMemo(() => {
    if (!rawOrder) return null;
    try {
      return JSON.parse(rawOrder) as Order;
    } catch {
      return null;
    }
  }, [rawOrder]);

  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [showProofPanel, setShowProofPanel] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofNote, setProofNote] = useState("");
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofSent, setProofSent] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const { package: pkg, payment } = photoboothConfig;
  const basePrice = order?.basePrice ?? pkg.price;
  const uniqueCode = order
    ? (order.uniqueCode ?? computeUniqueCode(`${order.whatsapp}:${order.createdAt}`))
    : DEMO_UNIQUE_CODE;
  const total = basePrice + uniqueCode;
  const activeQrUrl = qrUrl ?? payment.qrImage;

  const whatsappBackupUrl = useMemo(() => {
    const lines = [
      `Halo panitia ${site.name} ${site.edition}, saya sudah bayar QRIS photobooth tapi status belum masuk.`,
      order ? `Nama: ${order.name}` : null,
      order ? `WhatsApp: +${order.whatsapp}` : null,
      `Nominal: ${formatIDR(total)} (termasuk kode unik ${uniqueCode})`,
    ].filter(Boolean);
    return `https://wa.me/${payment.supportWhatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [order, payment.supportWhatsapp, total, uniqueCode]);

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
    const filename = "qris-arthavera-2k26.png";
    try {
      if (activeQrUrl) {
        const res = await fetch(activeQrUrl);
        if (!res.ok) throw new Error("fetch-failed");
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      } else {
        const blob = await renderPlaceholderPng();
        if (!blob) throw new Error("canvas-failed");
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
      setDownloadNote("Kode QRIS berhasil diunduh.");
    } catch {
      if (activeQrUrl) window.open(activeQrUrl, "_blank", "noopener,noreferrer");
      else setDownloadNote("Gagal mengunduh gambar QRIS.");
    } finally {
      setDownloading(false);
    }
  };

  const handleProofFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setProofError(null);
    setProofSent(false);
    if (!file) {
      setProofFile(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setProofError("File harus berupa gambar (JPG, PNG, atau WebP).");
      setProofFile(null);
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setProofError("Ukuran gambar maksimal 5 MB.");
      setProofFile(null);
      return;
    }
    setProofFile(file);
  };

  const handleProofSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!proofFile) {
      setProofError("Pilih screenshot bukti pembayaran terlebih dahulu.");
      return;
    }
    setProofSent(true);
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4">
      <div className="w-full overflow-hidden rounded-md bg-parchment text-parchment-950 shadow-parchment">
        {/* Header + copyable total */}
        <div className="flex items-start justify-between gap-4 border-b border-parchment-400 px-6 py-5">
          <div>
            <p className="font-label text-xs tracking-wider text-crimson-700">
              {site.name} {site.edition} - {payment.method}
            </p>
            <h1 className="mt-0.5 font-heading text-2xl text-parchment-950">Pembayaran</h1>
            <p className="text-sm text-parchment-700">
              {pkg.name} · {order ? `${order.groupSize} orang` : "1 sesi"}
            </p>
          </div>
          <div className="flex flex-col items-end">
            <p className="font-label text-xs text-parchment-700">Total Bayar</p>
            <p className="font-label text-2xl font-bold text-crimson-700">{formatIDR(total)}</p>
            <button
              type="button"
              onClick={handleCopyNominal}
              className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-xs border border-parchment-500 bg-parchment-50 px-2 py-0.5 font-label text-xs font-bold text-parchment-900 transition-colors hover:border-crimson-700 hover:text-crimson-700"
            >
              <Icon name={copied ? "check" : "copy"} size={12} className={copied ? "text-forest-700" : undefined} />
              {copied ? "Disalin!" : "Salin Nominal"}
            </button>
          </div>
        </div>

        {/* Order summary strip */}
        {order ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-parchment-200/70 px-6 py-2.5 text-sm text-parchment-800">
            <span className="font-medium text-parchment-950">{order.name}</span>
            <span>+{order.whatsapp}</span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 bg-parchment-200/70 px-6 py-2.5 text-sm text-parchment-800">
            <span>Belum ada data pemesan.</span>
            <Link href="/photobooth/order" className="font-label font-bold text-crimson-700 underline underline-offset-4">
              Isi data
            </Link>
          </div>
        )}

        {/* Price breakdown */}
        <div className="space-y-1 border-b border-parchment-300 bg-parchment-100/60 px-6 py-3 text-xs text-parchment-800">
          <div className="flex items-center justify-between">
            <span>Harga Paket</span>
            <span>{formatIDR(basePrice)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Kode Unik (ID Pembayaran 25.xxx)</span>
            <span className="font-semibold text-crimson-700">+{formatIDR(uniqueCode)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-parchment-300 pt-1 text-sm font-bold text-parchment-950">
            <span>Total Transfer (Nominal Fix)</span>
            <span className="text-crimson-700">{formatIDR(total)}</span>
          </div>
        </div>

        {/* Centered QRIS block */}
        <div className="flex flex-col items-center px-6 py-6 text-center">
          <div className="rounded-md border border-parchment-400 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between border-b border-parchment-200 pb-2">
              <span className="font-label text-sm font-bold tracking-widest text-crimson-700">QRIS</span>
              <span className="rounded-xs bg-parchment-100 px-2 py-0.5 font-label text-xs text-parchment-800">
                {activeQrUrl ? payment.provider : "Placeholder"}
              </span>
            </div>

            {activeQrUrl ? (
              <Image src={activeQrUrl} width={224} height={224} alt={`QRIS ${payment.merchantName}`} className="size-52 object-contain sm:size-56" unoptimized />
            ) : (
              <PlaceholderQr />
            )}

            <p className="mt-3 font-label text-xs font-bold tracking-wide text-parchment-950">
              {payment.merchantName}
            </p>
            <p className="text-xs text-parchment-600">
              {payment.provider} · NMID: {payment.nmid}
            </p>
          </div>

          <ol className="mt-5 w-full space-y-1.5 text-left text-sm text-parchment-800">
            <li>
              1. <strong>Unduh kode QR</strong> di bawah lalu buka di aplikasi pembayaran (GoPay, e-wallet, atau
              m-banking), <strong>atau scan langsung dari perangkat lain</strong>.
            </li>
            <li>
              2. Pastikan nominal yang dibayar tepat <strong>{formatIDR(total)}</strong> (sudah termasuk ID unik{" "}
              <strong>25.xxx</strong>).
            </li>
            <li>
              3. Sistem membaca pembayaran secara otomatis berdasarkan nominal unik tersebut untuk membuka tiket antrean.
            </li>
          </ol>

          <div
            role="note"
            className="mt-4 flex w-full items-start gap-2.5 rounded-sm border border-crimson-700/40 bg-crimson-100/60 p-3 text-left text-xs text-parchment-950"
          >
            <Icon name="warning" size={16} className="mt-0.5 shrink-0 text-crimson-700" />
            <p>
              <strong>Nominal sudah fix dari sistem</strong> — jangan ubah nominal{" "}
              <strong>{formatIDR(total)}</strong> saat transfer agar pembayaran otomatis terbaca oleh{" "}
              {payment.provider}.
            </p>
          </div>
        </div>

        {/* Download QR + GoPay Merchant waiting status + backup proof button */}
        <div className="border-t-2 border-dashed border-parchment-500 bg-parchment-100/80 px-6 py-4 space-y-3">
          <Button type="button" variant="royal" fullWidth loading={downloading} onClick={handleDownloadQr}>
            <Icon name="download" size={18} /> Unduh Kode QR
          </Button>

          {downloadNote && (
            <p role="status" className="text-center text-xs font-medium text-forest-700">
              {downloadNote}
            </p>
          )}

          <p className="flex items-center justify-center gap-2 text-xs text-parchment-700">
            <Icon name="spinner" size={14} className="motion-safe:animate-spin text-crimson-700" />
            Menunggu pembayaran otomatis via {payment.provider}…
          </p>

          <button
            type="button"
            aria-expanded={showProofPanel}
            aria-controls="payment-proof-panel"
            onClick={() => setShowProofPanel((prev) => !prev)}
            className="w-full cursor-pointer rounded-sm border border-crimson-700/35 bg-parchment-50 px-4 py-2.5 text-center font-serif text-sm font-semibold text-crimson-800 transition-colors hover:border-crimson-700 hover:bg-crimson-700/10"
          >
            Sudah bayar, tapi belum masuk? Kirim bukti
          </button>

          {showProofPanel && (
            <div
              id="payment-proof-panel"
              className="rounded-sm border border-parchment-400 bg-parchment-50 p-4 text-left"
            >
              {proofSent ? (
                <div role="status" className="space-y-3 text-sm text-forest-700">
                  <div className="flex items-start gap-2">
                    <Icon name="check" size={18} className="mt-0.5 shrink-0" />
                    <p>
                      Bukti <strong>{proofFile?.name}</strong> dicatat (simulasi). Panitia akan mengecek mutasi{" "}
                      {payment.provider} untuk nominal <strong>{formatIDR(total)}</strong> dan mengirim tiket ke
                      WhatsApp kamu.
                    </p>
                  </div>
                  <a
                    href={whatsappBackupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-forest-500/40 bg-forest-500/10 px-3 py-2 font-label text-sm font-bold text-forest-700 transition-colors hover:bg-forest-500/20"
                  >
                    <Icon name="whatsapp" size={16} /> Kirim Juga via WhatsApp Panitia
                  </a>
                </div>
              ) : (
                <form onSubmit={handleProofSubmit} className="space-y-3">
                  <div>
                    <label htmlFor="payment-proof-file" className="block font-label text-xs font-bold text-parchment-900">
                      Unggah Screenshot Bukti Transfer *
                    </label>
                    <input
                      id="payment-proof-file"
                      type="file"
                      accept="image/*"
                      onChange={handleProofFileChange}
                      className="mt-1.5 block w-full cursor-pointer text-xs text-parchment-800 file:mr-3 file:cursor-pointer file:rounded-xs file:border file:border-parchment-500 file:bg-parchment-200 file:px-3 file:py-1.5 file:font-label file:text-xs file:font-bold file:text-parchment-950 hover:file:bg-parchment-300"
                    />
                    {proofFile && (
                      <p className="mt-1 text-xs text-forest-700">Terpilih: {proofFile.name}</p>
                    )}
                    {proofError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-crimson-700">
                        {proofError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="payment-proof-note" className="block font-label text-xs font-bold text-parchment-900">
                      Catatan (opsional)
                    </label>
                    <input
                      id="payment-proof-note"
                      type="text"
                      placeholder="Contoh: bayar lewat GoPay jam 10.15"
                      value={proofNote}
                      onChange={(e) => setProofNote(e.target.value)}
                      className="input-quill mt-1 h-10 text-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button type="submit" variant="gold" fullWidth className="py-2 text-sm">
                      Kirim Bukti
                    </Button>
                    <a
                      href={whatsappBackupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm border border-parchment-500 px-3 py-2 font-label text-xs font-bold text-parchment-800 transition-colors hover:bg-parchment-200"
                    >
                      <Icon name="whatsapp" size={15} /> Chat WA
                    </a>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle footer-free back link & partner mark */}
      <div className="flex w-full items-center justify-between px-1 text-sm text-parchment-300">
        <Link href="/photobooth/order" className="inline-flex items-center gap-1 hover:text-gold-300 transition-colors">
          <Icon name="chevronLeft" size={16} /> Kembali ubah data
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs text-parchment-400">Partner</span>
          <Image src={art.pixl.src} width={art.pixl.w} height={art.pixl.h} alt={site.sponsor.name} className="h-5 w-auto opacity-90" />
        </div>
      </div>
    </div>
  );
}
