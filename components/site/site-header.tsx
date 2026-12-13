import Image from "next/image";
import Link from "next/link";
import { art, site } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-parchment-300/60 bg-crimson-600/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label={`${site.name} ${site.edition} — Beranda`}>
          <Image src={art.logo.src} width={art.logo.w} height={art.logo.h} alt="" preload className="h-11 w-auto sm:h-14" />
          <span className="hidden leading-tight sm:block">
            <span className="block font-label text-lg font-bold text-parchment-50">{site.name} {site.edition}</span>
            <span className="block text-sm text-parchment-200">{site.subtitle}</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-sm px-3 py-2 font-label text-base text-parchment-200 transition-colors hover:bg-crimson-500 hover:text-parchment-50"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
