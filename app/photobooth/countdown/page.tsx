import { Suspense } from "react";
import type { Metadata } from "next";
import { photoboothConfig } from "@/config/photobooth";
import { site } from "@/config/site";
import { LoadingScreen } from "@/components/ui";
import { CountdownView } from "./_components/countdown-view";

export const metadata: Metadata = {
  title: "Hitung Mundur Pemesanan Photobooth",
  description: `Pemesanan tiket Official Photobooth ${site.name} ${site.edition} dibuka pada ${photoboothConfig.orderSchedule.opensAtFullLabel}.`,
  robots: { index: false, follow: true },
};

export default function PhotoboothCountdownPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
      <Suspense
        fallback={
          <LoadingScreen
            fullScreen={false}
            label="Memuat hitung mundur..."
          />
        }
      >
        <CountdownView />
      </Suspense>
    </main>
  );
}
