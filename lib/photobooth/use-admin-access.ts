"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export const ADMIN_TOKEN_STORAGE_KEY = "arthavera:photobooth-admin-token";
export const ADMIN_TOKEN_COOKIE_NAME = "arthavera_admin_token";
const WINDOW_NAME_PREFIX = "__ARTHAVERA_ADMIN__:";

type StoredAdminRecord = {
  token: string;
  expiresAt: number;
};

function parseValidRecord(raw: string | null | undefined): StoredAdminRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      token?: unknown;
      expiresAt?: unknown;
    };
    if (
      typeof parsed.token === "string" &&
      parsed.token.length > 0 &&
      typeof parsed.expiresAt === "number" &&
      Number.isFinite(parsed.expiresAt) &&
      Date.now() < parsed.expiresAt
    ) {
      return { token: parsed.token, expiresAt: parsed.expiresAt };
    }
    return null;
  } catch {
    return null;
  }
}

function readCookieRecord(): StoredAdminRecord | null {
  if (typeof document === "undefined") return null;
  try {
    const prefix = `${ADMIN_TOKEN_COOKIE_NAME}=`;
    const parts = document.cookie.split(";");
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        const decoded = decodeURIComponent(trimmed.slice(prefix.length));
        return parseValidRecord(decoded);
      }
    }
  } catch {
    // Ignore cookie read errors
  }
  return null;
}

function readWindowNameRecord(): StoredAdminRecord | null {
  if (typeof window === "undefined") return null;
  try {
    if (typeof window.name === "string" && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      return parseValidRecord(window.name.slice(WINDOW_NAME_PREFIX.length));
    }
  } catch {
    // Ignore window.name read errors
  }
  return null;
}

export function readStoredAdminRecord(): StoredAdminRecord | null {
  if (typeof window === "undefined") return null;

  try {
    const fromLocal = parseValidRecord(
      window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY),
    );
    if (fromLocal) return fromLocal;
  } catch {
    // localStorage blocked or corrupted in browser profile
  }

  try {
    const fromSession = parseValidRecord(
      window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY),
    );
    if (fromSession) return fromSession;
  } catch {
    // sessionStorage blocked
  }

  const fromCookie = readCookieRecord();
  if (fromCookie) return fromCookie;

  const fromWindowName = readWindowNameRecord();
  if (fromWindowName) return fromWindowName;

  return null;
}

export function readStoredAdminToken(): string | null {
  return readStoredAdminRecord()?.token ?? null;
}

export function writeStoredAdminToken(token: string, expiresAt: number): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify({ token, expiresAt });

  try {
    window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, serialized);
  } catch {
    // Fallback to sessionStorage, cookie, and window.name below when localStorage throws
  }

  try {
    window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, serialized);
  } catch {
    // Ignore sessionStorage error
  }

  try {
    const maxAgeSec = Math.max(1, Math.floor((expiresAt - Date.now()) / 1000));
    document.cookie = `${ADMIN_TOKEN_COOKIE_NAME}=${encodeURIComponent(serialized)}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax`;
  } catch {
    // Ignore cookie error
  }

  try {
    window.name = `${WINDOW_NAME_PREFIX}${serialized}`;
  } catch {
    // Ignore window.name error
  }
}

export function clearStoredAdminToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    document.cookie = `${ADMIN_TOKEN_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // Ignore
  }
  try {
    if (typeof window.name === "string" && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      window.name = "";
    }
  } catch {
    // Ignore
  }
}

export type AdminAccessState = {
  checked: boolean;
  authorized: boolean;
};

export function usePhotoboothAdminAccess(enabled: boolean): AdminAccessState {
  const searchParams = useSearchParams();

  let liveParams: URLSearchParams | null = null;
  if (typeof window !== "undefined") {
    try {
      liveParams = new URLSearchParams(window.location.search);
    } catch {
      liveParams = null;
    }
  }

  const urlAdminSecret =
    searchParams.get("admin_secret") ??
    searchParams.get("secret") ??
    searchParams.get("admin") ??
    liveParams?.get("admin_secret") ??
    liveParams?.get("secret") ??
    liveParams?.get("admin") ??
    null;

  const guardFlag =
    searchParams.get("guard") ?? liveParams?.get("guard") ?? null;

  const wantsLogout =
    guardFlag === "1" || urlAdminSecret === "0" || urlAdminSecret === "false";

  const checkKey = `${urlAdminSecret ?? ""}|${guardFlag ?? ""}`;
  const [state, setState] = useState<{
    key: string;
    authorized: boolean;
  } | null>(null);

  const checked = wantsLogout || state?.key === checkKey;
  const authorized = !wantsLogout && Boolean(checked && state?.authorized);

  useEffect(() => {
    if (!enabled) return;

    if (wantsLogout) {
      clearStoredAdminToken();
      return;
    }

    let cancelled = false;
    const existingRecord = readStoredAdminRecord();
    const params = new URLSearchParams();

    if (urlAdminSecret !== null) {
      params.set("admin_secret", urlAdminSecret);
    } else if (existingRecord?.token) {
      params.set("admin_token", existingRecord.token);
    }

    const headers: Record<string, string> = {};
    if (existingRecord?.token) {
      headers["x-admin-token"] = existingRecord.token;
    }

    const query = params.toString();
    fetch(`/api/photobooth/admin${query ? `?${query}` : ""}`, {
      cache: "no-store",
      headers,
    })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setState({ key: checkKey, authorized: false });
          return;
        }
        const data = (await res.json()) as {
          authorized?: boolean;
          token?: string;
          expiresAt?: number;
          refreshed?: boolean;
        };
        if (cancelled) return;

        if (data.authorized && data.token && data.expiresAt) {
          const nextExpiresAt =
            data.refreshed || !existingRecord
              ? data.expiresAt
              : existingRecord.expiresAt;
          writeStoredAdminToken(data.token, nextExpiresAt);
        } else if (!data.authorized && urlAdminSecret === null) {
          clearStoredAdminToken();
        }

        setState({
          key: checkKey,
          authorized: Boolean(data.authorized),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ key: checkKey, authorized: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, wantsLogout, checkKey, urlAdminSecret]);

  return { checked, authorized };
}
