import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { art, site } from "@/config/site";
import { Icon, LoadingScreen } from "@/components/ui";
import { PhotoboothSteps } from "../_components/photobooth-steps";
import { OrderAccessGuard } from "./_components/order-access-guard";
import { OrderForm } from "./_components/order-form";

const pageTitle = "Official Photobooth";
const pageDescription = `Pesan sesi Official Photobooth ${site.name} ${site.edition} bersama ${site.sponsor.name}. ${photoboothConfig.event.dateLabel}, pukul ${photoboothConfig.event.hours} di ${photoboothConfig.event.location}.`;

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

export default function PhotoboothOrderPage() {
  const { event, package: pkg } = photoboothConfig;

  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <LoadingScreen
            fullScreen={false}
            label="Memeriksa jadwal pemesanan..."
          />
        </main>
      }
    >
      <OrderAccessGuard>
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-gold-700/40">
          <Image
            src={art.castle.src}
            width={art.castle.w}
            height={art.castle.h}
            alt=""
            className="pointer-events-none absolute -bottom-10 left-1/2 w-[46rem] max-w-none -translate-x-1/2 opacity-[0.07]"
          />
          <div className="relative mx-auto grid max-w-6xl items-end gap-8 px-4 pt-10 sm:px-6 md:grid-cols-[1fr_auto] md:pt-14">
            <div className="pb-10 md:pb-14">
              <p className="font-label text-gold-300">
                Official Photobooth {site.name} {site.edition}
              </p>
              <h1 className="mt-2 font-heading text-4xl leading-tight text-parchment-50 sm:text-5xl">
                Photobooth
              </h1>
              <p className="mt-3 max-w-xl text-lg text-parchment-300">
                Kenakan mahkota dan jubah kerajaan, lalu abadikan momen Pensi.
                Hasil cetak 4R langsung jadi di tempat, dan soft file diberikan
                setelah sesi foto selesai.
              </p>
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-parchment-100">
                {[
                  ["Tanggal", event.dateLabel],
                  ["Jam", event.hours],
                  ["Lokasi", event.location],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-parchment-400">{k}</dt>
                    <dd className="font-label text-lg">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="relative hidden h-72 w-[26rem] md:block">
              <Image
                src={art.queen.src}
                width={art.queen.w}
                height={art.queen.h}
                alt=""
                preload
                className="absolute bottom-0 left-0 h-72 w-auto"
              />
              <Image
                src={art.king.src}
                width={art.king.w}
                height={art.king.h}
                alt=""
                preload
                className="absolute bottom-0 right-0 h-72 w-auto"
              />
            </div>
          </div>
        </section>

        {/* Steps */}
        <PhotoboothSteps
          activeStep={0}
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6"
        />

        <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_22rem]">
          <OrderForm />

          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            {/* Ticket-style package summary */}
            <div className="relative overflow-hidden rounded-md bg-parchment text-parchment-950 shadow-parchment">
              <div className="flex items-start justify-between gap-4 p-6">
                <div>
                  <p className="font-label text-sm text-parchment-700">Paket</p>
                  <p className="font-heading text-xl">{pkg.name}</p>
                </div>
                <Image
                  src={art.crown.src}
                  width={art.crown.w}
                  height={art.crown.h}
                  alt=""
                  className="w-16"
                />
              </div>
              <ul className="flex flex-col gap-2 px-6 pb-6">
                {pkg.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2">
                    <Icon
                      name="check"
                      size={18}
                      className="mt-1 shrink-0 text-crimson-600"
                    />
                    {perk}
                  </li>
                ))}
              </ul>
              <div className="flex items-baseline justify-between border-t-2 border-dashed border-parchment-500 px-6 py-5">
                <span className="font-label text-parchment-700">
                  Harga / sesi
                </span>
                <span className="font-label text-3xl font-bold text-crimson-700">
                  {formatIDR(pkg.price)}
                </span>
              </div>
            </div>
            <p className="text-sm text-parchment-400">
              Tanpa booking jam. Kami melayani antrean sesuai urutan pemesanan
              tiket photobooth. Tiket beserta nomer antrean didapatkan setelah
              pembayaran.
            </p>
            <div className="flex items-center justify-between gap-4 rounded-md border border-gold-700/40 bg-crimson-900/45 px-4 py-3">
              <span className="font-label text-sm text-parchment-300">
                Partner resmi
              </span>
              <Image
                src={art.pixl.src}
                width={art.pixl.w}
                height={art.pixl.h}
                alt={site.sponsor.name}
                className="h-7 w-auto"
              />
            </div>
          </aside>
        </div>
      </main>
    </OrderAccessGuard>
    </Suspense>
  );
}
