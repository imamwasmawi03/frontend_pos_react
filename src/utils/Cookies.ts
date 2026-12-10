// Helper cookie tanpa dependensi tambahan.

export function setCookie(name: string, value: string, maxAgeSeconds: number) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    `${name}=${encodeURIComponent(value)}` +
    `; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}` +
    `; Path=/; SameSite=Strict${secure}`;
}

export function getCookie(name: string): string | null {
  const prefix = `${name}=`;
  for (const part of document.cookie.split("; ")) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

export function removeCookie(name: string) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Strict`;
}

// Hitung sisa umur JWT (detik) dari klaim `exp`. Jika gagal dibaca, pakai fallback.
export function getJwtMaxAge(token: string, fallbackSeconds = 3600): number {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    if (exp) return Math.max(0, exp - Math.floor(Date.now() / 1000));
  } catch {
    // Abaikan dan pakai fallback.
  }
  return fallbackSeconds;
}