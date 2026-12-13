import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Plain content panel. Keep ornament out of here — decoration belongs to page art. */
export function SectionCard({
  title, eyebrow, children, className,
}: { title?: ReactNode; eyebrow?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border-4 border-parchment-300 bg-crimson-600 p-5 shadow-[0_10px_30px_-10px_#300e13] sm:p-8", className)}>
      {(eyebrow || title) && (
        <header className="mb-5">
          {eyebrow && <p className="font-label text-sm tracking-wider text-gold-200">{eyebrow}</p>}
          {title && <h2 className="text-xl text-parchment-50 sm:text-2xl">{title}</h2>}
        </header>
      )}
      {children}
    </section>
  );
}
