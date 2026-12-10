import { useMemo, useState } from "react";
import {
  Banknote,
  BarChart3,
  Boxes,
  Building2,
  Calculator,
  Coins,
  CreditCard,
  Download,
  Loader2,
  Percent,
  Printer,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import {
  useGetInventoryValuationQuery,
  useGetOwnerReportQuery,
} from "../../features/owner_report/ownerReportApi";
import { useGetStoresQuery } from "../../features/store/storeApi";
import {
  numberId,
  percentId,
  rupiah,
  type OwnerBestProductRow,
  type OwnerDailyPoint,
  type OwnerReportParams,
  type StoreSalesRow,
} from "../../types/dto_owner_report";

const PERIODS: { label: string; days: number }[] = [
  { label: "7 Hari", days: 7 },
  { label: "14 Hari", days: 14 },
  { label: "30 Hari", days: 30 },
  { label: "90 Hari", days: 90 },
];

function SectionHeader({
  icon: Icon,
  title,
  desc,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="text-base font-semibold leading-tight text-gray-800">{title}</h2>
        <p className="text-xs text-gray-500">{desc}</p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  featured,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  featured?: boolean;
  tone?: "positive" | "negative";
}) {
  const valueColor = featured
    ? "text-white"
    : tone === "positive"
      ? "text-emerald-600"
      : tone === "negative"
        ? "text-red-500"
        : "text-gray-900";

  return (
    <div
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
      <div className="relative flex items-start gap-4">
        <div
          className={
            featured
              ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white"
              : "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600"
          }
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>{label}</p>
          <p className={`truncate text-xl font-bold ${valueColor}`}>{value}</p>
          {hint && (
            <p className={featured ? "text-xs text-blue-100" : "text-xs text-gray-400"}>{hint}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfitRow({
  label,
  value,
  strong,
  negative,
  indent,
}: {
  label: string;
  value: string;
  strong?: boolean;
  negative?: boolean;
  indent?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between border-b border-gray-100 py-2 text-sm ${indent ? "pl-4" : ""}`}
    >
      <span className={strong ? "font-semibold text-gray-800" : "text-gray-600"}>{label}</span>
      <span
        className={
          strong
            ? "font-bold text-gray-900"
            : negative
              ? "font-medium text-red-500"
              : "font-medium text-gray-700"
        }
      >
        {negative && value !== "Rp 0" ? `- ${value}` : value}
      </span>
    </div>
  );
}

function DailyChart({ daily }: { daily: OwnerDailyPoint[] }) {
  const max = Math.max(...daily.map((d) => Number(d.gross_sales) || 0), 1);
  const step = daily.length <= 7 ? 1 : daily.length <= 14 ? 2 : daily.length <= 31 ? 3 : 7;

  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {daily.map((point, index) => {
          const height = Math.max((Number(point.gross_sales) || 0) / max, 0.02);
          return (
            <div key={point.date} className="group flex h-full flex-1 flex-col justify-end">
              <div
                className="relative rounded-t-md bg-gradient-to-t from-blue-600 to-blue-400 transition hover:from-blue-700 hover:to-blue-500"
                style={{ height: `${height * 100}%` }}
                title={`${point.date}: ${rupiah(point.gross_sales)} (${point.transactions} transaksi)`}
              />
              {index % step === 0 && (
                <span className="mt-1 truncate text-center text-[10px] text-gray-400">
                  {point.date.slice(8, 10)}/{point.date.slice(5, 7)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function buildCsv(rows: StoreSalesRow[], summaryRows: [string, string][]): string {
  const header = [
    "Toko",
    "Penjualan Bruto",
    "Retur",
    "Penjualan Bersih",
    "HPP",
    "Laba Kotor",
    "Beban",
    "Laba Bersih",
    "Transaksi",
    "Item Terjual",
  ];
  const body = rows.map((r) => [
    r.store_name,
    r.gross_sales,
    r.returns_amount,
    r.net_sales,
    r.cogs,
    r.gross_profit,
    r.expenses,
    r.net_profit,
    String(r.transactions),
    String(r.items_sold),
  ]);
  const summary = ["", ""];
  const all = [header, ...body, summary, ...summaryRows.map(([k, v]) => [k, v])];
  return all
    .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");
}

export default function OwnerReport() {
  const [days, setDays] = useState(30);
  const [custom, setCustom] = useState<{ start: string; end: string } | null>(null);
  const [storeFilter, setStoreFilter] = useState<number | undefined>(undefined);

  const { data: storeData } = useGetStoresQuery({ page_size: 100 });
  const stores = storeData?.data ?? [];

  const params: OwnerReportParams =
    custom?.start && custom?.end
      ? { store_id: storeFilter, start_date: custom.start, end_date: custom.end }
      : { store_id: storeFilter, days };

  const {
    data: reportRes,
    isLoading,
    isFetching,
    isError,
  } = useGetOwnerReportQuery(params);
  const { data: inventoryRes, isLoading: inventoryLoading } = useGetInventoryValuationQuery({
    store_id: storeFilter,
  });

  const report = reportRes?.data;
  const inventory = inventoryRes?.data;

  const kpis = useMemo(() => {
    if (!report) return [];
    const p = report.profit_loss;
    return [
      {
        label: "Penjualan Bruto",
        value: rupiah(p.gross_sales),
        hint: `${numberId(report.totals.transactions)} transaksi`,
        icon: ReceiptText,
        featured: true,
      },
      {
        label: "Penjualan Bersih",
        value: rupiah(p.net_sales),
        hint: `Retur ${rupiah(p.returns_amount)}`,
        icon: Banknote,
      },
      { label: "HPP / COGS", value: rupiah(p.cogs), hint: "Harga pokok penjualan", icon: Boxes },
      {
        label: "Laba Kotor",
        value: rupiah(p.gross_profit),
        hint: `Margin ${percentId(p.gross_margin_percent)}`,
        icon: TrendingUp,
        tone: "positive" as const,
      },
      {
        label: "Laba Bersih",
        value: rupiah(p.net_profit),
        hint: `Margin ${percentId(p.net_margin_percent)}`,
        icon: Coins,
        tone: (Number(p.net_profit) >= 0 ? "positive" : "negative") as "positive" | "negative",
      },
      {
        label: "Beban Operasional",
        value: rupiah(p.expenses),
        hint: "Pengeluaran toko",
        icon: Wallet,
      },
    ];
  }, [report]);

  const downloadCsv = () => {
    if (!report) return;
    const p = report.profit_loss;
    const csv = buildCsv(report.stores, [
      ["Penjualan Bruto", p.gross_sales],
      ["Retur", p.returns_amount],
      ["Penjualan Bersih", p.net_sales],
      ["HPP", p.cogs],
      ["Laba Kotor", p.gross_profit],
      ["Beban", p.expenses],
      ["Laba Bersih", p.net_profit],
    ]);
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-owner-${report.start_date}-${report.end_date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      {/* Judul + filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Laporan Owner</h1>
          <p className="text-sm text-gray-500">
            Konsolidasi seluruh toko: penjualan, laba rugi, arus kas, dan valuasi stok
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1">
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => {
                  setDays(p.days);
                  setCustom(null);
                }}
                className={
                  !custom && days === p.days
                    ? "rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 shadow-sm"
                    : "rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                }
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            value={storeFilter ?? ""}
            onChange={(e) => setStoreFilter(e.target.value ? Number(e.target.value) : undefined)}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="">Semua Toko</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_store}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={custom?.start ?? ""}
            onChange={(e) =>
              setCustom({ start: e.target.value, end: custom?.end || e.target.value })
            }
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <input
            type="date"
            value={custom?.end ?? ""}
            onChange={(e) =>
              setCustom({ start: custom?.start || e.target.value, end: e.target.value })
            }
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />

          <button
            type="button"
            onClick={downloadCsv}
            disabled={!report}
            className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-gray-200 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-gray-200 transition hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" /> Cetak
          </button>
        </div>
      </div>

      {report && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-600">
            {report.start_date} s/d {report.end_date}
          </span>
          <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-600">
            {report.consolidated
              ? `Konsolidasi ${report.totals.store_count} toko`
              : "1 toko"}
          </span>
          {isFetching && (
            <span className="flex items-center gap-1 text-blue-600">
              <Loader2 className="h-3 w-3 animate-spin" /> memperbarui...
            </span>
          )}
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" /> Memuat laporan konsolidasi...
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          Gagal memuat laporan. Pastikan Anda login sebagai OWNER lalu coba lagi.
        </div>
      )}

      {report && (
        <>
          {/* KPI */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {kpis.map((kpi) => (
              <StatCard key={kpi.label} {...kpi} />
            ))}
          </div>

          {/* Laba rugi detail */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
              <SectionHeader
                icon={Calculator}
                title="Laba Rugi"
                desc="Ringkasan profit & loss periode terpilih"
              />
              <ProfitRow label="Penjualan bruto" value={rupiah(report.profit_loss.gross_sales)} />
              <ProfitRow
                label="Retur penjualan"
                value={rupiah(report.profit_loss.returns_amount)}
                negative
                indent
              />
              <ProfitRow label="Penjualan bersih" value={rupiah(report.profit_loss.net_sales)} strong />
              <ProfitRow label="HPP / COGS" value={rupiah(report.profit_loss.cogs)} negative indent />
              <ProfitRow
                label="Laba kotor"
                value={rupiah(report.profit_loss.gross_profit)}
                strong
              />
              <ProfitRow
                label="Beban operasional"
                value={rupiah(report.profit_loss.expenses)}
                negative
                indent
              />
              <ProfitRow label="Laba bersih" value={rupiah(report.profit_loss.net_profit)} strong />
              <p className="mt-3 text-xs text-gray-400">
                Margin bersih {percentId(report.profit_loss.net_margin_percent)} dari penjualan
                bersih.
              </p>
            </div>

            {/* Arus kas */}
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
              <SectionHeader
                icon={Banknote}
                title="Arus Kas"
                desc="Pergerakan kas dari sesi kas & transaksi"
              />
              <ProfitRow label="Saldo awal (opening)" value={rupiah(report.cash_flow.opening)} />
              <ProfitRow label="Penjualan tunai" value={rupiah(report.cash_flow.cash_sales)} />
              <ProfitRow label="Kas masuk" value={rupiah(report.cash_flow.cash_in)} />
              <ProfitRow label="Kas keluar" value={rupiah(report.cash_flow.cash_out)} negative indent />
              <ProfitRow label="Beban kas" value={rupiah(report.cash_flow.expense)} negative indent />
              <ProfitRow label="Refund kas" value={rupiah(report.cash_flow.refund)} negative indent />
              <ProfitRow label="Arus kas bersih" value={rupiah(report.cash_flow.net_cash_flow)} strong />
            </div>

            {/* Metode pembayaran */}
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
              <SectionHeader
                icon={CreditCard}
                title="Metode Pembayaran"
                desc="Distribusi pembayaran periode ini"
              />
              {report.payment_methods.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-400">Belum ada transaksi.</p>
              )}
              <div className="space-y-3">
                {report.payment_methods.map((method) => (
                  <div key={method.payment_method_id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700">
                        {method.payment_method_name}
                        <span className="ml-1 text-xs text-gray-400">
                          ({numberId(method.transactions)}x)
                        </span>
                      </span>
                      <span className="font-semibold text-gray-800">{rupiah(method.revenue)}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${Math.min(method.percentage, 100)}%` }}
                      />
                    </div>
                    <p className="mt-0.5 text-right text-[10px] text-gray-400">
                      {percentId(method.percentage)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tren harian */}
          <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
            <SectionHeader
              icon={BarChart3}
              title="Tren Penjualan Harian"
              desc="Penjualan bruto per hari pada periode terpilih"
            />
            <DailyChart daily={report.daily} />
          </div>

          {/* Penjualan per toko */}
          <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
            <div className="p-6 pb-0">
              <SectionHeader
                icon={Building2}
                title="Penjualan per Toko"
                desc="Perbandingan performa dan laba tiap toko"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Toko</th>
                    <th className="px-4 py-3 text-right font-semibold">Bruto</th>
                    <th className="px-4 py-3 text-right font-semibold">Retur</th>
                    <th className="px-4 py-3 text-right font-semibold">Bersih</th>
                    <th className="px-4 py-3 text-right font-semibold">HPP</th>
                    <th className="px-4 py-3 text-right font-semibold">Laba Kotor</th>
                    <th className="px-4 py-3 text-right font-semibold">Beban</th>
                    <th className="px-4 py-3 text-right font-semibold">Laba Bersih</th>
                    <th className="px-4 py-3 text-right font-semibold">Kontribusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {report.stores.map((store) => (
                    <tr key={store.store_id} className="hover:bg-blue-50/40">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-800">{store.store_name}</p>
                        <p className="text-xs text-gray-400">
                          {numberId(store.transactions)} transaksi · {numberId(store.items_sold)}{" "}
                          item
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right text-gray-700">
                        {rupiah(store.gross_sales)}
                      </td>
                      <td className="px-4 py-4 text-right text-red-500">
                        {rupiah(store.returns_amount)}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-gray-800">
                        {rupiah(store.net_sales)}
                      </td>
                      <td className="px-4 py-4 text-right text-gray-600">{rupiah(store.cogs)}</td>
                      <td className="px-4 py-4 text-right font-semibold text-emerald-600">
                        {rupiah(store.gross_profit)}
                      </td>
                      <td className="px-4 py-4 text-right text-gray-600">{rupiah(store.expenses)}</td>
                      <td
                        className={`px-4 py-4 text-right font-bold ${
                          Number(store.net_profit) >= 0 ? "text-emerald-600" : "text-red-500"
                        }`}
                      >
                        {rupiah(store.net_profit)}
                      </td>
                      <td className="px-4 py-4 text-right text-gray-600">
                        {percentId(store.sales_percentage)}
                      </td>
                    </tr>
                  ))}
                  {report.stores.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-sm text-gray-400">
                        Belum ada penjualan pada periode ini.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-gray-50 text-sm">
                  <tr>
                    <td className="px-6 py-3 font-semibold text-gray-800">Total Konsolidasi</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-800">
                      {rupiah(report.totals.gross_sales)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-red-500">
                      {rupiah(report.totals.returns_amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-800">
                      {rupiah(report.totals.net_sales)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-700">
                      {rupiah(report.profit_loss.cogs)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                      {rupiah(report.profit_loss.gross_profit)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-700">
                      {rupiah(report.profit_loss.expenses)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600">
                      {rupiah(report.profit_loss.net_profit)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-700">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Produk terlaris & kasir */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
              <SectionHeader
                icon={ShoppingBag}
                title="Produk Terlaris"
                desc="10 produk dengan qty terjual terbanyak"
              />
              {report.best_products.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-400">Belum ada produk terjual.</p>
              )}
              <div className="space-y-2">
                {report.best_products.map((product: OwnerBestProductRow, index) => (
                  <div
                    key={product.product_id}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-gray-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {product.product_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {numberId(product.qty)} terjual · profit{" "}
                          {rupiah(product.gross_profit)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-gray-800">
                      {rupiah(product.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
              <SectionHeader
                icon={Users}
                title="Performa Kasir"
                desc="Penjualan yang ditangani tiap kasir"
              />
              {report.cashiers.length === 0 && (
                <p className="py-6 text-center text-sm text-gray-400">Belum ada transaksi.</p>
              )}
              <div className="space-y-2">
                {report.cashiers.map((cashier, index) => (
                  <div
                    key={cashier.user_id}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-gray-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-600">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {cashier.full_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {numberId(cashier.transactions)} transaksi · rata-rata{" "}
                          {rupiah(cashier.average_transaction)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-gray-800">
                      {rupiah(cashier.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Valuasi stok */}
          <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
            <div className="p-6 pb-0">
              <SectionHeader
                icon={Boxes}
                title="Valuasi Stok"
                desc={
                  inventory
                    ? `Nilai persediaan per ${inventory.as_of} (snapshot saat ini)`
                    : "Nilai persediaan saat ini"
                }
              />
              {inventoryLoading && (
                <p className="flex items-center gap-2 pb-4 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Memuat valuasi stok...
                </p>
              )}
              {inventory && (
                <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-2xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Nilai HPP</p>
                    <p className="text-lg font-bold text-gray-900">{rupiah(inventory.cost_value)}</p>
                  </div>
                  <div className="rounded-2xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Nilai Jual</p>
                    <p className="text-lg font-bold text-gray-900">
                      {rupiah(inventory.retail_value)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-600">Potensi Laba</p>
                    <p className="text-lg font-bold text-emerald-700">
                      {rupiah(inventory.potential_profit)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">SKU / Unit</p>
                    <p className="text-lg font-bold text-gray-900">
                      {numberId(inventory.sku_count)} / {numberId(inventory.available_stock)}
                    </p>
                  </div>
                </div>
              )}
            </div>
            {inventory && inventory.stores.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Toko</th>
                      <th className="px-4 py-3 text-right font-semibold">SKU</th>
                      <th className="px-4 py-3 text-right font-semibold">Stok Tersedia</th>
                      <th className="px-4 py-3 text-right font-semibold">Karantina</th>
                      <th className="px-4 py-3 text-right font-semibold">Rusak</th>
                      <th className="px-4 py-3 text-right font-semibold">Nilai HPP</th>
                      <th className="px-4 py-3 text-right font-semibold">Nilai Jual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {inventory.stores.map((row) => (
                      <tr key={row.store_id} className="hover:bg-blue-50/40">
                        <td className="px-6 py-4 font-semibold text-gray-800">{row.store_name}</td>
                        <td className="px-4 py-4 text-right text-gray-700">
                          {numberId(row.sku_count)}
                        </td>
                        <td className="px-4 py-4 text-right text-gray-700">
                          {numberId(row.available_stock)}
                        </td>
                        <td className="px-4 py-4 text-right text-amber-600">
                          {numberId(row.quarantine_stock)}
                        </td>
                        <td className="px-4 py-4 text-right text-red-500">
                          {numberId(row.damaged_stock)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-gray-800">
                          {rupiah(row.cost_value)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-gray-800">
                          {rupiah(row.retail_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="flex items-center gap-2 text-xs text-gray-400">
            <Percent className="h-3.5 w-3.5" />
            HPP dihitung dari harga beli produk saat ini × qty terjual; beban operasional diambil
            dari pengeluaran toko.
          </p>
        </>
      )}
    </DashboardLayout>
  );
}
