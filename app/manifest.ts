import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { palette } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} ${site.edition} — ${site.tagline}`,
    short_name: `${site.name} ${site.edition}`,
    description: `${site.subtitle} · ${site.dateLabel} di ${site.location}.`,
    start_url: "/",
    display: "standalone",
    background_color: palette.crimson[950],
    theme_color: palette.crimson[950],
    lang: "id",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
