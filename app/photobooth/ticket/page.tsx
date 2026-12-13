import type { Metadata } from "next";
import { site } from "@/config/site";
import { TicketView } from "./_components/ticket-view";

export const metadata: Metadata = {
  title: "Tiket Antrean - Photobooth",
  description: `Tiket dan nomor antrean photobooth ${site.name} ${site.edition}.`,
  alternates: { canonical: "/photobooth/ticket" },
  robots: { index: false, follow: false },
};

export default function PhotoboothTicketPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
      <TicketView />
    </main>
  );
}
