// Menyimpan challenge OTP selama proses login dua langkah.
//
// `challenge_id` bukan token sesi: nilainya hanya berguna bila digabung dengan
// kode OTP yang dikirim ke email. Disimpan di sessionStorage agar halaman
// verifikasi tetap bisa dipakai setelah refresh, lalu dibersihkan setelah
// verifikasi berhasil.

const STORAGE_KEY = "login_otp_challenge";

export interface OtpChallengeState {
  challengeId: string;
  email: string;
  /** Halaman asal yang ingin dibuka setelah login berhasil. */
  from?: string;
}

export function saveOtpChallenge(state: OtpChallengeState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* abaikan: state masih diteruskan lewat location.state */
  }
}

export function readOtpChallenge(): OtpChallengeState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<OtpChallengeState>;
    if (!parsed.challengeId) return null;

    return {
      challengeId: parsed.challengeId,
      email: parsed.email ?? "",
      from: parsed.from,
    };
  } catch {
    return null;
  }
}

export function clearOtpChallenge(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* abaikan */
  }
}
