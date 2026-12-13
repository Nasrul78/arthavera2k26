import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import "./globals.css";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteFooterGate } from "@/components/site/site-footer-gate";
import { site } from "@/config/site";
import { palette } from "@/lib/theme";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

const defaultTitle = `${site.name} ${site.edition} — ${site.tagline}`;
const defaultDescription = `${site.subtitle} · ${site.dateLabel} di ${site.location}. ${site.tagline}`;

export const viewport: Viewport = {
  themeColor: palette.crimson[950],
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s | ${site.name} ${site.edition}`,
  },
  description: defaultDescription,
  applicationName: `${site.name} ${site.edition}`,
  keywords: [
    "Arthavera",
    "Arthavera 2K26",
    "Pentas Seni 2026",
    "SMKN 2 Buduran",
    "Official Photobooth",
    "Pixl Moment",
    "Medieval",
    "Narnia",
  ],
  authors: [{ name: `Panitia ${site.name} ${site.edition} — SMKN 2 Buduran` }],
  creator: `Panitia ${site.name} ${site.edition}`,
  publisher: "SMKN 2 Buduran",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: `${site.name} ${site.edition}`,
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: `${site.name} ${site.edition}`,
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        {children}
        <SiteFooterGate>
          <SiteFooter />
        </SiteFooterGate>
      </body>
    </html>
  );
}
