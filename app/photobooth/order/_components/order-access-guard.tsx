"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";

export function OrderAccessGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, isOpen } = usePhotoboothOrderSchedule();

  const urlAdminSecret =
    searchParams.get("admin_secret") ??
    searchParams.get("secret") ??
    searchParams.get("admin");
  const guardFlag = searchParams.get("guard");

  const checkKey = `${urlAdminSecret ?? ""}|${guardFlag ?? ""}`;
  const [adminState, setAdminState] = useState<{
    key: string;
    authorized: boolean;
  } | null>(null);

  const adminChecked = adminState?.key === checkKey;
  const isAdminAuthorized = Boolean(adminChecked && adminState?.authorized);

  useEffect(() => {
    if (!hydrated || isOpen) return;

    let cancelled = false;
    const params = new URLSearchParams();
    if (urlAdminSecret !== null) params.set("admin_secret", urlAdminSecret);
    if (guardFlag !== null) params.set("guard", guardFlag);

    const query = params.toString();
    fetch(`/api/photobooth/admin${query ? `?${query}` : ""}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setAdminState({ key: checkKey, authorized: false });
          return;
        }
        const data = (await res.json()) as { authorized?: boolean };
        if (!cancelled) {
          setAdminState({
            key: checkKey,
            authorized: Boolean(data.authorized),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdminState({ key: checkKey, authorized: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, isOpen, checkKey, urlAdminSecret, guardFlag]);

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
