import type { Metadata } from "next";
import Image from "next/image";
import { art, site } from "@/config/site";
import { Icon } from "@/components/ui/icon";
import { HomePhotoboothCountdownBanner } from "@/components/photobooth/home-countdown-banner";
import { HomePhotoboothOrderCta } from "@/components/photobooth/home-order-cta";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <main className="flex-1">
      {/* Photobooth ticket opening countdown */}
      <HomePhotoboothCountdownBanner />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-gold-700/40">
        <Image
          src={art.castle.src}
          width={art.castle.w}
          height={art.castle.h}
          alt=""
          className="pointer-events-none absolute -bottom-16 left-1/2 w-[60rem] max-w-none -translate-x-1/2 opacity-[0.08]"
        />
        <Image
          src={art.queen.src}
          width={art.queen.w}
          height={art.queen.h}
          alt=""
          className="pointer-events-none absolute bottom-0 left-[max(0px,calc(50%-34rem))] hidden h-[24rem] w-auto lg:block"
        />
        <Image
          src={art.king.src}
          width={art.king.w}
          height={art.king.h}
          alt=""
          className="pointer-events-none absolute bottom-0 right-[max(0px,calc(50%-34rem))] hidden h-[25rem] w-auto lg:block"
        />

        <div className="relative mx-auto flex max-w-xl flex-col items-center px-4 pb-14 pt-10 text-center sm:pt-12">
          <h1 className="sr-only">
            {site.name} {site.edition}
          </h1>
          <Image
            src={art.logo.src}
            width={art.logo.w}
            height={art.logo.h}
            alt={`Logo ${site.name}`}
            preload
            className="w-60 drop-shadow-[0_12px_24px_#1a0709] sm:w-72"
          />
          <p className="mt-3 font-script text-2xl text-parchment-100 sm:text-3xl">
            {site.tagline}
          </p>
          <p className="mt-4 font-label text-lg text-gold-300">
            {site.subtitle}
          </p>
          <p className="text-parchment-300">
            {site.dateLabel} · {site.location}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <HomePhotoboothOrderCta variant="gold" surface="crimson">
              Pesan Photobooth
            </HomePhotoboothOrderCta>
            <a
              href={site.juknisUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Lihat Juknis <Icon name="external" size={15} />
            </a>
          </div>
        </div>
      </section>

      {/* Pentas Seni line-up */}
      <section
        id="acara"
        className="border-b border-gold-700/40 bg-crimson-950/50"
      >
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6">
          <p className="font-label text-lg text-gold-300">
            Pentas Seni · {site.dateLabel}
          </p>
          <h2 className="text-3xl text-parchment-50 sm:text-4xl">
            Live Performance
          </h2>
          <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2">
            {site.performances.map((p) => (
              <li
                key={p}
                className="rounded-sm border border-crimson-700 bg-crimson-900/60 px-3 py-1.5 text-parchment-100"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Photobooth promo */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-6 rounded-md bg-parchment p-6 text-parchment-950 shadow-parchment sm:grid-cols-[1fr_auto] sm:p-10">
          <div>
            <p className="font-label text-crimson-700">
              Official Photobooth {site.name} {site.edition}
            </p>
            <h2 className="text-3xl">Photobooth Kerajaan</h2>
            <p className="mt-2 max-w-lg text-parchment-800">
              Pakai jubah dan mahkota bareng teman, lalu cetak fotonya langsung
              di tempat. Amankan antreanmu sekarang sebelum penuh.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm text-parchment-700">
                Bekerja sama dengan
              </span>
              <span className="rounded-sm border border-gold-700/50 bg-crimson-900 px-3 py-1.5">
                <Image
                  src={art.pixl.src}
                  width={art.pixl.w}
                  height={art.pixl.h}
                  alt={site.sponsor.name}
                  className="h-7 w-auto"
                />
              </span>
            </div>
            <HomePhotoboothOrderCta
              variant="royal"
              surface="parchment"
              className="mt-6"
            >
              Pesan Sekarang
            </HomePhotoboothOrderCta>
          </div>
          <Image
            src={art.mascot.src}
            width={art.mascot.w}
            height={art.mascot.h}
            alt="Maskot Arthavera"
            className="mx-auto w-44 sm:w-56"
          />
        </div>
      </section>
    </main>
  );
}
