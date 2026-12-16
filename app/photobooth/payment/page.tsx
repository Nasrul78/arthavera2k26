import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { site } from "@/config/site";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { QrisCard } from "./_components/qris-card";

export const metadata: Metadata = {
  title: "Pembayaran QRIS Photobooth",
  description: `Selesaikan pembayaran QRIS photobooth ${site.name} ${site.edition}.`,
  alternates: { canonical: "/photobooth/payment" },
  robots: { index: false, follow: false },
};

async function QrisCardWithEnv() {
  await connection();
  const qrisStaticPayload = process.env.QRIS_STATIC_PAYLOAD?.trim() || null;
  const merchantName = process.env.QRIS_MERCHANT_NAME?.trim() || null;
  const nmid = process.env.QRIS_NMID?.trim() || null;
  const supportWhatsapp = process.env.SUPPORT_WHATSAPP?.trim() || null;
  return (
    <QrisCard
      qrisStaticPayload={qrisStaticPayload}
      merchantName={merchantName}
      nmid={nmid}
      supportWhatsapp={supportWhatsapp}
    />
  );
}

export default function PhotoboothPaymentPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <LoadingScreen
            fullScreen={false}
            className="flex-1"
            label="Memeriksa data pemesan..."
          />
        }
      >
        <QrisCardWithEnv />
      </Suspense>
    </main>
  );
}
