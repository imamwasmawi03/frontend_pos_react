import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Mail,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from "../../features/auth/authApi";
import { setCredentials } from "../../features/auth/authSlice";
import {
  clearOtpChallenge,
  readOtpChallenge,
  saveOtpChallenge,
} from "../../features/auth/otpChallenge";
import { parseRole } from "../../utils/roles";
import { resolveLandingPath } from "../../utils/navigation";

interface VerifyCodeLocationState {
  challengeId?: string;
  email?: string;
  from?: string;
  message?: string;
  expiresInSeconds?: number;
}

const OTP_LENGTH = 6;
const EMPTY_DIGITS = Array<string>(OTP_LENGTH).fill("");

function apiMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
}

export default function VerifyCode() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const state = (location.state ?? {}) as VerifyCodeLocationState;
  const stored = readOtpChallenge();

  const initialChallengeId = state.challengeId ?? stored?.challengeId ?? "";
  const initialEmail = state.email ?? stored?.email ?? "";
  const from = state.from ?? stored?.from;

  const [challengeId, setChallengeId] = useState(initialChallengeId);
  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(EMPTY_DIGITS);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState(
    state.message ?? "Kode OTP telah dikirim ke email Anda."
  );

  const otpInputs = useRef<Array<HTMLInputElement | null>>([]);

  const [verifyOtp, { isLoading: isVerifying }] = useVerifyOtpMutation();
  const [resendOtp, { isLoading: isResending }] = useResendOtpMutation();

  const otp = digits.join("");
  const hasChallenge = Boolean(challengeId);

  useEffect(() => {
    if (hasChallenge) otpInputs.current[0]?.focus();
  }, [hasChallenge]);

  function setDigit(index: number, rawValue: string) {
    const value = rawValue.replace(/\D/g, "");
    if (!value) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = value.slice(-1);
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      otpInputs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      otpInputs.current[index - 1]?.focus();
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpInputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      otpInputs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();

    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pasted) return;

    const next = [...EMPTY_DIGITS];
    pasted.split("").forEach((digit, index) => {
      next[index] = digit;
    });

    setDigits(next);
    otpInputs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!challengeId) {
      setErrorMessage("Sesi OTP tidak ditemukan. Silakan masuk ulang.");
      return;
    }

    if (otp.length !== OTP_LENGTH) {
      setErrorMessage("Masukkan 6 digit kode OTP.");
      return;
    }

    try {
      const result = await verifyOtp({
        challenge_id: challengeId,
        otp,
      }).unwrap();

      clearOtpChallenge();
      dispatch(setCredentials({ user: result.user, token: result.token }));

      navigate(
        resolveLandingPath(parseRole(result.user?.role), from),
        { replace: true }
      );
    } catch (error) {
      setErrorMessage(
        apiMessage(error, "Kode OTP tidak valid. Silakan periksa kembali.")
      );
    }
  }

  async function handleResend() {
    setErrorMessage("");
    setInfoMessage("");

    if (!challengeId) {
      setErrorMessage("Sesi OTP tidak ditemukan. Silakan masuk ulang.");
      return;
    }

    try {
      const result = await resendOtp({ challenge_id: challengeId }).unwrap();

      const nextChallengeId = result.challenge_id || challengeId;
      const nextEmail = result.email ?? email;

      setChallengeId(nextChallengeId);
      setEmail(nextEmail);
      setDigits(EMPTY_DIGITS);
      setInfoMessage(result.message || "Kode OTP baru telah dikirim ke email Anda.");

      saveOtpChallenge({
        challengeId: nextChallengeId,
        email: nextEmail,
        from,
      });

      otpInputs.current[0]?.focus();
    } catch (error) {
      setErrorMessage(
        apiMessage(error, "Gagal mengirim ulang kode OTP. Silakan coba lagi.")
      );
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-100 lg:p-4">
      <div className="mx-auto flex w-full max-w-6xl overflow-hidden bg-white shadow-xl shadow-blue-100/60 lg:rounded-3xl">
        {/* Kiri: branding */}
        <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-600 to-blue-500 p-10 text-white lg:flex">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/10" />
          <div className="absolute bottom-40 right-10 h-24 w-24 rounded-full bg-white/10" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-md">
              <Store className="h-6 w-6" />
            </div>
            <span className="text-lg font-semibold">Kasirin POS</span>
          </div>

          <div className="relative">
            <h2 className="max-w-sm text-3xl font-bold leading-tight">
              Satu langkah lagi untuk mengamankan akun Anda.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-blue-100">
              Kode OTP memastikan hanya Anda yang bisa masuk ke akun ini.
            </p>

            <ul className="mt-8 space-y-3">
              <li className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
                  <ReceiptText className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium">
                  Transaksi cepat dengan banyak metode pembayaran
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
                  <BarChart3 className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium">
                  Laporan penjualan dan stok yang selalu terbaru
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
                  <Smartphone className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium">
                  Bisa dipakai di kasir, tablet, maupun ponsel
                </span>
              </li>
            </ul>
          </div>

          <p className="relative text-xs text-blue-100">© 2026 Kasirin POS</p>
        </aside>

        {/* Kanan: form OTP */}
        <main className="flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:w-1/2">
          <div className="w-full max-w-sm">
            {/* Logo (mobile) */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-200">
                <Store className="h-6 w-6" />
              </div>
              <span className="text-lg font-semibold text-gray-800">Kasirin POS</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">Verifikasi Kode</h1>
            <p className="mt-1 text-sm text-gray-500">
              Masukkan 6 digit kode OTP yang kami kirim ke email Anda.
            </p>

            {email && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-700">
                <Mail className="h-4 w-4 shrink-0" />
                <span className="truncate">{email}</span>
              </div>
            )}

            {!hasChallenge ? (
              <div className="mt-8 space-y-4">
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>
                    Sesi OTP tidak ditemukan atau sudah berakhir. Silakan masuk
                    ulang untuk meminta kode baru.
                  </span>
                </div>
                <Link
                  to="/signin"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
                >
                  <ArrowLeft className="h-5 w-5" />
                  Kembali ke halaman masuk
                </Link>
              </div>
            ) : (
              <form className="mt-8 space-y-6" onSubmit={handleSubmit} noValidate>
                <div className="flex items-center justify-between gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        otpInputs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      onChange={(event) => setDigit(index, event.target.value)}
                      onKeyDown={(event) => handleKeyDown(index, event)}
                      onPaste={handlePaste}
                      aria-label={`Digit OTP ${index + 1}`}
                      className="h-12 w-12 rounded-xl border border-gray-300 text-center text-lg font-semibold text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 sm:h-14 sm:w-14"
                    />
                  ))}
                </div>

                {infoMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isVerifying || otp.length !== OTP_LENGTH}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ShieldCheck className="h-5 w-5" />
                  {isVerifying ? "Memverifikasi..." : "Verifikasi"}
                </button>
              </form>
            )}

            {hasChallenge && (
              <div className="mt-6 flex flex-col items-center gap-3 text-sm text-gray-500">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  className="inline-flex items-center gap-2 font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isResending ? "animate-spin" : ""}`}
                  />
                  {isResending ? "Mengirim..." : "Kirim ulang kode OTP"}
                </button>
                <Link
                  to="/signin"
                  className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke halaman masuk
                </Link>
              </div>
            )}

            <p className="mt-8 text-center text-sm text-gray-500">
              Kode berlaku selama 5 menit dan hanya bisa dipakai sekali.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
