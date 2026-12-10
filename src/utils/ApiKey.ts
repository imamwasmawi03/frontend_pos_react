// API key untuk endpoint public (login, register, refresh, reset password, email).
// Nilai ini harus sama dengan PUBLIC_API_KEY di backend.
// Endpoint privat tetap memakai JWT, bukan API key.
const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined)?.trim();

export function applyApiKey(headers: Headers): Headers {
  if (API_KEY) {
    headers.set("x-api-key", API_KEY);
  }
  return headers;
}

export function apiKeyHeaders(): Record<string, string> {
  return API_KEY ? { "x-api-key": API_KEY } : {};
}
