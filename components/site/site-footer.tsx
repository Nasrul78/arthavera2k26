import Image from "next/image";
import { art, site } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-parchment-300/60 bg-crimson-900">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 text-center sm:flex-row sm:justify-between sm:text-left sm:px-6">
        <div className="flex items-center gap-3">
          <Image src={art.logo.src} width={art.logo.w} height={art.logo.h} alt="" className="h-12 w-auto opacity-90" />
          <div className="leading-tight">
            <p className="font-label text-lg font-bold text-parchment-100">{site.name} {site.edition}</p>
            <p className="text-sm text-parchment-300">{site.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-parchment-300">Official Photobooth Partner</span>
          <Image src={art.pixl.src} width={art.pixl.w} height={art.pixl.h} alt={site.sponsor.name} className="h-8 w-auto" />
        </div>
        <div className="text-sm text-parchment-300 sm:text-right">
          <p>{site.dateLabel}</p>
          <p>{site.location}</p>
        </div>
      </div>
    </footer>
  );
}
