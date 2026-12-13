import Image from "next/image";
import { art } from "@/config/site";
import { cn } from "@/lib/utils";

export type LoadingScreenProps = {
  label?: string;
  fullScreen?: boolean;
  className?: string;
};

export function LoadingScreen({ label = "Memuat...", fullScreen = true, className }: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-4 px-6 text-center",
        fullScreen ? "min-h-dvh w-full" : "min-h-80 w-full py-16",
        className,
      )}
    >
      <Image src={art.logo.src} width={art.logo.w} height={art.logo.h} alt="" className="h-28 w-auto motion-safe:animate-pulse" />
      <div className="h-1 w-40 overflow-hidden rounded-full bg-crimson-800">
        <div className="h-full w-1/3 rounded-full bg-gold-400 motion-safe:animate-[loading-bar_1.1s_ease-in-out_infinite]" />
      </div>
      <p className="font-label text-parchment-300">{label}</p>
    </div>
  );
}
