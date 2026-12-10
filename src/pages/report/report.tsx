import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Printer,
  Wallet,
  ReceiptText,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Calculator,
  Package,
  Tags,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useReport, rupiah, compact, formatPercent, PERIODS } from "../../hooks/report_hook";

/* ------------------------------------------------------------------ */
/* Helper tampilan                                                     */
/* ------------------------------------------------------------------ */

const shortDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
};

const fullDateTime = (value: string | null): { date: string; time: string } => {
  if (!value) return { date: "-", time: "" };
  const d = new Date(value.replace(" ", "T").replace(" +", "+"));
  if (isNaN(d.getTime())) return { date: value, time: "" };
  return {
    date: d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
  };
};

function Trend({ pct, light }: { pct: number | null; light?: boolean }) {
  if (pct === null || Number.isNaN(pct))
    return (
      <span className={light ? "text-xs text-blue-100" : "text-xs text-gray-400"}>
        Belum ada pembanding
      </span>
    );
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const color = light ? "text-white" : up ? "text-emerald-600" : "text-red-500";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${color}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? "+" : ""}
      {pct.toFixed(1)}%
      <span className={light ? "font-normal text-blue-100" : "font-normal text-gray-400"}>
        vs periode lalu
      </span>
    </span>
  );
}

// Status transaksi mengikuti field `status` & `payment_status` dari API report.
// `CANCELLED` = dibatalkan; `PAID` = lunas; selain itu belum lunas.
const STATUS_STYLES = {
  cancelled: "bg-red-50 text-red-500",
  unpaid: "bg-amber-50 text-amber-600",
  paid: "bg-blue-50 text-blue-600",
} as const;

function orderStatus(tx: { status: string; payment_status: string }) {
  if (tx.status.toUpperCase() === "CANCELLED") {
    return { label: "Dibatalkan", style: STATUS_STYLES.cancelled, dot: "bg-red-500" };
  }
  if (tx.payment_status.toUpperCase() === "PAID") {
    return { label: "Lunas", style: STATUS_STYLES.paid, dot: "bg-blue-600" };
  }
  return { label: "Belum Lunas", style: STATUS_STYLES.unpaid, dot: "bg-amber-500" };
}

function CardHeader({ icon: Icon, title, desc }: { icon: LucideIcon; title: string; desc: string }) {
  return (
    <div className="mb-5 flex items-center gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-lg font-semibold leading-tight text-gray-800">{title}</h2>
        <p className="text-sm text-gray-500">{desc}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Halaman                                                             */
/* ------------------------------------------------------------------ */

export default function Report() {
  const {
    days,
    methodFilter,
    query,
    stats,
    daily,
    maxDaily,
    topProducts,
    maxProduct,
    categories,
    byMethod,
    methodOptions,
    transactions,
    totalPages,
    currentPage,
    from,
    to,
    totalItems,
    rangeLabel,
    isLoading,
    isTxLoading,
    isError,
    selectPeriod,
    setMethodFilter,
    setQuery,
    goToPage,
  } = useReport();

  const labelStep = days <= 7 ? 1 : days <= 14 ? 2 : 5;

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = [
      "No. Transaksi",
      "Tanggal",
      "Pelanggan",
      "Item",
      "Metode",
      "Total",
      "Status",
      "Pembayaran",
    ];
    const lines = transactions.map((t) =>
      [
        t.order_number,
        t.created_at ? fullDateTime(t.created_at).date : "-",
        t.customer,
        t.items.map((i) => `${i.product_name} x${i.qty}`).join("; "),
        t.payment_method_name,
        Number(t.total),
        t.status,
        t.payment_status,
      ]
        .map(esc)
        .join(","),
    );
    const csv = "\uFEFF" + [header.map(esc).join(","), ...lines].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-penjualan-${days}-hari.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Laporan</h1>
          <p className="text-sm text-gray-500">
            Pantau penjualan, produk terlaris, dan metode pembayaran
            {rangeLabel && <span className="text-gray-400"> · {rangeLabel}</span>}
          </p>
        </div>
        <div className="flex items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            Cetak
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {isError && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          Gagal memuat laporan. Coba muat ulang halaman.
        </div>
      )}

      {/* Filter periode */}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {PERIODS.map((p) => (
          <button
            key={p.days}
            type="button"
            onClick={() => selectPeriod(p.days)}
            className={
              days === p.days
                ? "rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-200"
                : "rounded-full bg-white px-4 py-2 text-xs font-medium text-gray-600 shadow-sm transition hover:bg-blue-50 hover:text-blue-600"
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ key, label, value, change, featured }) => {
          const Icon =
            key === "sales"
              ? Wallet
              : key === "transactions"
              ? ReceiptText
              : key === "average"
              ? Calculator
              : ShoppingBag;
          return (
            <div
              key={key}
              className={
                featured
                  ? "relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200"
                  : "rounded-3xl border border-gray-100 bg-white p-5 shadow-sm"
              }
            >
              {featured && (
                <>
                  <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                  <div className="absolute -bottom-10 right-10 h-20 w-20 rounded-full bg-white/10" />
                </>
              )}
              <div className="relative flex items-center gap-4">
                <div
                  className={
                    featured
                      ? "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white"
                      : "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600"
                  }
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>{label}</p>
                  <p className={featured ? "truncate text-2xl font-bold" : "truncate text-2xl font-bold text-gray-900"}>
                    {isLoading ? "..." : value}
                  </p>
                </div>
              </div>
              <div className="relative mt-3">
                <Trend pct={change} light={featured} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grafik + produk terlaris */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60 xl:col-span-2">
          <CardHeader icon={TrendingUp} title="Penjualan Harian" desc={rangeLabel ? `${rangeLabel} · hanya transaksi lunas, bukan dibatalkan` : "Hanya transaksi lunas, bukan dibatalkan"} />

          {daily.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-500">Belum ada penjualan pada periode ini.</p>
          ) : (
            <>
              <div className="flex h-56 items-end gap-1">
                {daily.map((d, i) => (
                  <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
                      {shortDate(d.date)} · {rupiah(d.value)} · {d.orders} transaksi
                    </div>
                    <div
                      role="img"
                      aria-label={`${shortDate(d.date)}: ${rupiah(d.value)}`}
                      className="w-full rounded-t-lg bg-gradient-to-t from-blue-600 to-blue-400 transition group-hover:from-blue-700 group-hover:to-blue-500"
                      style={{ height: d.value > 0 ? `${Math.max(2, (d.value / maxDaily) * 100)}%` : "2px", opacity: d.value > 0 ? 1 : 0.25 }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-1">
                {daily.map((d, i) => (
                  <div key={i} className="flex-1 text-center text-[10px] text-gray-400">
                    {i % labelStep === 0 ? shortDate(d.date) : ""}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-gray-400">Hari tertinggi: {compact(maxDaily)}</p>
            </>
          )}
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
          <CardHeader icon={Package} title="Produk Terlaris" desc="Berdasarkan pendapatan" />
          {topProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Belum ada data.</p>
          ) : (
            <ol className="space-y-4">
              {topProducts.map((p, i) => (
                <li key={p.product_id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-800">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs text-blue-600">
                        {i + 1}
                      </span>
                      <span className="truncate">{p.product_name}</span>
                    </p>
                    <p className="shrink-0 text-sm font-semibold text-gray-900">{compact(p.revenue)}</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400"
                      style={{ width: `${(Number(p.revenue) / maxProduct) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{p.qty} terjual</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Kategori + metode pembayaran */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
          <CardHeader icon={Tags} title="Penjualan per Kategori" desc="Porsi pendapatan tiap kategori" />
          {categories.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Belum ada data.</p>
          ) : (
            <ul className="space-y-4">
              {categories.map((c) => (
                <li key={c.id ?? c.name}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-semibold text-gray-800">{c.name}</span>
                    <span className="shrink-0 whitespace-nowrap text-gray-500">
                      {compact(c.value)} · {formatPercent(c.percentage)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400"
                      style={{ width: `${Math.min(100, c.percentage ?? 0)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{c.qty} terjual</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
          <CardHeader icon={CreditCard} title="Metode Pembayaran" desc="Porsi pendapatan per metode" />
          {byMethod.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Belum ada data.</p>
          ) : (
            <>
              <div className="flex h-4 overflow-hidden rounded-full bg-gray-100">
                {byMethod.map((m) => (
                  <div
                    key={m.code}
                    className={m.color}
                    style={{ width: `${m.percentage}%` }}
                    title={`${m.name}: ${rupiah(m.value)}`}
                  />
                ))}
              </div>
              <ul className="mt-6 space-y-3">
                {byMethod.map((m) => (
                  <li key={m.code} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-semibold text-gray-800">
                      <span className={`h-3 w-3 rounded-full ${m.color}`} />
                      {m.name}
                    </span>
                    <span className="shrink-0 text-right text-gray-500">
                      {rupiah(m.value)} · {formatPercent(m.percentage)}
                      <span className="block text-xs text-gray-400">{m.transactions} transaksi</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Riwayat transaksi */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">Riwayat Transaksi</h2>
            <p className="text-sm text-gray-500">{totalItems} transaksi pada periode ini</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <div className="relative min-w-[200px] flex-1 lg:w-64 lg:flex-none">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari no. transaksi atau pelanggan"
                className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div className="relative">
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="appearance-none rounded-xl border border-transparent bg-gray-100 py-2.5 pl-4 pr-10 text-sm text-gray-700 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="Semua">Semua metode</option>
                {methodOptions.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>

        {isTxLoading && transactions.length === 0 ? (
          <p className="px-6 pb-12 pt-4 text-center text-sm text-gray-500">Memuat transaksi...</p>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <ReceiptText className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Transaksi tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci, metode, atau periode.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">No. Transaksi</th>
                  <th className="px-4 py-3 font-semibold">Waktu</th>
                  <th className="px-4 py-3 font-semibold">Pelanggan</th>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Metode</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((t) => {
                  const when = fullDateTime(t.created_at);
                  const status = orderStatus(t);
                  const cancelled = status.label === "Dibatalkan";
                  return (
                    <tr key={t.id} className="transition hover:bg-blue-50/40">
                      <td className="px-6 py-4 font-semibold text-gray-800">{t.order_number}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-gray-600">
                        {when.date}
                        <span className="block text-xs text-gray-400">{when.time}</span>
                      </td>
                      <td className="px-4 py-4 text-gray-600">{t.customer || "-"}</td>
                      <td className="max-w-[220px] truncate px-4 py-4 text-gray-600">
                        {t.items.map((i) => `${i.product_name} ×${i.qty}`).join(", ") || "-"}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                          {t.payment_method_name}
                        </span>
                      </td>
                      <td
                        className={
                          cancelled
                            ? "whitespace-nowrap px-4 py-4 font-semibold text-gray-400 line-through"
                            : "whitespace-nowrap px-4 py-4 font-semibold text-gray-800"
                        }
                      >
                        {rupiah(t.total)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row print:hidden">
          <p className="text-sm text-gray-500">
            Menampilkan{" "}
            <span className="font-semibold text-gray-800">
              {from}–{to}
            </span>{" "}
            dari <span className="font-semibold text-gray-800">{totalItems}</span> transaksi
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="px-3 text-sm text-gray-500">
              Halaman <span className="font-semibold text-gray-800">{currentPage}</span> dari{" "}
              <span className="font-semibold text-gray-800">{totalPages}</span>
            </span>

            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(currentPage + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}