// Sesi klien diturunkan dari access token yang disimpan **di memori** (Redux).
//
// Sejak backend memakai cookie `auth_token` HttpOnly (anti-XSS), token tidak
// bisa lagi dibaca lewat `document.cookie`. Karena itu `getSession` tidak lagi
// membaca cookie; gunakan `buildSession(token)` bersama data user dari Redux.

export interface Session {
  userId: number;
  email: string;
  role: string;
  exp: number; // detik (unix time)
}

interface JwtPayload {
  user_id?: unknown;
  id?: unknown;
  sub?: unknown;
  email?: unknown;
  role?: unknown;
  exp?: unknown;
}

/** Decode payload JWT tanpa verifikasi (verifikasi tetap tugas backend). */
function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Bangun sesi dari access token (in-memory).
 * `fallback` dipakai bila klaim JWT tidak lengkap (mis. payload dari server).
 */
export function buildSession(
  token: string | null | undefined,
  fallback?: { id?: string | number; email?: string; role?: string } | null
): Session | null {
  if (!token) return null;

  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  const exp = Number(payload.exp ?? 0);
  // Token kedaluwarsa -> anggap tidak ada sesi.
  if (Number.isFinite(exp) && exp > 0 && exp * 1000 <= Date.now()) return null;

  const rawId = payload.user_id ?? payload.id ?? payload.sub ?? fallback?.id;
  const userId = Number(rawId);
  if (!Number.isInteger(userId) || userId < 1) return null;

  return {
    userId,
    email: String(payload.email ?? fallback?.email ?? ""),
    role: String(payload.role ?? fallback?.role ?? ""),
    exp: Number.isFinite(exp) ? exp : 0,
  };
}

/** Sisa umur token dalam milidetik (0 bila tidak diketahui/kedaluwarsa). */
export function sessionRemainingMs(session: Session | null): number {
  if (!session?.exp) return 0;
  return session.exp * 1000 - Date.now();
}