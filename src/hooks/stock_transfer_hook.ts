import { useState, type FormEvent } from "react";
import {
  useGetStockTransfersQuery,
  useCreateStockTransferMutation,
  useSendStockTransferMutation,
  useReceiveStockTransferMutation,
  useCancelStockTransferMutation,
} from "../features/stock_transfer/stockTransferApi";
import { useGetProductsQuery } from "../features/product/productApi";
import { useGetHeaderStoresQuery } from "../features/store/storeApi";
import type {
  CreateStockTransferItemDto,
  StockTransfer,
  StockTransferListParams,
  StockTransferStatus,
} from "../types/dto_stock_transfer";
import { useDebounce } from "../utils/useDebounce";
import { useAppDispatch } from "../store/hooks";
import { stockApi } from "../features/stock/stockApi";

export const PAGE_SIZE = 10;

/** Batas jumlah toko yang dimuat untuk pilihan tujuan (tanpa pagination). */
const STORE_LIMIT = 100;

export type StatusFilter = "ALL" | StockTransferStatus;

export interface Option {
  value: number;
  label: string;
}

export interface Notice {
  type: "success" | "error";
  text: string;
}

/** Satu baris produk di form pembuatan transfer. */
export interface ItemForm {
  product_id: string;
  quantity: string;
}

export interface CreateForm {
  from_store_id: string;
  to_store_id: string;
  notes: string;
  items: ItemForm[];
}

const emptyItem: ItemForm = { product_id: "", quantity: "" };

const emptyForm: CreateForm = {
  from_store_id: "",
  to_store_id: "",
  notes: "",
  items: [{ ...emptyItem }],
};

// ===== helpers =====
const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
const isValidId = (n: number) => Number.isInteger(n) && n >= 1;
const isValidCount = (n: number) => Number.isInteger(n) && n >= 1;

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

const rangeOf = (current: number, size: number, total: number) => ({
  from: total === 0 ? 0 : (current - 1) * size + 1,
  to: Math.min(current * size, total),
});

export const formatDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

export const STATUS_LABEL: Record<StockTransferStatus, string> = {
  PENDING: "Menunggu Dikirim",
  IN_TRANSIT: "Dalam Perjalanan",
  RECEIVED: "Diterima",
  CANCELLED: "Dibatalkan",
};

export function useStockTransfer() {
  // ===== UI state =====
  const dispatch = useAppDispatch();
  const [notice, setNotice] = useState<Notice | null>(null);

  // Daftar dokumen
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  // Form pembuatan
  const [form, setForm] = useState<CreateForm>({
    ...emptyForm,
    items: [{ ...emptyItem }],
  });

  // Dialog penerimaan
  const [receiveTarget, setReceiveTarget] = useState<StockTransfer | null>(null);
  const [receiveQty, setReceiveQty] = useState<Record<number, string>>({});

  // Dialog pembatalan
  const [cancelTarget, setCancelTarget] = useState<StockTransfer | null>(null);

  const debouncedSearch = useDebounce(search.trim());

  // ===== API: data =====
  const listParams: StockTransferListParams = {
    page,
    page_size: PAGE_SIZE,
    order_by: "created_at",
    order_direction: "desc",
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
  };

  const listQuery = useGetStockTransfersQuery(listParams);
  const transfers = listQuery.data?.data ?? [];
  const totalItems = listQuery.data?.pagination.total_items ?? 0;
  const totalPages = listQuery.data?.pagination.total_pages ?? 0;
  const currentPage = listQuery.data?.pagination.current_page ?? page;
  const { from, to } = rangeOf(currentPage, PAGE_SIZE, totalItems);

  const storesQuery = useGetHeaderStoresQuery({
    page: 1,
    page_size: STORE_LIMIT,
    order_by: "id",
    order_direction: "asc",
    // MANAGER butuh seluruh toko milik owner untuk transfer antar toko.
    for_transfer: true,
  });
  const storeOptions: Option[] = (storesQuery.data?.data ?? []).map((s) => ({
    value: s.id,
    label: s.name_store,
  }));

  // Produk milik toko asal yang dipilih di form
  const fromStore = num(form.from_store_id);
  const productsQuery = useGetProductsQuery(
    {
      page: 1,
      page_size: 100,
      order_by: "name",
      order_direction: "asc",
      ...(isValidId(fromStore) ? { store_id: fromStore } : {}),
    },
    { skip: !isValidId(fromStore) }
  );
  const productOptions: Option[] = (productsQuery.data?.data ?? []).map((p) => ({
    value: p.id,
    label: p.name
      ? `${p.name}${p.sku ? ` — ${p.sku}` : ""}`
      : `Produk #${p.id}`,
  }));

  // ===== API: mutasi =====
  const [createTransfer, createState] = useCreateStockTransferMutation();
  const [sendTransfer, sendState] = useSendStockTransferMutation();
  const [receiveTransfer, receiveState] = useReceiveStockTransferMutation();
  const [cancelTransfer, cancelState] = useCancelStockTransferMutation();

  // ===== Form actions =====
  const patch = (values: Partial<CreateForm>) =>
    setForm((f) => ({ ...f, ...values }));

  const patchItem = (index: number, values: Partial<ItemForm>) =>
    setForm((f) => ({
      ...f,
      items: f.items.map((item, i) =>
        i === index ? { ...item, ...values } : item
      ),
    }));

  const addItem = () =>
    setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }));

  const removeItem = (index: number) =>
    setForm((f) => ({
      ...f,
      items:
        f.items.length === 1
          ? [{ ...emptyItem }]
          : f.items.filter((_, i) => i !== index),
    }));

  const resetForm = () => {
    setForm({ ...emptyForm, items: [{ ...emptyItem }] });
  };

  /**
   * Validasi form sebelum dikirim ke server.
   * Mengembalikan pesan error pertama, atau `null` bila valid.
   */
  const validate = (): string | null => {
    const from = num(form.from_store_id);
    const to = num(form.to_store_id);

    if (!isValidId(from)) return "Pilih toko asal terlebih dahulu.";
    if (!isValidId(to)) return "Pilih toko tujuan terlebih dahulu.";
    if (from === to) return "Toko asal dan tujuan tidak boleh sama.";

    const filled = form.items.filter(
      (item) => item.product_id !== "" || item.quantity.trim() !== ""
    );
    if (filled.length === 0) return "Tambahkan minimal satu produk.";

    const seen = new Set<number>();
    for (const item of filled) {
      const productId = num(item.product_id);
      const quantity = num(item.quantity);

      if (!isValidId(productId)) return "Setiap baris harus memilih produk.";
      if (!isValidCount(quantity))
        return "Jumlah harus bilangan bulat minimal 1.";
      if (seen.has(productId))
        return "Produk yang sama tidak boleh muncul dua kali.";
      seen.add(productId);
    }

    return null;
  };

  const submitCreate = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const error = validate();
    if (error) {
      setNotice({ type: "error", text: error });
      return;
    }

    const items: CreateStockTransferItemDto[] = form.items
      .filter((item) => item.product_id !== "" && item.quantity.trim() !== "")
      .map((item) => ({
        product_id: num(item.product_id),
        quantity: num(item.quantity),
      }));

    try {
      const res = await createTransfer({
        from_store_id: num(form.from_store_id),
        to_store_id: num(form.to_store_id),
        notes: form.notes.trim() || undefined,
        items,
      }).unwrap();

      setNotice({
        type: "success",
        text: `Dokumen ${res.data?.reference_number ?? ""} dibuat. Klik "Kirim" untuk mengurangi stok toko asal.`,
      });
      resetForm();
      setPage(1);
    } catch (err) {
      setNotice({
        type: "error",
        text: errorMessage(err, "Gagal membuat dokumen transfer stok."),
      });
    }
  };

  // ===== Dialog: penerimaan =====
  const openReceive = (transfer: StockTransfer) => {
    setNotice(null);
    setReceiveTarget(transfer);
    setReceiveQty(
      Object.fromEntries(
        transfer.items.map((item) => [
          item.product_id,
          String(item.quantity - item.received_quantity),
        ])
      )
    );
  };

  const closeReceive = () => setReceiveTarget(null);

  const patchReceiveQty = (productId: number, value: string) =>
    setReceiveQty((q) => ({ ...q, [productId]: value }));

  /** Jumlah yang belum diterima pada sebuah dokumen. */
  const receiveOutstanding = (transfer: StockTransfer) =>
    transfer.total_quantity - transfer.total_received_quantity;

  const submitReceive = async (e: FormEvent) => {
    e.preventDefault();
    if (!receiveTarget) return;
    setNotice(null);

    for (const item of receiveTarget.items) {
      const remaining = item.quantity - item.received_quantity;
      const value = num(receiveQty[item.product_id] ?? String(remaining));

      if (!Number.isInteger(value) || value < 0) {
        setNotice({
          type: "error",
          text: `Jumlah diterima untuk "${item.product_name || `Produk #${item.product_id}`}" tidak valid.`,
        });
        return;
      }
      if (value > remaining) {
        setNotice({
          type: "error",
          text: `Jumlah diterima melebihi sisa kiriman untuk "${item.product_name || `Produk #${item.product_id}`}".`,
        });
        return;
      }
    }

    const items = receiveTarget.items
      .map((item) => ({
        product_id: item.product_id,
        received_quantity: num(
          receiveQty[item.product_id] ??
            String(item.quantity - item.received_quantity)
        ),
      }))
      .filter((item) => item.received_quantity > 0);

    if (items.length === 0) {
      setNotice({ type: "error", text: "Isi jumlah yang diterima minimal 1." });
      return;
    }

    try {
      const res = await receiveTransfer({
        id: receiveTarget.id,
        data: { items },
      }).unwrap();

      setNotice({
        type: "success",
        text: `Dokumen ${res.data?.reference_number ?? ""} diterima. Stok toko tujuan sudah bertambah.`,
      });
      // Stok toko tujuan berubah: segarkan cache halaman Stok.
      dispatch(
        stockApi.util.invalidateTags([
          { type: "Stock", id: "LIST" },
          { type: "Movement", id: "LIST" },
        ])
      );
      setReceiveTarget(null);
    } catch (err) {
      setNotice({
        type: "error",
        text: errorMessage(err, "Gagal menerima dokumen transfer stok."),
      });
    }
  };

  // ===== Aksi: kirim & batal =====
  const submitSend = async (transfer: StockTransfer) => {
    setNotice(null);
    try {
      const res = await sendTransfer(transfer.id).unwrap();
      setNotice({
        type: "success",
        text: `Dokumen ${res.data?.reference_number ?? ""} dikirim. Stok toko asal sudah dikurangi.`,
      });
      // Stok toko asal berubah: segarkan cache halaman Stok.
      dispatch(
        stockApi.util.invalidateTags([
          { type: "Stock", id: "LIST" },
          { type: "Movement", id: "LIST" },
        ])
      );
    } catch (err) {
      setNotice({
        type: "error",
        text: errorMessage(err, "Gagal mengirim dokumen transfer stok."),
      });
    }
  };

  const submitCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setNotice(null);

    try {
      const res = await cancelTransfer(cancelTarget.id).unwrap();
      setNotice({
        type: "success",
        text: `Dokumen ${res.data?.reference_number ?? ""} dibatalkan.`,
      });
      setCancelTarget(null);
    } catch (err) {
      setNotice({
        type: "error",
        text: errorMessage(err, "Gagal membatalkan dokumen transfer stok."),
      });
    }
  };

  return {
    // daftar
    transfers,
    loading: listQuery.isLoading,
    fetching: listQuery.isFetching,
    error: listQuery.isError,
    refetch: listQuery.refetch,
    currentPage,
    totalItems,
    totalPages,
    from,
    to,
    goToPage: setPage,
    search,
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    statusFilter,
    setStatusFilter: (v: StatusFilter) => {
      setStatusFilter(v);
      setPage(1);
    },

    // form
    form,
    patch,
    patchItem,
    addItem,
    removeItem,
    resetForm,
    storeOptions,
    storeLoading: storesQuery.isLoading,
    productOptions,
    productLoading: productsQuery.isLoading || productsQuery.isFetching,
    submitCreate,
    creating: createState.isLoading,

    // dialog penerimaan
    receiveTarget,
    receiveQty,
    patchReceiveQty,
    receiveOutstanding,
    openReceive,
    closeReceive,
    submitReceive,
    receiving: receiveState.isLoading,

    // dialog pembatalan
    cancelTarget,
    setCancelTarget,
    submitCancel,
    cancelling: cancelState.isLoading,

    // aksi lain
    submitSend,
    sending: sendState.isLoading,

    notice,
  };
}

export type StockTransferCtx = ReturnType<typeof useStockTransfer>;
