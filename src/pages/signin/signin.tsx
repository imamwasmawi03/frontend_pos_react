import {
  Mail,
  Lock,
  LogIn,
  Store,
  ReceiptText,
  BarChart3,
  Smartphone,
} from "lucide-react";
import { Navigate } from "react-router";
import { useSelector } from "react-redux";
import { useAuth } from "../../hooks/auth";
import { selectCurrentUser, selectIsAuthenticated } from "../../features/auth/authSlice";
import { parseRole } from "../../utils/roles";
import { resolveLandingPath } from "../../utils/navigation";

export default function SignIn() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);

  const {
    email,
    setEmail,
    password,
    setPassword,
    isLoading,
    successMessage,
    errorMessage,
    handleSubmit,
  } = useAuth();

  // Sudah login (mis. sesi dipulihkan lewat cookie refresh) -> langsung masuk.
  if (isAuthenticated) {
    return <Navigate to={resolveLandingPath(parseRole(user?.role))} replace />;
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
              Kelola pesanan dan pembayaran dalam satu layar.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-blue-100">
              Masuk untuk mulai melayani pelanggan hari ini.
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

        {/* Kanan: form */}
        <main className="flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:w-1/2">
          <div className="w-full max-w-sm">
            {/* Logo (mobile) */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-200">
                <Store className="h-6 w-6" />
              </div>
              <span className="text-lg font-semibold text-gray-800">Kasirin POS</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">Selamat datang kembali</h1>
            <p className="mt-1 text-sm text-gray-500">
              Masuk dengan email dan password. Kami akan mengirim kode OTP ke
              email Anda untuk verifikasi.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-gray-600">
                  <input
                    type="checkbox"
                    name="remember"
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Ingat saya
                </label>
                <a
                  href="/forgot-password"
                  className="font-medium text-blue-600 hover:underline"
                >
                  Lupa password?
                </a>
              </div>

              {successMessage && (
                <div
                  role="status"
                  className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  {successMessage}
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {errorMessage}
                  {errorMessage.toLowerCase().includes("belum diverifikasi") && (
                    <a
                      href={`/verify-email?email=${encodeURIComponent(email)}`}
                      className="mt-2 block font-semibold underline"
                    >
                      Buka halaman verifikasi / kirim ulang email
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || !!successMessage}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-5 w-5" />
                {isLoading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-gray-500">
              Belum punya akun?{" "}
              <a href={"/signup"} className="font-semibold text-blue-600 hover:underline">
                Daftar
              </a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}