const API_URL = import.meta.env.VITE_API_URL ?? "";

/**
 * Ubah path gambar dari backend (mis. `/uploads/xxx.jpg`) menjadi URL absolut.
 * URL eksternal, data URL, dan blob URL dikembalikan apa adanya.
 */
export function resolveImageUrl(path?: string | null): string | null {
  if (!path) return null;

  if (/^(https?:|data:|blob:)/i.test(path)) {
    return path;
  }

  try {
    const origin = new URL(API_URL, window.location.origin).origin;
    return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
  } catch {
    return path;
  }
}
