import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Plain content panel. Keep ornament out of here — decoration belongs to page art. */
export function SectionCard({
  title, eyebrow, children, className,
}: { title?: ReactNode; eyebrow?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-md border border-gold-700/50 bg-crimson-900/70 p-5 shadow-parchment sm:p-7", className)}>
      {(eyebrow || title) && (
        <header className="mb-5">
          {eyebrow && <p className="font-label text-sm tracking-wider text-gold-300">{eyebrow}</p>}
          {title && <h2 className="text-xl text-parchment-50 sm:text-2xl">{title}</h2>}
        </header>
      )}
      {children}
    </section>
  );
}
