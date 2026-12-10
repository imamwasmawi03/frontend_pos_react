import { useMemo, useState } from "react";
import {
  useGetReportQuery,
  useGetReportTransactionsQuery,
} from "../features/report/reportApi";
import { useStoreId } from "../context/StoreContext";
import { useDebounce } from "../utils/useDebounce";

export const PERIODS: { label: string; days: number }[] = [
  { label: "7 Hari", days: 7 },
  { label: "14 Hari", days: 14 },
  { label: "30 Hari", days: 30 },
];

export const PAGE_SIZE = 8;

// Warna untuk segmen metode pembayaran.
const METHOD_COLORS = ["bg-blue-700", "bg-blue-500", "bg-blue-300", "bg-gray-300"];
const fallbackMethodColor = "bg-gray-200";

// ===== Formatter =====
export function rupiah(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

// "Rp 48.500.000" -> "48,5 jt" (untuk tulisan ringkas)
export function compact(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".0", "").replace(".", ",")} jt`;
  return `${Math.round(n / 1_000)} rb`;
}

// Persen dari API (number). Null-safe agar tidak error saat data kosong.
export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits).replace(".", ",")}%`;
}

export function useReport() {
  const { storeId } = useStoreId(); // null = semua toko
  const [days, setDays] = useState(7);
  const [methodFilter, setMethodFilter] = useState("Semua");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebounce(query.trim());

  const range = { store_id: storeId ?? undefined, days };

  const reportQuery = useGetReportQuery(range);

  const txParams = {
    store_id: storeId ?? undefined,
    days,
    search: debouncedQuery,
    payment_method_id: methodFilter === "Semua" ? undefined : methodFilter,
    page,
    page_size: PAGE_SIZE,
  };
  const txQuery = useGetReportTransactionsQuery(txParams);

  const data = reportQuery.data?.data ?? null;
  const transactions = txQuery.data?.data ?? [];
  const pagination = txQuery.data?.pagination;

  // Kartu ringkasan siap tampil (dengan persentase pertumbuhan).
  const stats = useMemo(() => {
    const s = data?.summary;
    return [
      {
        key: "sales",
        label: "Total Penjualan",
        value: s ? rupiah(s.total_sales) : "-",
        change: s?.sales_change_percentage ?? null,
        featured: true,
      },
      {
        key: "transactions",
        label: "Transaksi Lunas",
        value: s ? s.total_transactions.toLocaleString("id-ID") : "-",
        change: s?.transactions_change_percentage ?? null,
        featured: false,
      },
      {
        key: "average",
        label: "Rata-rata Transaksi",
        value: s ? rupiah(s.average_transaction) : "-",
        change: s?.average_change_percentage ?? null,
        featured: false,
      },
      {
        key: "products",
        label: "Produk Terjual",
        value: s ? s.products_sold.toLocaleString("id-ID") : "-",
        change: s?.products_change_percentage ?? null,
        featured: false,
      },
    ];
  }, [data]);

  // Data per-hari untuk bar chart.
  const daily = useMemo(
    () =>
      (data?.daily ?? []).map((d) => ({
        date: d.date,
        value: Number(d.total_sales),
        orders: d.total_orders,
      })),
    [data]
  );
  const maxDaily = Math.max(1, ...daily.map((d) => d.value));

  // Produk terlaris (sudah terurut dari backend, maks 5).
  const topProducts = data?.top_products ?? [];
  const maxProduct = Math.max(1, ...topProducts.map((p) => Number(p.revenue)));

  // Kategori & metode pembayaran siap tampil. `percentage` memakai nilai dari
  // API (persen dari total pendapatan periode) agar sama dengan backend.
  const categories = useMemo(
    () =>
      (data?.categories ?? []).map((c) => ({
        id: c.category_id,
        name: c.category_name,
        value: Number(c.revenue),
        qty: c.quantity,
        percentage: c.percentage,
      })),
    [data]
  );

  const byMethod = useMemo(
    () =>
      (data?.payment_methods ?? []).map((m, i) => ({
        code: m.payment_method_id,
        name: m.payment_method_name,
        value: Number(m.revenue),
        transactions: m.transactions,
        percentage: m.percentage,
        color: METHOD_COLORS[i % METHOD_COLORS.length] ?? fallbackMethodColor,
      })),
    [data]
  );

  // Opsi filter metode untuk dropdown (dari data laporan).
  const methodOptions = (data?.payment_methods ?? []).map((m) => ({
    code: m.payment_method_id,
    name: m.payment_method_name,
  }));

  // Pagination (pakai page_size dari API, bukan konstanta lokal).
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;
  const pageSize = pagination?.page_size ?? PAGE_SIZE;
  const from = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);

  // Rentang periode aktual dari API, mis. "1 Nov 2026 – 7 Nov 2026".
  const shortDate = (iso: string) => {
    const d = new Date(`${iso}T00:00:00`);
    return isNaN(d.getTime())
      ? iso
      : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  };
  const rangeLabel = data ? `${shortDate(data.start_date)} – ${shortDate(data.end_date)}` : "";

  const selectPeriod = (d: number) => {
    setDays(d);
    setPage(1);
  };

  return {
    // state
    storeId,
    days,
    methodFilter,
    query,
    page: currentPage,
    // data
    data,
    stats,
    daily,
    maxDaily,
    topProducts,
    maxProduct,
    categories,
    byMethod,
    methodOptions,
    transactions,
    rangeLabel,
    // pagination
    currentPage,
    totalItems,
    totalPages,
    from,
    to,
    // status
    isLoading: reportQuery.isLoading,
    isTxLoading: txQuery.isLoading,
    isError: reportQuery.isError || txQuery.isError,
    refetch: () => {
      reportQuery.refetch();
      txQuery.refetch();
    },
    // handlers
    selectPeriod,
    setMethodFilter: (v: string) => {
      setMethodFilter(v);
      setPage(1);
    },
    setQuery: (v: string) => {
      setQuery(v);
      setPage(1);
    },
    goToPage: (n: number) => {
      if (n >= 1 && n <= totalPages) setPage(n);
    },
  };
}