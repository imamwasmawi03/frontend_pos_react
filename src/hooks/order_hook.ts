import { useEffect, useState } from "react";
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  OrderListParams,
} from "../types/dto_order";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
// Keep this path identical to your real file name (oderApi.ts or orderApi.ts)
import { useGetOrdersQuery } from "../features/order/oderApi";

export const PAGE_SIZE = 10;

// Adjust to the status values used by your backend
export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "PENDING", label: "Menunggu" },
  { value: "PROCESSING", label: "Diproses" },
  { value: "SHIPPED", label: "Dikirim" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

export const PAYMENT_STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "UNPAID", label: "Belum Dibayar" },
  { value: "PAID", label: "Lunas" },
  { value: "REFUNDED", label: "Dikembalikan" },
  { value: "FAILED", label: "Gagal" },
];

// "" means "All"
export interface OrderFilter {
  status: OrderStatus | "";
  payment_status: PaymentStatus | "";
  start_date: string;
  end_date: string;
}

export const emptyFilter: OrderFilter = {
  status: "",
  payment_status: "",
  start_date: "",
  end_date: "",
};

export const isCompletedStatus = (v: string | null | undefined) =>
  String(v ?? "").toUpperCase() === "COMPLETED";

export const isPaidStatus = (v: string | null | undefined) =>
  String(v ?? "").toUpperCase() === "PAID";

// "14500" -> "Rp 14.500"
export const formatRupiah = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);
};

// ISO string -> "25 Nov 2026, 12.18"
export const formatDateTime = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
};

// Total quantity of items in one order
export const countItems = (o: Order): number =>
  o.items.reduce((sum: number, it: OrderItem) => sum + it.qty, 0);

export function useOrder() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("table");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<OrderFilter>({ ...emptyFilter });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const debouncedQuery = useDebounce(query.trim());

  // Store selected in the header (null = all stores)
  const { storeId } = useStoreId();

  useEffect(() => {
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const params: OrderListParams = {
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "created_at",
    order_direction: "desc",
    ...(storeId !== null ? { store_id: storeId } : {}),
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.payment_status ? { payment_status: filter.payment_status } : {}),
    ...(filter.start_date ? { start_date: filter.start_date } : {}),
    ...(filter.end_date ? { end_date: filter.end_date } : {}),
  };

  // Status order bisa berubah dari halaman lain (mis. pelunasan hutang),
  // jadi daftar pesanan selalu diambil ulang saat halaman dibuka.
  const { data, isLoading, isFetching, isError, refetch } =
    useGetOrdersQuery(params, { refetchOnMountOrArgChange: true });

  const orders: Order[] = data?.data ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;

  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  // Sum of the orders on the current page
  const pageTotal = orders.reduce(
    (sum: number, o: Order) => sum + Number(o.total || 0),
    0
  );

  const hasActiveFilter =
    filter.status !== "" ||
    filter.payment_status !== "" ||
    filter.start_date !== "" ||
    filter.end_date !== "";

  // ===== Handlers =====
  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const updateFilter = (patch: Partial<OrderFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const resetFilter = () => {
    setFilter({ ...emptyFilter });
    setQuery("");
    setPage(1);
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const openDetail = (o: Order) => setSelectedOrder(o);
  const closeDetail = () => setSelectedOrder(null);

  return {
    // data
    orders,
    pagination,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    pageTotal,
    // status
    isLoading,
    isFetching,
    isError,
    refetch,
    // ui state
    view,
    setView,
    query,
    filter,
    hasActiveFilter,
    selectedOrder,
    // handlers
    handleSearch,
    updateFilter,
    resetFilter,
    goToPage,
    openDetail,
    closeDetail,
  };
}