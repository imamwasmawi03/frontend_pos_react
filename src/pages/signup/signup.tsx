import {
  User,
  Mail,
  Lock,
  UserPlus,
  Store,
  ReceiptText,
  BarChart3,
  Smartphone,
  MapPin,
  Phone,
  Image as ImageIcon,
  Check,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { STEPS, useRegister } from "../../hooks/register";

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";
const iconClass =
  "absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400";
const labelClass = "mb-1 block text-sm font-medium text-gray-700";

export default function SignUp() {
  const {
    step,
    isLast,
    form,
    confirmPassword,
    terms,
    loading,
    success,
    error,
    setConfirmPassword,
    setTerms,
    handleChange,
    next,
    back,
    handleSubmit,
  } = useRegister();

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
              Mulai kelola Kasirin POS Anda hari ini.
            </h2>
            <p className="mt-3 max-w-sm text-sm text-blue-100">
              Buat akun dalam beberapa menit, lalu langsung terima pesanan.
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

        {/* Kanan: wizard */}
        <main className="flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:w-1/2">
          <div className="w-full max-w-sm">
            {/* Logo (mobile) */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-200">
                <Store className="h-6 w-6" />
              </div>
              <span className="text-lg font-semibold text-gray-800">Kasirin POS</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">Buat akun baru</h1>
            <p className="mt-1 text-sm text-gray-500">
              Langkah {step + 1} dari {STEPS.length} · {STEPS[step].desc}
            </p>

            {/* Stepper */}
            <ol className="mt-6 flex items-center">
              {STEPS.map((s, i) => {
                const done = i < step;
                const active = i === step;
                return (
                  <li
                    key={s.title}
                    className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition ${
                          done
                            ? "bg-blue-600 text-white"
                            : active
                              ? "bg-blue-600 text-white ring-4 ring-blue-100"
                              : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" /> : i + 1}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          active || done ? "text-blue-600" : "text-gray-400"
                        }`}
                      >
                        {s.title}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div
                        className={`mx-2 mb-5 h-0.5 flex-1 rounded transition ${
                          done ? "bg-blue-600" : "bg-gray-200"
                        }`}
                      />
                    )}
                  </li>
                );
              })}
            </ol>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
              {success && (
                <div
                  role="status"
                  className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  {success}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* Langkah 1: Akun */}
              {step === 0 && (
                <>
                  <div>
                    <label htmlFor="full_name" className={labelClass}>
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className={iconClass} />
                      <input
                        type="text"
                        id="full_name"
                        name="full_name"
                        value={form.full_name}
                        onChange={handleChange}
                        placeholder="Nama lengkap Anda"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email
                    </label>
                    <div className="relative">
                      <Mail className={iconClass} />
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="nama@email.com"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className={labelClass}>
                      Password
                    </label>
                    <div className="relative">
                      <Lock className={iconClass} />
                      <input
                        type="password"
                        id="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Minimal 6 karakter"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className={labelClass}>
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <Lock className={iconClass} />
                      <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Langkah 2: Toko */}
              {step === 1 && (
                <>
                  <div>
                    <label htmlFor="name_store" className={labelClass}>
                      Nama Toko
                    </label>
                    <div className="relative">
                      <Store className={iconClass} />
                      <input
                        type="text"
                        id="name_store"
                        name="name_store"
                        value={form.name_store}
                        onChange={handleChange}
                        placeholder="Nama toko / restoran"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="addres_store" className={labelClass}>
                      Alamat Toko
                    </label>
                    <div className="relative">
                      <MapPin className={iconClass} />
                      <input
                        type="text"
                        id="addres_store"
                        name="addres_store"
                        value={form.addres_store}
                        onChange={handleChange}
                        placeholder="Alamat lengkap toko"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="number_store" className={labelClass}>
                      Nomor Telepon Toko
                    </label>
                    <div className="relative">
                      <Phone className={iconClass} />
                      <input
                        type="tel"
                        id="number_store"
                        name="number_store"
                        value={form.number_store}
                        onChange={handleChange}
                        placeholder="08xxxxxxxxxx"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Langkah 3: Logo & konfirmasi */}
              {step === 2 && (
                <>
                  <div>
                    <label htmlFor="logo_store" className={labelClass}>
                      Logo Toko{" "}
                      <span className="font-normal text-gray-400">(URL, opsional)</span>
                    </label>
                    <div className="relative">
                      <ImageIcon className={iconClass} />
                      <input
                        type="url"
                        id="logo_store"
                        name="logo_store"
                        value={form.logo_store}
                        onChange={handleChange}
                        placeholder="https://contoh.com/logo.png"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Ringkasan */}
                  <div className="space-y-2 rounded-2xl bg-gray-50 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Ringkasan
                    </p>
                    {[
                      ["Nama", form.full_name],
                      ["Email", form.email],
                      ["Toko", form.name_store],
                      ["Alamat", form.addres_store],
                      ["Telepon", form.number_store],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <span className="text-gray-500">{k}</span>
                        <span className="truncate text-right font-medium text-gray-800">
                          {v}
                        </span>
                      </div>
                    ))}
                  </div>

                  <label className="flex items-start gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      name="terms"
                      checked={terms}
                      onChange={(e) => setTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      Saya setuju dengan{" "}
                      <a href="#" className="font-medium text-blue-600 hover:underline">
                        Syarat &amp; Ketentuan
                      </a>
                    </span>
                  </label>
                </>
              )}

              {/* Navigasi */}
              <div className="flex gap-3 pt-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={back}
                    disabled={loading}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 disabled:opacity-60"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Kembali
                  </button>
                )}

                {isLast ? (
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <UserPlus className="h-5 w-5" />
                    {loading ? "Memproses..." : "Daftar"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={next}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
                  >
                    Lanjut
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>

            <p className="mt-8 text-center text-sm text-gray-500">
              Sudah punya akun?{" "}
              <a href={"/signin"} className="font-semibold text-blue-600 hover:underline">
                Masuk
              </a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}