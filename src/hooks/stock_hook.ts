import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useGetStocksQuery,
  useGetMovementsQuery,
  useAddStockMutation,
  useReduceStockMutation,
  useAdjustStockMutation,
  useUpdateMinStockMutation,
} from "../features/stock/stockApi";
import { useGetProductsQuery } from "../features/product/productApi";
import type {
  AddStockDto,
  MovementType,
  ReduceReason,
  ReduceStockDto,
  Stock,
} from "../types/dto_stock";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";

export const PAGE_SIZE = 8;
export const MOVEMENT_PAGE_SIZE = 10;

export type TabKey = "add" | "reduce" | "adjust" | "min" | "movement";
export type MovementFilter = "ALL" | MovementType;

export interface Option {
  value: number;
  label: string;
}

export interface Notice {
  type: "success" | "error";
  text: string;
}

export const REASONS: { value: ReduceReason; label: string }[] = [
  { value: "SALE", label: "Penjualan" },
  { value: "DAMAGED", label: "Rusak" },
  { value: "EXPIRED", label: "Kadaluarsa" },
  { value: "LOST", label: "Hilang" },
];

// Form memakai string semua, diubah ke number saat submit
export interface AddForm {
  product_id: string;
  quantity: string;
  min_stock: string;
  reference_id: string;
  notes: string;
}
export interface ReduceForm {
  product_id: string;
  reason: ReduceReason;
  quantity: string;
  reference_id: string;
  notes: string;
}
export interface AdjustForm {
  product_id: string;
  new_stock: string;
  reference_id: string;
  notes: string;
}

const emptyAdd: AddForm = {
  product_id: "",
  quantity: "",
  min_stock: "0",
  reference_id: "",
  notes: "",
};
const emptyReduce: ReduceForm = {
  product_id: "",
  reason: "SALE",
  quantity: "",
  reference_id: "",
  notes: "",
};
const emptyAdjust: AdjustForm = {
  product_id: "",
  new_stock: "",
  reference_id: "",
  notes: "",
};

// ===== helpers =====
const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
const isValidId = (n: number) => Number.isInteger(n) && n >= 1;
const isValidCount = (n: number) => Number.isInteger(n) && n >= 0;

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

export function useStock() {
  // ===== UI state =====
  const [tab, setTabState] = useState<TabKey>("add");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [addForm, setAddForm] = useState<AddForm>({ ...emptyAdd });
  const [reduceForm, setReduceForm] = useState<ReduceForm>({ ...emptyReduce });
  const [adjustForm, setAdjustForm] = useState<AdjustForm>({ ...emptyAdjust });

  // tab Stok Minimum
  const [minQuery, setMinQuery] = useState("");
  const [minPage, setMinPage] = useState(1);
  const [minDraft, setMinDraftState] = useState<Record<number, string>>({});
  const [savingMinId, setSavingMinId] = useState<number | null>(null);

  // tab Movement
  const [movePage, setMovePage] = useState(1);
  const [moveType, setMoveType] = useState<MovementFilter>("ALL");
  const [moveProduct, setMoveProduct] = useState("");

  const debouncedMinQuery = useDebounce(minQuery.trim());

  // Toko yang dipilih di header (null = Semua Toko)
  const { storeId } = useStoreId();
  const storeReady = storeId !== null;
  const storeFilter = storeId !== null ? { store_id: storeId } : {};

  // OWNER/SUPER_ADMIN dan MANAGER (toko penempatannya) boleh menambah stok
  // untuk produk master apa pun milik owner yang sama; assignment ke toko
  // dibuat otomatis oleh backend. CASHIER/EMPLOYEE tetap dibatasi ke produk
  // yang sudah di-assign ke tokonya.
  const { isOwner, isSuperAdmin, role } = useSession();
  const canAddAnyProduct = isOwner || isSuperAdmin || role === "MANAGER";

  // Ganti toko: reset halaman, filter, form, dan pesan
  useEffect(() => {
    setMinPage(1);
    setMovePage(1);
    setMoveProduct("");
    setMinDraftState({});
    setAddForm({ ...emptyAdd });
    setReduceForm({ ...emptyReduce });
    setAdjustForm({ ...emptyAdjust });
    setNotice(null);
  }, [storeId]);

  // ===== API: data =====

  // Produk yang sudah punya stok di toko (untuk Kurangi, Adjust, filter Movement)
  const stockOptionsQuery = useGetStocksQuery({
    page: 1,
    page_size: 100,
    order_by: "name",
    order_direction: "asc",
    ...storeFilter,
  });

  // Master produk untuk Tambah Stok. OWNER melihat seluruh katalog owner
  // (produk otomatis di-assign saat stok ditambah); MANAGER hanya melihat
  // produk yang sudah di-assign ke tokonya.
  const productsQuery = useGetProductsQuery({
    page: 1,
    page_size: 100,
    search: "",
    order_by: "name",
    order_direction: "asc",
    ...(canAddAnyProduct ? {} : storeFilter),
  });

  // Ringkasan
  const registeredQuery = useGetStocksQuery({
    page: 1,
    page_size: 1,
    ...storeFilter,
  });
  const lowQuery = useGetStocksQuery({
    page: 1,
    page_size: 1,
    low_stock: true,
    ...storeFilter,
  });

  // Daftar tab Stok Minimum
  const minListQuery = useGetStocksQuery({
    page: minPage,
    page_size: PAGE_SIZE,
    search: debouncedMinQuery,
    order_by: "name",
    order_direction: "asc",
    ...storeFilter,
  });

  // Riwayat movement
  const movementsQuery = useGetMovementsQuery({
    page: movePage,
    page_size: MOVEMENT_PAGE_SIZE,
    order_direction: "desc",
    ...storeFilter,
    ...(moveType !== "ALL" ? { movement_type: moveType } : {}),
    ...(moveProduct !== "" ? { product_id: Number(moveProduct) } : {}),
  });

  // ===== API: mutations =====
  const [addStock, { isLoading: adding }] = useAddStockMutation();
  const [reduceStock, { isLoading: reducing }] = useReduceStockMutation();
  const [adjustStock, { isLoading: adjusting }] = useAdjustStockMutation();
  const [updateMinStock] = useUpdateMinStockMutation();

  // ===== Turunan data =====
  const stockList: Stock[] = stockOptionsQuery.data?.data ?? [];

  const productOptions: Option[] = useMemo(
    () =>
      (productsQuery.data?.data ?? []).map((p) => ({
        value: p.id,
        label: p.sku ? `${p.name} (${p.sku})` : p.name,
      })),
    [productsQuery.data]
  );

  const stockProductOptions: Option[] = useMemo(
    () =>
      stockList.map((s) => ({
        value: s.product_id,
        label: s.sku ? `${s.product_name} (${s.sku})` : s.product_name,
      })),
    [stockList]
  );

  // product_id -> nama (movement hanya menyimpan product_id)
  const productNames = useMemo(() => {
    const m = new Map<number, string>();
    (productsQuery.data?.data ?? []).forEach((p) => m.set(p.id, p.name));
    stockList.forEach((s) => m.set(s.product_id, s.product_name));
    return m;
  }, [productsQuery.data, stockList]);

  const productName = (id: number) => productNames.get(id) ?? `Produk #${id}`;

  const registered = registeredQuery.data?.pagination.total_items ?? 0;
  const lowCount = lowQuery.data?.pagination.total_items ?? 0;
  const summary = {
    registered,
    low: lowCount,
    safe: Math.max(0, registered - lowCount),
  };

  // Stok saat ini untuk produk yang dipilih
  const stockOf = (productId: string) =>
    stockList.find((s) => s.product_id === Number(productId))?.stock ?? null;

  const reduceCurrent = stockOf(reduceForm.product_id);
  const adjustCurrent = stockOf(adjustForm.product_id);
  const adjustDiff =
    adjustCurrent !== null && adjustForm.new_stock.trim() !== ""
      ? Number(adjustForm.new_stock) - adjustCurrent
      : null;

  // Stok Minimum
  const minRows = minListQuery.data?.data ?? [];
  const minPagination = minListQuery.data?.pagination;
  const minTotalItems = minPagination?.total_items ?? 0;
  const minTotalPages = Math.max(1, minPagination?.total_pages ?? 1);
  const minCurrentPage = minPagination?.current_page ?? minPage;
  const minRange = rangeOf(minCurrentPage, PAGE_SIZE, minTotalItems);

  // Movement
  const movements = movementsQuery.data?.data ?? [];
  const movePagination = movementsQuery.data?.pagination;
  const moveTotalItems = movePagination?.total_items ?? 0;
  const moveTotalPages = Math.max(1, movePagination?.total_pages ?? 1);
  const moveCurrentPage = movePagination?.current_page ?? movePage;
  const moveRange = rangeOf(moveCurrentPage, MOVEMENT_PAGE_SIZE, moveTotalItems);

  // ===== Handlers: umum =====
  const setTab = (t: TabKey) => {
    setTabState(t);
    setNotice(null);
  };

  const requireStore = (): boolean => {
    if (!storeReady) {
      setNotice({
        type: "error",
        text: "Pilih toko di header terlebih dahulu.",
      });
      return false;
    }
    return true;
  };

  const fail = (text: string) => setNotice({ type: "error", text });

  // ===== Handlers: Tambah Stok =====
  const updateAddForm = (patch: Partial<AddForm>) =>
    setAddForm((prev) => ({ ...prev, ...patch }));

  const handleAdd = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setNotice(null);
    if (!requireStore()) return;

    const productId = num(addForm.product_id);
    if (!isValidId(productId)) return fail("Pilih produk terlebih dahulu.");

    const quantity = num(addForm.quantity);
    if (!isValidId(quantity))
      return fail("Jumlah masuk harus bilangan bulat 1 atau lebih.");

    const body: AddStockDto = {
      store_id: storeId as number,
      product_id: productId,
      quantity,
    };

    if (addForm.min_stock.trim() !== "") {
      const min = num(addForm.min_stock);
      if (!isValidCount(min))
        return fail("Stok minimum harus bilangan bulat 0 atau lebih.");
      body.min_stock = min;
    }

    if (addForm.reference_id.trim() !== "") {
      const ref = num(addForm.reference_id);
      if (!isValidCount(ref))
        return fail("No. referensi harus berupa angka yang valid.");
      body.reference_id = ref;
    }

    if (addForm.notes.trim() !== "") body.notes = addForm.notes.trim();

    try {
      const res = await addStock(body).unwrap();
      setNotice({
        type: "success",
        text: `Stok berhasil ditambah. Stok sekarang: ${res.data?.stock ?? "-"}.`,
      });
      setAddForm({ ...emptyAdd });
    } catch (err) {
      fail(errorMessage(err, "Gagal menambah stok. Periksa data lalu coba lagi."));
    }
  };

  // ===== Handlers: Kurangi Stok =====
  const updateReduceForm = (patch: Partial<ReduceForm>) =>
    setReduceForm((prev) => ({ ...prev, ...patch }));

  const handleReduce = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setNotice(null);
    if (!requireStore()) return;

    const productId = num(reduceForm.product_id);
    if (!isValidId(productId)) return fail("Pilih produk terlebih dahulu.");

    const quantity = num(reduceForm.quantity);
    if (!isValidId(quantity))
      return fail("Jumlah keluar harus bilangan bulat 1 atau lebih.");

    if (reduceCurrent !== null && quantity > reduceCurrent)
      return fail(`Stok tidak cukup. Stok saat ini: ${reduceCurrent}.`);

    const body: ReduceStockDto = {
      store_id: storeId as number,
      product_id: productId,
      quantity,
      reason: reduceForm.reason,
    };

    if (reduceForm.reference_id.trim() !== "") {
      const ref = num(reduceForm.reference_id);
      if (!isValidCount(ref))
        return fail("No. referensi harus berupa angka yang valid.");
      body.reference_id = ref;
    }

    if (reduceForm.notes.trim() !== "") body.notes = reduceForm.notes.trim();

    try {
      const res = await reduceStock(body).unwrap();
      setNotice({
        type: "success",
        text: `Stok berhasil dikurangi. Stok sekarang: ${res.data?.stock ?? "-"}.`,
      });
      setReduceForm({ ...emptyReduce, reason: reduceForm.reason });
    } catch (err) {
      fail(errorMessage(err, "Gagal mengurangi stok. Periksa data lalu coba lagi."));
    }
  };

  // ===== Handlers: Adjust =====
  const updateAdjustForm = (patch: Partial<AdjustForm>) =>
    setAdjustForm((prev) => ({ ...prev, ...patch }));

  const handleAdjust = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setNotice(null);
    if (!requireStore()) return;

    const productId = num(adjustForm.product_id);
    if (!isValidId(productId)) return fail("Pilih produk terlebih dahulu.");

    const newStock = num(adjustForm.new_stock);
    if (!isValidCount(newStock))
      return fail("Stok fisik harus bilangan bulat 0 atau lebih.");

    const body = {
      store_id: storeId as number,
      product_id: productId,
      new_stock: newStock,
      ...(adjustForm.reference_id.trim() !== ""
        ? { reference_id: num(adjustForm.reference_id) }
        : {}),
      ...(adjustForm.notes.trim() !== "" ? { notes: adjustForm.notes.trim() } : {}),
    };

    if (body.reference_id !== undefined && !isValidCount(body.reference_id))
      return fail("No. referensi harus berupa angka yang valid.");

    try {
      const res = await adjustStock(body).unwrap();
      setNotice({
        type: "success",
        text:
          adjustDiff === 0
            ? "Tidak ada selisih, stok tidak berubah."
            : `Stok disesuaikan. Stok sekarang: ${res.data?.stock ?? "-"}.`,
      });
      setAdjustForm({ ...emptyAdjust });
    } catch (err) {
      fail(errorMessage(err, "Gagal menyesuaikan stok. Periksa data lalu coba lagi."));
    }
  };

  // ===== Handlers: Stok Minimum =====
  const setMinDraft = (id: number, value: string) =>
    setMinDraftState((prev) => ({ ...prev, [id]: value }));

  const handleSaveMin = async (row: Stock) => {
    setNotice(null);

    const raw = minDraft[row.id] ?? String(row.min_stock);
    const min = num(raw);
    if (!isValidCount(min))
      return fail("Stok minimum harus bilangan bulat 0 atau lebih.");

    setSavingMinId(row.id);
    try {
      await updateMinStock({
        store_id: row.store_id,
        product_id: row.product_id,
        min_stock: min,
      }).unwrap();
      setNotice({
        type: "success",
        text: `Stok minimum "${row.product_name}" disimpan.`,
      });
      setMinDraftState((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
    } catch (err) {
      fail(errorMessage(err, "Gagal menyimpan stok minimum."));
    } finally {
      setSavingMinId(null);
    }
  };

  const handleMinSearch = (value: string) => {
    setMinQuery(value);
    setMinPage(1);
  };

  const goToMinPage = (n: number) => {
    if (n >= 1 && n <= minTotalPages) setMinPage(n);
  };

  // ===== Handlers: Movement =====
  const handleMoveType = (t: MovementFilter) => {
    setMoveType(t);
    setMovePage(1);
  };

  const handleMoveProduct = (v: string) => {
    setMoveProduct(v);
    setMovePage(1);
  };

  const goToMovePage = (n: number) => {
    if (n >= 1 && n <= moveTotalPages) setMovePage(n);
  };

  return {
    // umum
    tab,
    setTab,
    notice,
    storeId,
    storeReady,
    summary,
    productOptions,
    stockProductOptions,
    productName,

    // tambah
    addForm,
    updateAddForm,
    handleAdd,
    adding,

    // kurangi
    reduceForm,
    updateReduceForm,
    handleReduce,
    reducing,
    reduceCurrent,

    // adjust
    adjustForm,
    updateAdjustForm,
    handleAdjust,
    adjusting,
    adjustCurrent,
    adjustDiff,

    // stok minimum
    minRows,
    minQuery,
    handleMinSearch,
    minDraft,
    setMinDraft,
    handleSaveMin,
    savingMinId,
    minTotalItems,
    minTotalPages,
    minCurrentPage,
    minFrom: minRange.from,
    minTo: minRange.to,
    goToMinPage,
    minLoading: minListQuery.isLoading,
    minFetching: minListQuery.isFetching,
    minError: minListQuery.isError,
    refetchMin: minListQuery.refetch,

    // movement
    movements,
    moveType,
    handleMoveType,
    moveProduct,
    handleMoveProduct,
    moveTotalItems,
    moveTotalPages,
    moveCurrentPage,
    moveFrom: moveRange.from,
    moveTo: moveRange.to,
    goToMovePage,
    moveLoading: movementsQuery.isLoading,
    moveFetching: movementsQuery.isFetching,
    moveError: movementsQuery.isError,
    refetchMovements: movementsQuery.refetch,
  };
}