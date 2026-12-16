import { Suspense } from "react";
import type { Metadata } from "next";
import { site } from "@/config/site";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { TicketView } from "./_components/ticket-view";

export const metadata: Metadata = {
  title: "Tiket Antrean Photobooth",
  description: `Tiket dan nomor antrean photobooth ${site.name} ${site.edition}.`,
  alternates: { canonical: "/photobooth/ticket" },
  robots: { index: false, follow: false },
};

export default function PhotoboothTicketPage() {
  return (
    <main className="mx-auto flex h-[calc(100dvh-4rem-1px)] w-full max-w-xl flex-col items-center justify-center overflow-y-auto px-4 py-3 sm:h-[calc(100dvh-5rem-1px)] sm:px-6">
      <Suspense
        fallback={
          <LoadingScreen
            fullScreen={false}
            className="min-h-0 py-8"
            label="Memeriksa status pembayaran..."
          />
        }
      >
        <TicketView />
      </Suspense>
    </main>
  );
}
