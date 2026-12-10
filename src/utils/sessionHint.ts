// Penanda ringan bahwa browser ini pernah punya sesi login.
//
// Access token & refresh token disimpan backend di cookie HttpOnly sehingga
// JavaScript tidak tahu kapan cookie itu ada/kedaluwarsa. Tanpa penanda ini,
// aplikasi akan memanggil `POST /auth/refresh-token` setiap kali dibuka —
// termasuk setelah logout — dan endpoint itu menjawab 401 (wajar, tapi
// mengotori console browser).
//
// Nilainya BUKAN rahasia: hanya "1"/tidak ada. Token tetap sepenuhnya di
// cookie HttpOnly. Penanda dihapus saat logout dan saat sesi dinyatakan habis.

const SESSION_HINT_KEY = "has_session";

/** Apakah browser ini punya jejak sesi yang layak dicoba dipulihkan? */
export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    // localStorage diblokir (mode privat ketat) -> anggap tidak ada sesi
    // supaya tidak ada request yang pasti gagal.
    return false;
  }
}

/** Tandai sesi aktif. Dipanggil setiap kredensial berhasil dipasang. */
export function markSessionHint(): void {
  try {
    localStorage.setItem(SESSION_HINT_KEY, "1");
  } catch {
    /* abaikan: penanda hanya optimasi, bukan syarat login */
  }
}

/** Hapus jejak sesi. Dipanggil saat logout / sesi berakhir. */
export function clearSessionHint(): void {
  try {
    localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    /* abaikan */
  }
}
