import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MailCheck,
  Store,
  ReceiptText,
  BarChart3,
  Smartphone,
} from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useVerifyEmail } from "../../hooks/verify_email";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const emailParam = searchParams.get("email")?.trim() ?? "";

  const {
    email,
    setEmail,
    status,
    message,
    resendMessage,
    resendError,
    isResending,
    handleResend,
  } = useVerifyEmail(token, emailParam);

  const isVerifying = status === "verifying";
  const isSuccess = status === "success";
  const isError = status === "error";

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
            <span className="text-lg font-semibold">Kasir Resto</span>
          </div>

          <div className="relative">
            <h2 className="max-w-sm text-3xl font-bold leading-tight">
              Verifikasi email untuk mengaktifkan akun Anda.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-blue-100">
              Kami mengirim tautan verifikasi ke email yang Anda daftarkan. Akun
              baru bisa dipakai masuk setelah email terverifikasi.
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

          <p className="relative text-xs text-blue-100">© 2026 Kasir Resto</p>
        </aside>

        {/* Kanan: status + kirim ulang */}
        <main className="flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:w-1/2">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-200">
                <Store className="h-6 w-6" />
              </div>
              <span className="text-lg font-semibold text-gray-800">Kasir Resto</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">Verifikasi Email</h1>
            <p className="mt-1 text-sm text-gray-500">
              {isSuccess
                ? "Akun Anda sudah aktif."
                : "Kami mengirim tautan verifikasi ke email yang Anda daftarkan."}
            </p>

            {isVerifying && (
              <div className="mt-8 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                <Loader2 className="h-5 w-5 animate-spin" />
                Sedang memverifikasi email Anda...
              </div>
            )}

            {isSuccess && (
              <div className="mt-8 space-y-4">
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{message}</span>
                </div>
                <Link
                  to="/signin"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
                >
                  Masuk ke Akun
                </Link>
              </div>
            )}

            {isError && (
              <div
                role="alert"
                className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {!isSuccess && !isVerifying && (
              <form onSubmit={handleResend} noValidate className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Email terdaftar
                  </label>
                  <div className="relative">
                    <MailCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className={`${inputClass} pl-10`}
                      autoComplete="email"
                    />
                  </div>
                </div>

                {resendError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {resendError}
                  </div>
                )}

                {resendMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                  >
                    {resendMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isResending}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <MailCheck className="h-5 w-5" />
                  {isResending ? "Mengirim..." : "Kirim Ulang Email Verifikasi"}
                </button>
              </form>
            )}

            <p className="mt-8 text-center text-sm text-gray-500">
              Sudah terverifikasi?{" "}
              <Link
                to="/signin"
                className="font-semibold text-blue-600 hover:underline"
              >
                Masuk
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
