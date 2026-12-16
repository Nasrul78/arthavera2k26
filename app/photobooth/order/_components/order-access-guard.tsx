"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { usePhotoboothOrderSchedule } from "@/lib/photobooth/use-order-schedule";

export const ADMIN_TOKEN_STORAGE_KEY = "arthavera:photobooth-admin-token";

export function readStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown; expiresAt?: unknown };
    if (
      typeof parsed.token === "string" &&
      typeof parsed.expiresAt === "number" &&
      Date.now() < parsed.expiresAt
    ) {
      return parsed.token;
    }
    localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function OrderAccessGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, isOpen } = usePhotoboothOrderSchedule();

  const urlAdminSecret =
    searchParams.get("admin_secret") ??
    searchParams.get("secret") ??
    searchParams.get("admin");
  const guardFlag = searchParams.get("guard");

  const wantsLogout =
    guardFlag === "1" ||
    urlAdminSecret === "0" ||
    urlAdminSecret === "false";

  const checkKey = `${urlAdminSecret ?? ""}|${guardFlag ?? ""}`;
  const [adminState, setAdminState] = useState<{
    key: string;
    authorized: boolean;
  } | null>(null);

  const adminChecked = wantsLogout || adminState?.key === checkKey;
  const isAdminAuthorized =
    !wantsLogout && Boolean(adminChecked && adminState?.authorized);

  useEffect(() => {
    if (!hydrated || isOpen) return;

    let cancelled = false;

    if (wantsLogout) {
      try {
        localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const params = new URLSearchParams();
    if (urlAdminSecret !== null) params.set("admin_secret", urlAdminSecret);

    const storedToken = readStoredAdminToken();
    const headers: Record<string, string> = {};
    if (storedToken) {
      headers["x-admin-token"] = storedToken;
    }

    const query = params.toString();
    fetch(`/api/photobooth/admin${query ? `?${query}` : ""}`, {
      cache: "no-store",
      headers,
    })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setAdminState({ key: checkKey, authorized: false });
          return;
        }
        const data = (await res.json()) as {
          authorized?: boolean;
          token?: string;
          expiresAt?: number;
        };
        if (!cancelled) {
          if (data.authorized && data.token && data.expiresAt) {
            try {
              localStorage.setItem(
                ADMIN_TOKEN_STORAGE_KEY,
                JSON.stringify({ token: data.token, expiresAt: data.expiresAt }),
              );
            } catch {
              // Ignore storage errors
            }
          } else if (!data.authorized) {
            try {
              localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
            } catch {
              // Ignore storage errors
            }
          }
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
  }, [hydrated, isOpen, wantsLogout, checkKey, urlAdminSecret]);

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
