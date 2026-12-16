"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";

export function OrderAccessGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hydrated, isOpen } = usePhotoboothOrderSchedule();

  useEffect(() => {
    if (hydrated && !isOpen) {
      router.replace("/photobooth/countdown");
    }
  }, [hydrated, isOpen, router]);

  if (!hydrated || !isOpen) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <LoadingScreen
          fullScreen={false}
          label="Memeriksa jadwal pemesanan..."
        />
      </main>
    );
  }

  return <>{children}</>;
}
