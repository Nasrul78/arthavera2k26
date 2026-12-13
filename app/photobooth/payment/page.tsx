import type { Metadata } from "next";
import { site } from "@/config/site";
import { PhotoboothSteps } from "../_components/photobooth-steps";
import { QrisCard } from "./_components/qris-card";

export const metadata: Metadata = {
  title: "Pembayaran QRIS - Photobooth",
  description: `Selesaikan pembayaran QRIS photobooth ${site.name} ${site.edition}.`,
  alternates: { canonical: "/photobooth/payment" },
  robots: { index: false, follow: false },
};

export default function PhotoboothPaymentPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <PhotoboothSteps activeStep={1} className="w-full max-w-2xl" />
      <QrisCard />
    </main>
  );
}
