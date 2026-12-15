import Image from "next/image";
import { art, site } from "@/config/site";
import { Icon } from "@/components/ui/icon";

function SocialLink({
  platform,
  handle,
  href,
  label,
}: {
  platform: "instagram" | "tiktok";
  handle: string;
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm text-parchment-300 transition-colors hover:text-gold-300 hover:underline underline-offset-4"
    >
      <Icon name={platform} size={15} className="shrink-0 text-gold-300" />
      <span>{handle}</span>
    </a>
  );
}

const allSocials = [...site.socials.event, ...site.socials.sponsor];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-gold-700/40 bg-castle-night">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 py-10 text-center sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:text-left">
        {/* Left: Event brand & info */}
        <div className="flex items-center justify-center gap-3 lg:justify-self-start">
          <Image src={art.logo.src} width={art.logo.w} height={art.logo.h} alt="" className="h-12 w-auto shrink-0 opacity-90" />
          <div className="leading-tight text-left">
            <p className="font-label text-lg font-bold text-parchment-100">
              {site.name} {site.edition}
            </p>
            <p className="text-sm text-parchment-400">{site.subtitle}</p>
            <p className="text-xs text-parchment-400">
              {site.dateLabel} · {site.location}
            </p>
          </div>
        </div>

        {/* Center: Official Photobooth Partner text & logo */}
        <div className="flex flex-col items-center gap-1.5 text-center lg:justify-self-center">
          <span className="text-sm text-parchment-400">{site.sponsor.role}</span>
          <Image
            src={art.pixl.src}
            width={art.pixl.w}
            height={art.pixl.h}
            alt={site.sponsor.name}
            className="h-8 w-auto"
          />
        </div>

        {/* Right: Social media links inline */}
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 lg:flex-nowrap lg:justify-end lg:justify-self-end">
          {allSocials.map((s) => (
            <SocialLink key={s.href} {...s} />
          ))}
        </div>
      </div>
    </footer>
  );
}
