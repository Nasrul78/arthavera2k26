"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading-screen";
import {
  ADMIN_TOKEN_STORAGE_KEY,
  readStoredAdminToken,
  usePhotoboothAdminAccess,
} from "@/lib/photobooth/use-admin-access";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";

export { ADMIN_TOKEN_STORAGE_KEY, readStoredAdminToken };

export function OrderAccessGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hydrated, isOpen } = usePhotoboothOrderSchedule();
  const { checked: adminChecked, authorized: isAdminAuthorized } =
    usePhotoboothAdminAccess(hydrated && !isOpen);

  useEffect(() => {
    if (hydrated && !isOpen && adminChecked && !isAdminAuthorized) {
      router.replace("/photobooth/countdown");
    }
  }, [hydrated, isOpen, adminChecked, isAdminAuthorized, router]);

  if (!hydrated || (!isOpen && (!adminChecked || !isAdminAuthorized))) {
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
