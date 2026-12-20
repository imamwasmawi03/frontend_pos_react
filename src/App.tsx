import { useEffect, useState } from "react";
import {
  Store,
  ShoppingCart,
  Boxes,
  BarChart3,
  Users,
  UserCog,
  CreditCard,
  ShieldCheck,
  Check,
  Menu,
  X,
  ArrowRight,
  ChevronDown,
  TrendingUp,
  AlertTriangle,
  QrCode,
  Utensils,
  ShoppingBag,
  Building2,
  Coffee,
  type LucideIcon,
} from "lucide-react";
import {
  useGetPublicPlansQuery,
  useGetPublicStoresQuery,
} from "./features/landing/landingApi";
import type { PlanItem } from "./types/dto_subscription";
import { formatDate } from "./utils/formatDate";

/* ------------------------------------------------------------------ */
/* Konfigurasi — ubah sesuai kebutuhan                                 */
/* ------------------------------------------------------------------ */

const APP_NAME = "Kasirin";
const SIGNIN_URL = "/signin";
const SIGNUP_URL = "/signup";

const navLinks = [
  { label: "Fitur", href: "#fitur" },
  { label: "Multi Toko", href: "#multitoko" },
  { label: "Harga", href: "#harga" },
  { label: "FAQ", href: "#faq" },
];

const features: { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: ShoppingCart,
    title: "Kasir yang cepat",
    desc: "Pilih produk, hitung total beserta pajak, lalu cetak struk dalam hitungan detik.",
  },
  {
    icon: Store,
    title: "Banyak toko, satu akun",
    desc: "Kelola semua cabang dari satu dasbor tanpa harus berpindah akun atau aplikasi.",
  },
  {
    icon: Boxes,
    title: "Produk, kategori, dan stok",
    desc: "Atur menu, harga, dan stok. Dapatkan peringatan saat stok hampir habis.",
  },
  {
    icon: BarChart3,
    title: "Laporan penjualan",
    desc: "Pantau penjualan harian, produk terlaris, dan metode pembayaran, lalu ekspor ke CSV.",
  },
  {
    icon: Users,
    title: "Data pelanggan",
    desc: "Simpan riwayat belanja pelanggan dan kelompokkan menjadi Reguler, Member, atau VIP.",
  },
  {
    icon: UserCog,
    title: "Karyawan dan peran",
    desc: "Tambahkan admin, kasir, koki, dan pelayan, lengkap dengan status aktif atau nonaktif.",
  },
];

const steps = [
  {
    title: "Daftar dan buat toko pertama",
    desc: "Isi profil usaha, jam operasional, dan tarif pajak sesuai kebutuhan Anda.",
  },
  {
    title: "Masukkan produk dan tim",
    desc: "Tambahkan kategori, produk, serta karyawan beserta perannya di tiap toko.",
  },
  {
    title: "Mulai berjualan dan pantau",
    desc: "Layani pelanggan di kasir, lalu lihat hasilnya di laporan kapan saja.",
  },
];

const useCases: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: Utensils, title: "Restoran", desc: "Menu, meja, dan dapur dalam satu alur" },
  { icon: Coffee, title: "Kafe", desc: "Antrean cepat di jam sibuk" },
  { icon: ShoppingBag, title: "Toko retail", desc: "Stok dan harga banyak produk" },
  { icon: Building2, title: "Waralaba", desc: "Bandingkan performa antar cabang" },
];

// Ditampilkan hanya bila API paket sedang tidak bisa diakses, supaya
// halaman landing tetap bisa dibaca pengunjung.
const FALLBACK_PLANS: PlanItem[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Untuk warung atau toko kecil",
    monthly: 50000,
    yearly_discount_percent: 20,
    popular: false,
    max_stores: 1,
    max_employees: 3,
    features: [
      "1 toko",
      "Hingga 3 karyawan",
      "100 produk",
      "Laporan penjualan harian",
      "Struk digital",
    ],
  },
  {
    id: "business",
    name: "Business",
    description: "Untuk usaha yang berkembang",
    monthly: 75000,
    yearly_discount_percent: 20,
    popular: true,
    max_stores: 5,
    max_employees: 15,
    features: [
      "Hingga 5 toko",
      "Hingga 15 karyawan",
      "Produk tanpa batas",
      "Manajemen pelanggan & tier",
      "Laporan mingguan & bulanan",
      "Peringatan stok menipis",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "Untuk jaringan banyak cabang",
    monthly: 100000,
    yearly_discount_percent: 20,
    popular: false,
    max_stores: null,
    max_employees: null,
    features: [
      "Toko tanpa batas",
      "Karyawan tanpa batas",
      "Produk tanpa batas",
      "Hak akses per peran",
      "Ekspor laporan lengkap",
    ],
  },
];

const faqs = [
  {
    q: "Apakah satu akun bisa mengelola banyak toko?",
    a: "Bisa. Semua cabang dikelola dari satu dasbor. Jumlah toko yang boleh dikelola mengikuti paket yang Anda pilih.",
  },
  {
    q: "Metode pembayaran apa saja yang didukung?",
    a: "Tunai, QRIS, transfer bank, kartu debit atau kredit, dan e-wallet. Anda bisa mengaktifkan atau menonaktifkan tiap metode di pengaturan.",
  },
  {
    q: "Bagaimana cara menambah karyawan?",
    a: "Buka halaman Employee, tambahkan karyawan baru, lalu pilih perannya: Admin, Kasir, Koki, atau Pelayan.",
  },
  {
    q: "Apakah saya bisa mengganti paket nanti?",
    a: "Bisa. Anda dapat naik atau turun paket, dan berpindah antara tagihan bulanan dan tahunan, dari halaman Subscribe.",
  },
  {
    q: "Apakah pajak dan biaya layanan bisa diatur?",
    a: "Bisa. Tarif PPN dan biaya layanan dapat diaktifkan, dinonaktifkan, dan diubah di pengaturan, termasuk ukuran kertas dan pesan di struk.",
  },
];

const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

/* ------------------------------------------------------------------ */
/* Komponen kecil                                                      */
/* ------------------------------------------------------------------ */

function Logo({ light }: { light?: boolean }) {
  return (
    <a href="#top" className="flex items-center gap-2 sm:gap-2.5">
      <span
        className={
          light
            ? "flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white sm:h-10 sm:w-10"
            : "flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200 sm:h-10 sm:w-10"
        }
      >
        <Store className="h-4 w-4 sm:h-5 sm:w-5" />
      </span>
      <span
        className={
          light
            ? "text-base font-bold text-white sm:text-lg"
            : "text-base font-bold text-gray-900 sm:text-lg"
        }
      >
        {APP_NAME}
      </span>
    </a>
  );
}

function SectionTitle({ title, desc, center = true }: { title: string; desc: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <h2 className="text-2xl font-bold leading-tight tracking-tight text-gray-900 sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:mt-3 sm:text-base">{desc}</p>
    </div>
  );
}

/* Pratinjau dasbor di hero: perbandingan penjualan antar cabang */
function HeroPreview() {
  const bars = [38, 52, 44, 68, 60, 82, 74];
  const stores = [
    { name: "Cabang Gatot Subroto", value: "Rp 7,2 jt", pct: 92 },
    { name: "Cabang Setia Budi", value: "Rp 6,1 jt", pct: 78 },
    { name: "Cabang Binjai Kota", value: "Rp 5,1 jt", pct: 64 },
  ];

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -left-6 -top-6 h-40 w-40 rounded-full bg-blue-200/50 blur-2xl" />
      <div className="absolute -bottom-8 -right-4 h-40 w-40 rounded-full bg-blue-300/40 blur-2xl" />

      <div className="relative rounded-3xl border border-gray-100 bg-white p-4 shadow-2xl shadow-blue-200/60 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-gray-500 sm:text-sm">Penjualan hari ini, semua cabang</p>
            <p className="mt-1 text-xl font-bold text-gray-900 min-[380px]:text-2xl sm:text-3xl">
              Rp 18.450.000
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-600 sm:px-2.5 sm:text-xs">
            <TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            +12,4%
          </span>
        </div>

        <div className="mt-4 flex h-20 items-end gap-2 sm:mt-5 sm:h-24">
          {bars.map((h, i) => (
            <div
              key={i}
              className={
                i === bars.length - 1
                  ? "flex-1 rounded-t-lg bg-gradient-to-t from-blue-600 to-blue-400"
                  : "flex-1 rounded-t-lg bg-blue-100"
              }
              style={{ height: `${h}%` }}
            />
          ))}
        </div>

        <ul className="mt-4 space-y-3 sm:mt-5">
          {stores.map((s) => (
            <li key={s.name}>
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                <span className="min-w-0 truncate font-medium text-gray-700">{s.name}</span>
                <span className="shrink-0 font-semibold text-gray-900">{s.value}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400"
                  style={{ width: `${s.pct}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Kartu melayang */}
      <div className="absolute -left-4 bottom-10 hidden items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 pr-5 shadow-xl shadow-blue-100 sm:flex">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-800">Stok menipis</p>
          <p className="text-xs text-gray-500">Es Teh Manis · Cabang Setia Budi</p>
        </div>
      </div>

      <div className="absolute -right-3 -top-5 hidden items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 pr-5 shadow-xl shadow-blue-100 sm:flex">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <QrCode className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-800">Pembayaran QRIS</p>
          <p className="text-xs text-gray-500">Rp 87.000 · baru saja</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [yearly, setYearly] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: plansData } = useGetPublicPlansQuery();
  const {
    data: storesData,
    isLoading: storesLoading,
    isError: storesError,
  } = useGetPublicStoresQuery(4);

  const plans =
    plansData?.data && plansData.data.length > 0
      ? plansData.data
      : FALLBACK_PLANS;
  const publicStores = storesData?.data?.stores ?? [];
  const totalStores = storesData?.data?.total ?? publicStores.length;
  const maxYearlyDiscount = plans.reduce(
    (max, plan) => Math.max(max, plan.yearly_discount_percent),
    0,
  );

  // Scroll halus untuk tautan anchor (#fitur, #harga, dst.)
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "smooth";
    return () => {
      root.style.scrollBehavior = prev;
    };
  }, []);

  const monthlyEquivalent = (plan: PlanItem) =>
    yearly
      ? Math.round(plan.monthly * (1 - plan.yearly_discount_percent / 100))
      : plan.monthly;

  const annualTotal = (plan: PlanItem) =>
    Math.round(
      plan.monthly * 12 * (1 - plan.yearly_discount_percent / 100),
    );

  return (
    <div
      id="top"
      className="min-h-screen overflow-x-hidden bg-white text-sm text-gray-800 antialiased sm:text-base"
    >
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-5">
          <Logo />

          <nav className="hidden items-center gap-8 md:flex" aria-label="Navigasi utama">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="text-sm font-medium text-gray-600 transition hover:text-blue-600">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href={SIGNIN_URL}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Masuk
            </a>
            <a
              href={SIGNUP_URL}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600"
            >
              Daftar Gratis
            </a>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-100 bg-white px-4 pb-5 pt-3 sm:px-5 md:hidden">
            <nav className="flex flex-col" aria-label="Navigasi seluler">
              {navLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-blue-50 hover:text-blue-600"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <a
                href={SIGNIN_URL}
                className="rounded-xl border border-gray-300 py-3 text-center text-sm font-semibold text-gray-700"
              >
                Masuk
              </a>
              <a
                href={SIGNUP_URL}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 py-3 text-center text-sm font-semibold text-white"
              >
                Daftar Gratis
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:gap-14 sm:px-5 sm:pb-20 sm:pt-14 lg:grid-cols-2 lg:pb-28 lg:pt-20">
            <div>
              <h1 className="text-[1.75rem] font-bold leading-[1.15] tracking-tight text-gray-900 sm:text-4xl sm:leading-[1.1] lg:text-5xl">
                Semua cabang tokomu, dikelola dari satu kasir.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600 sm:mt-5 sm:text-lg">
                {APP_NAME} adalah aplikasi POS untuk usaha dengan banyak toko. Layani pelanggan, atur stok, dan
                bandingkan penjualan antar cabang tanpa berpindah aplikasi.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
                <a
                  href={SIGNUP_URL}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-7 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 sm:w-auto"
                >
                  Mulai Sekarang
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#harga"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-gray-300 bg-white px-7 text-sm font-semibold text-gray-700 transition hover:border-blue-500 hover:text-blue-600 sm:w-auto"
                >
                  Lihat Harga
                </a>
              </div>

              <ul className="mt-6 flex flex-col gap-2 text-xs text-gray-600 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:text-sm">
                {["Kasir, stok, dan laporan jadi satu", "Pembayaran tunai dan QRIS", "Cocok untuk 1 hingga banyak cabang"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                      {t}
                    </li>
                  ),
                )}
              </ul>
            </div>

            <HeroPreview />
          </div>
        </section>

        {/* Cocok untuk */}
        <section aria-label="Jenis usaha" className="border-y border-gray-100 bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 py-8 min-[480px]:grid-cols-2 sm:gap-6 sm:px-5 sm:py-10 lg:grid-cols-4">
            {useCases.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 sm:h-11 sm:w-11">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 sm:text-base">{title}</p>
                  <p className="text-xs text-gray-500 sm:text-sm">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Fitur */}
        <section id="fitur" className="scroll-mt-20 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-5">
            <SectionTitle
              title="Semua yang dibutuhkan kasir dan pemilik toko"
              desc="Dari transaksi di meja kasir sampai laporan akhir bulan, semuanya ada di satu tempat."
            />

            <div className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100 sm:p-6"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 sm:h-12 sm:w-12">
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-gray-900 sm:mt-5 sm:text-lg">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Multi toko */}
        <section
          id="multitoko"
          className="scroll-mt-20 bg-gradient-to-br from-blue-600 to-blue-500 py-14 text-white sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:gap-12 sm:px-5 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                Buka cabang baru tanpa ribet menambah sistem.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:mt-4 sm:text-base">
                Setiap toko punya alamat, jam operasional, manajer, dan timnya sendiri. Sebagai pemilik, Anda melihat
                semuanya sekaligus.
              </p>

              <ul className="mt-6 space-y-3 sm:mt-8 sm:space-y-4">
                {[
                  "Bandingkan penjualan dan transaksi antar cabang",
                  "Atur jam buka, manajer, dan jumlah karyawan tiap toko",
                  "Aktifkan atau nonaktifkan cabang kapan saja",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20">
                      <Check className="h-4 w-4" />
                    </span>
                    <span className="text-sm text-blue-50 sm:text-base">{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-white p-4 text-gray-800 shadow-2xl shadow-blue-900/20 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold sm:text-base">Daftar toko</p>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                  {totalStores.toLocaleString("id-ID")} toko
                </span>
              </div>

              {storesLoading && publicStores.length === 0 ? (
                <ul className="divide-y divide-gray-100" aria-label="Memuat daftar toko">
                  {[0, 1, 2, 3].map((row) => (
                    <li key={row} className="flex items-center gap-3 py-3">
                      <span className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-100 sm:h-11 sm:w-11" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-gray-50" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : storesError ? (
                <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-700 sm:text-sm">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  Daftar toko belum dapat dimuat. Silakan coba beberapa saat lagi.
                </div>
              ) : publicStores.length === 0 ? (
                <div className="flex items-start gap-3 rounded-2xl bg-gray-50 px-4 py-3 text-xs text-gray-500 sm:text-sm">
                  <Store className="mt-0.5 h-4 w-4 shrink-0" />
                  Belum ada toko yang terdaftar.
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {publicStores.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 py-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 text-white sm:h-11 sm:w-11">
                        <Store className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{s.name_store}</p>
                        <p className="truncate text-xs text-gray-500">
                          {s.addres_store || "Alamat belum diisi"}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] text-gray-400 sm:text-xs">
                          {s.created_at ? formatDate(s.created_at) : "Baru"}
                        </p>
                        <span className="text-[11px] font-semibold text-blue-600 sm:text-xs">Terdaftar</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Cara kerja */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-5">
            <SectionTitle
              title="Mulai dalam tiga langkah"
              desc="Tidak perlu perangkat khusus. Cukup browser dan beberapa menit untuk menyiapkan toko."
            />

            <ol className="mt-8 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="relative rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-bold text-white shadow-lg shadow-blue-200 sm:h-10 sm:w-10">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-gray-900 sm:mt-5 sm:text-lg">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Harga */}
        <section id="harga" className="scroll-mt-20 bg-gray-50 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-5">
            <SectionTitle
              title="Harga yang tumbuh bersama usaha Anda"
              desc="Pilih paket sesuai jumlah toko dan tim. Anda bisa berpindah paket kapan saja."
            />

            <div className="mt-6 flex justify-center sm:mt-8">
              <div className="flex items-center gap-1 rounded-xl bg-white p-1 shadow-sm">
                {[
                  { label: "Bulanan", value: false },
                  { label: "Tahunan", value: true },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => setYearly(o.value)}
                    className={
                      yearly === o.value
                        ? "flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200 sm:gap-2 sm:px-5 sm:text-sm"
                        : "flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-gray-600 transition hover:text-blue-600 sm:gap-2 sm:px-5 sm:text-sm"
                    }
                  >
                    {o.label}
                    {o.value && maxYearlyDiscount > 0 && (
                      <span
                        className={
                          yearly
                            ? "rounded-full bg-white/20 px-1.5 text-[10px] font-semibold sm:px-2"
                            : "rounded-full bg-emerald-50 px-1.5 text-[10px] font-semibold text-emerald-600 sm:px-2"
                        }
                      >
                        Hemat {maxYearlyDiscount}%
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid gap-6 sm:mt-12 lg:grid-cols-3">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className={
                    p.popular
                      ? "relative flex flex-col rounded-3xl border-2 border-blue-500 bg-white p-5 shadow-xl shadow-blue-100 sm:p-7"
                      : "relative flex flex-col rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
                  }
                >
                  {p.popular && (
                    <span className="absolute -top-3 left-5 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-3 py-1 text-xs font-semibold text-white shadow-md shadow-blue-200 sm:left-7">
                      Paling populer
                    </span>
                  )}
                  <h3 className="text-base font-semibold text-gray-900 sm:text-lg">{p.name}</h3>
                  <p className="text-xs text-gray-500 sm:text-sm">{p.description}</p>

                  <p className="mt-5 text-3xl font-bold text-gray-900 sm:mt-6 sm:text-4xl">
                    {rupiah(monthlyEquivalent(p))}
                    <span className="text-xs font-medium text-gray-400 sm:text-sm"> /bulan</span>
                  </p>
                  <p className="mt-1 min-h-5 text-xs text-gray-500 sm:text-sm">
                    {yearly
                      ? `Ditagih ${rupiah(annualTotal(p))} per tahun`
                      : "Ditagih setiap bulan"}
                  </p>

                  <ul className="mt-5 flex-1 space-y-3 sm:mt-6">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-3 text-sm text-gray-600">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  <a
                    href={SIGNUP_URL}
                    className={
                      p.popular
                        ? "mt-6 flex h-12 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 sm:mt-8"
                        : "mt-6 flex h-12 items-center justify-center rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 sm:mt-8"
                    }
                  >
                    Pilih {p.name}
                  </a>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-gray-400">Harga belum termasuk PPN 11%.</p>
          </div>
        </section>

        {/* Pembayaran & keamanan ringkas */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 sm:gap-6 sm:px-5 md:grid-cols-2">
            <div className="flex gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:gap-5 sm:p-7">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 sm:h-12 sm:w-12">
                <CreditCard className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-gray-900 sm:text-lg">Terima semua cara bayar</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Tunai, QRIS, transfer bank, kartu, dan e-wallet. Aktifkan hanya metode yang toko Anda pakai.
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:gap-5 sm:p-7">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 sm:h-12 sm:w-12">
                <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-gray-900 sm:text-lg">Peran yang jelas untuk tim</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Admin, kasir, koki, dan pelayan punya peran masing-masing, sehingga tanggung jawab di tiap toko
                  tetap rapi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 bg-gray-50 py-14 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-5">
            <SectionTitle
              title="Pertanyaan yang sering diajukan"
              desc="Belum menemukan jawabannya? Hubungi kami setelah mendaftar."
            />

            <div className="mt-8 space-y-3 sm:mt-10">
              {faqs.map((f, i) => {
                const open = openFaq === i;
                return (
                  <div key={f.q} className="rounded-2xl border border-gray-100 bg-white shadow-sm">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : i)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:gap-4 sm:px-5"
                    >
                      <span className="text-sm font-semibold leading-snug text-gray-800 sm:text-base">{f.q}</span>
                      <ChevronDown
                        className={
                          open
                            ? "h-5 w-5 shrink-0 rotate-180 text-blue-600 transition"
                            : "h-5 w-5 shrink-0 text-gray-400 transition"
                        }
                      />
                    </button>
                    {open && (
                      <p className="px-4 pb-5 text-sm leading-relaxed text-gray-600 sm:px-5">{f.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA akhir */}
        <section className="px-4 py-14 sm:px-5 sm:py-20">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 px-5 py-10 text-center text-white shadow-xl shadow-blue-200 sm:px-8 sm:py-14">
            <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
            <div className="absolute -bottom-16 left-10 h-32 w-32 rounded-full bg-white/10" />
            <div className="relative">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Siap merapikan semua cabang?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blue-100 sm:text-base">
                Buat akun, siapkan toko pertama, dan mulai berjualan hari ini.
              </p>
              <a
                href={SIGNUP_URL}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-7 text-sm font-semibold text-blue-600 shadow-lg transition hover:bg-blue-50 sm:mt-8 sm:w-auto"
              >
                Daftar Sekarang
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:px-5 sm:py-14 md:grid-cols-[1.4fr_1fr_1fr] md:gap-10">
          <div className="col-span-2 md:col-span-1">
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              Aplikasi POS untuk usaha dengan satu atau banyak toko.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Produk</p>
            <ul className="mt-4 space-y-3 text-sm">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="transition hover:text-white">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Akun</p>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a href={SIGNIN_URL} className="transition hover:text-white">
                  Masuk
                </a>
              </li>
              <li>
                <a href={SIGNUP_URL} className="transition hover:text-white">
                  Daftar
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-5 text-center text-[11px] sm:px-5 sm:py-6 sm:text-xs">
          © {new Date().getFullYear()} {APP_NAME}. Hak cipta dilindungi.
        </div>
      </footer>
    </div>
  );
}