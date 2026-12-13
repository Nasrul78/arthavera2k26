/** Global event info — shown in header, footer and home page. Edit here only. */
export const site = {
  name: "Arthavera",
  edition: "2K26",
  tagline: "Take the Throne, Make it Known!",
  subtitle: "Pentas Seni 2026 SMKN 2 Buduran",
  dateLabel: "22 Desember 2026",
  location: "SMKN 2 Buduran, Sidoarjo",
  nav: [
    { href: "/", label: "Beranda" },
    { href: "/photobooth/order", label: "Photobooth" },
  ],
  sponsor: { name: "Pixl Moment", role: "Official Photobooth Partner" },
  performances: [
    "Banjari", "Tari", "Mas Mbak Smenda", "Flashmob", "Pencak Organisasi", "Cheerleader",
    "Dance Siswa", "Paskib", "Literasi", "Solo Vocal", "Solo Dance", "Supporter Smenda",
    "Band Siswa", "Band Guru", "Guest Star Band", "Guest Star DJ",
  ],
} as const;

/** Optimised decoration assets (trimmed + resized WebP in /public/images/web). */
export const art = {
  logo: { src: "/images/web/logo.webp", w: 900, h: 836 },
  mascot: { src: "/images/web/mascot.webp", w: 850, h: 900 },
  king: { src: "/images/web/king.webp", w: 679, h: 900 },
  queen: { src: "/images/web/queen.webp", w: 648, h: 900 },
  castle: { src: "/images/web/castle.webp", w: 800, h: 700 },
  crown: { src: "/images/web/crown.webp", w: 500, h: 336 },
  star: { src: "/images/web/star.webp", w: 260, h: 300 },
  sword: { src: "/images/web/sword.webp", w: 114, h: 500 },
  map: { src: "/images/web/map.webp", w: 900, h: 590 },
  pixl: { src: "/images/web/pixl-logo.webp", w: 600, h: 250 },
  watch: { src: "/images/web/watch.webp", w: 344, h: 500 },
} as const;
