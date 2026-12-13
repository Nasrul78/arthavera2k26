import type { Metadata } from "next";
import Image from "next/image";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { art, site } from "@/config/site";
import { Icon } from "@/components/ui";
import { OrderForm } from "./_components/order-form";

const pageTitle = "Official Photobooth";
const pageDescription = `Pesan sesi ${site.name} ${site.edition} – Official Photobooth bersama ${site.sponsor.name}. ${photoboothConfig.event.dateLabel}, ${photoboothConfig.event.hours} di ${photoboothConfig.event.location}.`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: "/photobooth/order" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/photobooth/order",
    title: `${pageTitle} | ${site.name} ${site.edition}`,
    description: pageDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | ${site.name} ${site.edition}`,
    description: pageDescription,
  },
};

const steps = ["Isi data diri", "Bayar via QRIS", "Ambil antrean"];

export default function PhotoboothOrderPage() {
  const { event, package: pkg } = photoboothConfig;

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="relative mx-auto grid max-w-5xl items-end gap-6 px-4 pt-10 sm:px-6 md:grid-cols-[1fr_18rem] md:pt-12">
          <div className="pb-8 md:pb-12">
            <p className="font-label text-lg text-gold-200">{site.name} {site.edition} – Official Photobooth</p>
            <h1 className="mt-1 font-display text-5xl leading-none text-parchment-50 drop-shadow-[0_3px_0_#571408] sm:text-6xl">
              Photobooth
            </h1>
            <p className="mt-4 max-w-lg text-lg text-parchment-100">
              Datang dengan teman sekelas, pakai mahkota &amp; jubah, dan bawa pulang foto cetak bertema kerajaan.
            </p>
            <dl className="mt-6 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Tanggal", event.dateLabel],
                ["Jam", event.hours],
                ["Lokasi", event.location],
              ].map(([k, v]) => (
                <div key={k} className="rounded-sm border-2 border-parchment-300/70 bg-crimson-700/60 px-3 py-2">
                  <dt className="text-sm text-parchment-200">{k}</dt>
                  <dd className="font-label leading-snug text-parchment-50">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative hidden h-64 md:block">
            <Image src={art.queen.src} width={art.queen.w} height={art.queen.h} alt="" preload className="absolute bottom-0 left-0 h-60 w-auto" />
            <Image src={art.king.src} width={art.king.w} height={art.king.h} alt="" preload className="absolute bottom-0 right-0 h-64 w-auto" />
          </div>
        </div>
      </section>

      {/* Sponsor strip */}
      <section className="border-y-2 border-parchment-300/60 bg-crimson-900">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 px-4 py-4 text-center sm:flex-row sm:gap-5 sm:px-6">
          <span className="font-label text-parchment-200">Photobooth ini didukung oleh</span>
          <Image src={art.pixl.src} width={art.pixl.w} height={art.pixl.h} alt={site.sponsor.name} className="h-10 w-auto" />
        </div>
      </section>

      {/* Steps */}
      <ol className="mx-auto grid max-w-5xl grid-cols-3 gap-2 px-4 pt-8 sm:gap-4 sm:px-6">
        {steps.map((step, i) => {
          const active = i === 0;
          return (
            <li
              key={step}
              className={`flex flex-col items-center justify-center gap-2 rounded-sm border-2 px-2 py-3 text-center sm:flex-row sm:gap-3 ${active ? "border-gold-200 bg-crimson-600" : "border-parchment-300/40 bg-crimson-700/50 text-parchment-200"}`}
            >
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-full font-sans text-base font-bold leading-none ${active ? "bg-gold-200 text-crimson-800" : "bg-crimson-500 text-parchment-50"}`}>
                {i + 1}
              </span>
              <span className="font-label text-sm leading-tight sm:text-base">{step}</span>
            </li>
          );
        })}
      </ol>

      <div className="mx-auto grid max-w-5xl items-start gap-6 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <OrderForm />

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          {/* Ticket-style package summary */}
          <div className="overflow-hidden rounded-lg border-4 border-parchment-300 bg-parchment-50 text-parchment-950">
            <div className="flex items-start justify-between gap-4 p-5">
              <div>
                <p className="font-label text-sm text-crimson-600">Paket</p>
                <p className="font-heading text-xl">{pkg.name}</p>
              </div>
              <Image src={art.crown.src} width={art.crown.w} height={art.crown.h} alt="" className="w-14" />
            </div>
            <ul className="flex flex-col gap-2 px-5 pb-5">
              {pkg.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2">
                  <Icon name="check" size={18} className="mt-1 shrink-0 text-crimson-500" />
                  {perk}
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t-2 border-dashed border-parchment-400 bg-parchment-100 px-5 py-4">
              <span className="font-label text-parchment-800">Harga / sesi</span>
              <span className="font-label text-2xl font-bold text-crimson-600">{formatIDR(pkg.price)}</span>
            </div>
          </div>
          <p className="text-sm text-parchment-100">
            Tanpa jadwal — antrean dilayani sesuai urutan kedatangan. Nomor antrean dikirim via WhatsApp setelah pembayaran.
          </p>
        </aside>
      </div>
    </main>
  );
}
