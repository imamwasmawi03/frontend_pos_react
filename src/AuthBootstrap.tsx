import { useEffect, type ReactNode } from "react";
import { useDispatch } from "react-redux";
import { setCredentials, setInitialized, type User } from "./features/auth/authSlice";
import { apiKeyHeaders } from "./utils/ApiKey";
import { clearSessionHint, hasSessionHint, markSessionHint } from "./utils/sessionHint";

/**
 * Hasil percobaan memulihkan sesi:
 * - `authenticated` — cookie refresh masih valid, sesi siap dipakai.
 * - `anonymous` — tidak ada cookie / cookie ditolak server (401/403).
 * - `offline` — server tidak terjangkau atau error 5xx; jejak sesi
 *   dipertahankan agar percobaan berikutnya masih bisa memulihkan sesi.
 */
type RestoreResult =
  | { status: "authenticated"; token: string; user: User }
  | { status: "anonymous" }
  | { status: "offline" };

// satu promise saja: backend merotasi refresh token, jangan dipanggil dua kali
let restorePromise: Promise<RestoreResult> | null = null;

async function fetchSession(): Promise<RestoreResult> {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/refresh-token`, {
      method: "POST",
      credentials: "include",
      headers: apiKeyHeaders(),
    });

    if (!res.ok) {
      // 401/403 = cookie memang tidak ada atau sudah tidak berlaku.
      // Status lain (5xx) = masalah server, jangan hapus jejak sesi.
      return res.status === 401 || res.status === 403
        ? { status: "anonymous" }
        : { status: "offline" };
    }

    const body = (await res.json()) as { token?: string; user?: User } | null;
    if (body?.token && body.user) {
      return { status: "authenticated", token: body.token, user: body.user };
    }
    return { status: "anonymous" };
  } catch {
    return { status: "offline" };
  }
}

function restoreSession(): Promise<RestoreResult> {
  // Tanpa jejak sesi di browser, cookie refresh_token pasti tidak ada.
  // Lewati request supaya tidak muncul 401 di console setiap halaman dibuka.
  if (!hasSessionHint()) return Promise.resolve({ status: "anonymous" });

  restorePromise ??= fetchSession();
  return restorePromise;
}

export default function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();

  useEffect(() => {
    restoreSession().then((result) => {
      if (result.status === "authenticated") {
        markSessionHint();
        dispatch(setCredentials({ token: result.token, user: result.user }));
        return;
      }

      // Hanya hapus jejak bila server menolak. Saat offline, biarkan
      // penanda tetap ada agar reload berikutnya masih mencoba memulihkan.
      if (result.status === "anonymous") clearSessionHint();
      dispatch(setInitialized());
    });
  }, [dispatch]);

  return children;
}
