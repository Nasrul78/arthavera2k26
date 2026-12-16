"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

const HIDE_FOOTER_PREFIXES = [
  "/photobooth/countdown",
  "/photobooth/payment",
  "/photobooth/ticket",
];

/** Hides the global footer on focused flow pages while keeping SiteFooter a Server Component. */
export function SiteFooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname && HIDE_FOOTER_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }
  return <>{children}</>;
}
