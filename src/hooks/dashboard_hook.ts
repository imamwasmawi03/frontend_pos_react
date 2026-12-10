import { useMemo, useState } from "react";
import {
  useGetDashboardSummaryQuery,
  useGetSalesTrendQuery,
  useGetStorePerformanceQuery,
} from "../features/dashboard/dashboardApi";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";
import type { DashboardParams } from "../types/dto_dashboard";
import { useGetStocksQuery } from "../features/stock/stockApi";

export type PeriodKey = "7" | "30" | "90";

export const PERIODS: { key: PeriodKey; label: string; days: number }[] = [
  { key: "7", label: "7 Hari", days: 7 },
  { key: "30", label: "30 Hari", days: 30 },
  { key: "90", label: "90 Hari", days: 90 },
];

// Warna donut chart per toko (diulang bila toko lebih banyak dari warna).
const DONUT_COLORS = ["#1d4ed8", "#2563eb", "#60a5fa", "#93c5fd", "#dbeafe"];

/** Jumlah baris stok menipis yang ditampilkan di Beranda. */
const LOW_STOCK_LIMIT = 5;

const pad = (n: number) => String(n).padStart(2, "0");

// Format YYYY-MM-DD berdasarkan tanggal lokal browser.
const toISODate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Rentang tanggal N hari terakhir (termasuk hari ini).
function rangeForDays(days: number): { start_date: string; end_date: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return { start_date: toISODate(start), end_date: toISODate(end) };
}

// Angka rupiah panjang -> ringkas untuk kartu stat (mis. "Rp 48,5 Jt").
export function formatCompactRupiah(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "Rp 0";
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  if (n >= 1_000) return `Rp ${(n / 1_000).toFixed(0)} Rb`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

export function formatRupiah(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "Rp 0";
  return `Rp ${Math.round(n).toLocaleString("id-ID")}`;
}

// null = backend tidak punya data pembanding (belum bisa dihitung).
export type FormattedChange = { text: string; up: boolean; hasData: boolean };

// "18.5" -> { text: "+18,5%", up: true }; null -> { text: "—", up: false, hasData: false }
export function formatChange(percentage: number | null): FormattedChange {
  if (percentage === null || percentage === undefined || Number.isNaN(percentage)) {
    return { text: "—", up: false, hasData: false };
  }
  const sign = percentage > 0 ? "+" : "";
  const text = `${sign}${percentage.toFixed(1).replace(".", ",")}%`;
  return { text, up: percentage >= 0, hasData: true };
}

// Persen dari API (number). Null-safe agar tidak error saat data kosong.
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toFixed(1).replace(".", ",")}%`;
}

export function useDashboard() {
  const { isOwner } = useSession();
  const { storeId: selectedStoreId } = useStoreId(); // null = semua toko
  // Beranda OWNER selalu menampilkan seluruh toko miliknya, terlepas dari
  // filter toko di header.
  const storeId = isOwner ? null : selectedStoreId;
  const [periodKey, setPeriodKey] = useState<PeriodKey>("7");

  const period = PERIODS.find((p) => p.key === periodKey) ?? PERIODS[0];
  const range = useMemo(() => rangeForDays(period.days), [period.days]);

  const params: DashboardParams = {
    store_id: storeId ?? undefined,
    start_date: range.start_date,
    end_date: range.end_date,
  };

  const summaryQuery = useGetDashboardSummaryQuery(params);
  const performanceQuery = useGetStorePerformanceQuery(params);
  const trendQuery = useGetSalesTrendQuery(params);

  // Produk yang stoknya sudah menyentuh/di bawah batas minimum.
  // Ikut filter toko di header agar angkanya konsisten dengan halaman lain.
  const lowStockQuery = useGetStocksQuery({
    page: 1,
    page_size: LOW_STOCK_LIMIT,
    low_stock: true,
    order_by: "stock",
    order_direction: "asc",
    ...(storeId ? { store_id: storeId } : {}),
  });

  const summary = summaryQuery.data?.data ?? null;
  const performance = performanceQuery.data?.data ?? [];
  const trend = trendQuery.data?.data ?? null;

  // Data untuk AreaChart: { day, sales }
  const salesData = useMemo(
    () =>
      (trend?.points ?? []).map((p) => ({
        day: p.day,
        date: p.date,
        sales: p.sales_million,
      })),
    [trend]
  );

  // Data untuk PieChart: { name, value, color }
  const storeData = useMemo(
    () =>
      (summary?.store_contributions ?? []).map((c, i) => ({
        name: c.store_name,
        value: c.percentage,
        total_sales: c.total_sales,
        color: DONUT_COLORS[i % DONUT_COLORS.length],
      })),
    [summary]
  );

  // Kartu statistik siap tampil.
  const stats = useMemo(
    () => [
      {
        key: "sales",
        label: "Total Penjualan",
        value: summary ? formatCompactRupiah(summary.total_sales) : "-",
        change: formatChange(summary?.sales_change_percentage ?? null),
        featured: true,
      },
      {
        key: "orders",
        label: "Total Order",
        value: summary ? summary.total_orders.toLocaleString("id-ID") : "-",
        change: formatChange(summary?.orders_change_percentage ?? null),
        featured: false,
      },
      {
        key: "products",
        label: "Produk Terjual",
        value: summary ? summary.products_sold.toLocaleString("id-ID") : "-",
        change: formatChange(summary?.products_change_percentage ?? null),
        featured: false,
      },
      {
        key: "stores",
        // total_stores = jumlah toko yang boleh dilihat user (mengikuti filter store_id).
        label: "Jumlah Toko",
        value: summary ? summary.total_stores.toLocaleString("id-ID") : "-",
        // API tidak menyediakan pembanding jumlah toko -> tanpa badge.
        change: formatChange(null),
        featured: false,
      },
    ],
    [summary]
  );

  // Total penjualan semua toko (tidak terpengaruh filter toko) dalam juta Rupiah.
  const allStoresSalesMillion = summary?.total_sales_all_stores_million ?? 0;

  // Stok menipis (maks. 5 baris untuk kartu Beranda).
  const lowStock = lowStockQuery.data?.data ?? [];
  const lowStockTotal = lowStockQuery.data?.pagination.total_items ?? 0;

  /** Nama toko untuk label "Toko #id" saat melihat semua toko. */
  const storeNameById = useMemo(() => {
    const map = new Map<number, string>();
    // Depend pada data query (stabil antar render), bukan array turunannya.
    for (const s of performanceQuery.data?.data ?? []) {
      map.set(s.store_id, s.store_name);
    }
    return map;
  }, [performanceQuery.data]);

  return {
    // state
    storeId,
    periodKey,
    setPeriodKey,
    periodLabel: period.label,
    // data
    summary,
    stats,
    allStoresSalesMillion,
    salesData,
    storeData,
    stores: performance,
    // stok menipis
    lowStock,
    lowStockTotal,
    lowStockLoading: lowStockQuery.isLoading,
    lowStockFetching: lowStockQuery.isFetching,
    lowStockError: lowStockQuery.isError,
    refetchLowStock: lowStockQuery.refetch,
    storeNameById,
    // status
    isLoading:
      summaryQuery.isLoading || performanceQuery.isLoading || trendQuery.isLoading,
    isFetching:
      summaryQuery.isFetching || performanceQuery.isFetching || trendQuery.isFetching,
    isError:
      summaryQuery.isError || performanceQuery.isError || trendQuery.isError,
    refetch: () => {
      summaryQuery.refetch();
      performanceQuery.refetch();
      trendQuery.refetch();
      lowStockQuery.refetch();
    },
  };
}