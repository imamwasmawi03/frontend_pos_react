import { useEffect, useMemo, useState } from "react";
import {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetCategoriesQuery,
  useGetCartsQuery,
  useGetCartByIdQuery,
  useCreateCartMutation,
  useAddCartItemMutation,
  useUpdateCartItemQtyMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
} from "../features/pos/posApi";
import type {
  AddCartItemRequest,
  CartListParams,
  CreateCartRequest,
  UpdateCartItemQtyRequest,
} from "../types/dto_cart";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";
import type { StoreProduct } from "../types/dto_store_product";

export const PAGE_SIZE = 12;

export const formatRupiah = (v: string | number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(v) || 0);

// Bentuk item cart yang dipakai UI
export interface CartLine {
  id: number; // id item di cart
  storeProductId: number; // id produk yang dipakai untuk mencocokkan kartu produk
  /** ID master product (untuk diskon per produk/grup). */
  productId: number;
  /** Kategori produk (untuk diskon grup berbasis kategori). */
  categoryId: number;
  name: string;
  imageUrl: string | null;
  price: number;
  qty: number;
}

// ⚠️ Satu-satunya tempat yang bergantung pada bentuk response cart.
// Sesuaikan nama field dengan CartDetailResponse milik backend.
const toCartLine = (raw: unknown): CartLine => {
  const r = raw as Record<string, unknown>;
  const qty = Number(r.qty ?? r.quantity ?? 0);
  const subtotal = Number(r.subtotal ?? r.total ?? r.total_price ?? 0);
  const price = Number(
    r.price ??
      r.unit_price ??
      r.selling_price ??
      r.price_at_add ??
      (qty > 0 && subtotal > 0 ? subtotal / qty : 0)
  );
  return {
    id: Number(r.id),
    storeProductId: Number(r.store_product_id ?? r.product_id),
    productId: Number(r.product_id ?? r.store_product_id ?? r.id),
    categoryId: Number(r.category_id ?? 0),
    name: String(r.name ?? r.product_name ?? ""),
    imageUrl: typeof r.image_url === "string" ? r.image_url : null,
    price: Number.isFinite(price) ? price : 0,
    qty,
  };
};

// Cek kepemilikan cart. Mendukung response datar (cart) maupun bersarang (CartWithItems).
// Kalau field tidak ada di response, dianggap cocok (backend sudah memfilter lewat query param).
const matchesOwner = (
  raw: unknown,
  storeId: number | null,
  userId: number | null | undefined
): boolean => {
  const r = raw as {
    store_id?: unknown;
    user_id?: unknown;
    cart?: { store_id?: unknown; user_id?: unknown };
  } | null;
  if (!r) return false;

  const ownerStore = r.store_id ?? r.cart?.store_id;
  const ownerUser = r.user_id ?? r.cart?.user_id;

  if (storeId !== null && ownerStore != null && Number(ownerStore) !== storeId) {
    return false;
  }
  if (userId != null && ownerUser != null && Number(ownerUser) !== Number(userId)) {
    return false;
  }
  return true;
};

export function usePos() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("table");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // null = Semua Kategori
  const [categoryId, setCategoryId] = useState<number | null>(null);
  // cart yang sedang dibuka (null = belum ada yang dipilih)
  const [selectedCartId, setSelectedCartId] = useState<number | null>(null);
  // cart yang sudah dibayar, jangan ditampilkan atau dipilih lagi
  const [paidCartIds, setPaidCartIds] = useState<number[]>([]);

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko)
  const { storeId } = useStoreId();

  // User yang sedang login
  const { userId } = useSession();

  // Kembali ke halaman 1, reset kategori & cart saat toko atau user berganti
  useEffect(() => {
    setPage(1);
    setCategoryId(null);
    setSelectedCartId(null);
  }, [storeId, userId]);

  // ===== API: kategori =====
  const { data: categoryData, isLoading: isCategoriesLoading } =
    useGetCategoriesQuery({
      page: 1,
      page_size: 100,
      order_by: "id",
      order_direction: "asc",
      ...(storeId !== null ? { store_id: storeId } : {}),
    });

  const categories = categoryData?.data ?? [];

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((c) => map.set(c.id, c.category));
    return map;
  }, [categories]);

  const getCategoryName = (id: number) => categoryMap.get(id) ?? "-";

  // ===== API: produk =====
  const { data, isLoading, isFetching, isError, refetch } =
    useGetProductsQuery({
      page,
      page_size: PAGE_SIZE,
      search: debouncedQuery,
      order_by: "id",
      order_direction: "desc",
      ...(storeId !== null ? { store_id: storeId } : {}),
      ...(categoryId !== null ? { category_id: categoryId } : {}),
    });

  // Pencarian sesuai barcode saat scan (tidak mengganggu daftar produk utama).
  const [fetchProductsByBarcode] = useLazyGetProductsQuery();

  const products = data?.data ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;

  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  // ===== API: cart (difilter store_id & user_id) =====
  // ⚠️ pastikan CartListParams di dto_cart mendukung store_id & user_id
  const cartParams = {
    ...(storeId !== null ? { store_id: storeId } : {}),
    ...(userId != null ? { user_id: userId } : {}),
  } as unknown as CartListParams;

  const cartsQuery = useGetCartsQuery(cartParams, { skip: userId == null });
  const { isError: isCartsError, refetch: refetchCarts } = cartsQuery;
  // currentData = hanya hasil untuk argumen saat ini (tidak membawa data toko lama)
  const isCartsLoading = cartsQuery.isFetching && !cartsQuery.currentData;

  // Buang cart yang sudah dibayar, lalu filter pemilik sebagai pengaman
  const carts = useMemo(
    () =>
      (cartsQuery.currentData?.data ?? []).filter(
        (c) => !paidCartIds.includes(c.id) && matchesOwner(c, storeId, userId)
      ),
    [cartsQuery.currentData, storeId, userId, paidCartIds]
  );

  // Otomatis pilih cart pertama kalau belum ada yang dipilih
  useEffect(() => {
    if (selectedCartId === null && carts.length > 0) {
      setSelectedCartId(carts[0].id);
    }
  }, [carts, selectedCartId]);

  const cartDetailQuery = useGetCartByIdQuery(selectedCartId as number, {
    skip: selectedCartId === null || userId == null,
  });
  const {
    isFetching: isCartDetailFetching,
    isError: isCartDetailError,
    refetch: refetchCartDetail,
  } = cartDetailQuery;
  const isCartDetailLoading =
    selectedCartId !== null &&
    isCartDetailFetching &&
    !cartDetailQuery.currentData;

  // Tidak ada cart terpilih -> tidak ada detail; selain itu pakai currentData
  const cartDetail = useMemo(() => {
    if (selectedCartId === null) return null;
    const detail = cartDetailQuery.currentData?.data ?? null;
    return detail && matchesOwner(detail, storeId, userId) ? detail : null;
  }, [selectedCartId, cartDetailQuery.currentData, storeId, userId]);

  // Harga cadangan dari produk yang sedang tampil (id store-product dan id master)
  const priceByProduct = useMemo(() => {
    const map = new Map<number, number>();
    products.forEach((p) => {
      const price = Number(p.selling_price) || 0;
      map.set(p.id, price);
      const masterId = (p as unknown as { product_id?: number }).product_id;
      if (masterId != null) map.set(masterId, price);
    });
    return map;
  }, [products]);

  // store-product id -> master product & kategori (untuk pratinjau diskon).
  const productMeta = useMemo(() => {
    const map = new Map<number, { product_id: number; category_id: number }>();
    products.forEach((p) => {
      map.set(p.id, { product_id: p.product_id, category_id: p.category_id });
    });
    return map;
  }, [products]);

  const cartLines: CartLine[] = useMemo(() => {
    const raw = (cartDetail as unknown as { items?: unknown[] } | null)?.items;
    // console.log("CART ITEMS RAW:", raw); // aktifkan sementara untuk cek field asli
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      const line = toCartLine(item);
      const enriched =
        line.price > 0
          ? line
          : { ...line, price: priceByProduct.get(line.storeProductId) ?? 0 };
      // Lengkapi master product & kategori dari data store-product bila belum ada
      // (dibutuhkan untuk pratinjau diskon per produk/grup di kasir).
      const sp = productMeta.get(enriched.storeProductId);
      return {
        ...enriched,
        productId: enriched.productId || sp?.product_id || enriched.storeProductId,
        categoryId: enriched.categoryId || sp?.category_id || 0,
      };
    });
  }, [cartDetail, priceByProduct, productMeta]);

  const cartSubtotal = cartLines.reduce((s, l) => s + l.price * l.qty, 0);
  const cartTotalQty = cartLines.reduce((s, l) => s + l.qty, 0);

  // store-product id -> qty di cart (untuk ditampilkan di kartu produk)
  const qtyByProduct = useMemo(() => {
    const map = new Map<number, number>();
    cartLines.forEach((l) => map.set(l.storeProductId, l.qty));
    return map;
  }, [cartLines]);

  // ===== Mutations cart =====
  const [createCart, { isLoading: creatingCart }] = useCreateCartMutation();
  const [addCartItem, { isLoading: addingItem }] = useAddCartItemMutation();
  const [updateCartItemQty, { isLoading: updatingQty }] =
    useUpdateCartItemQtyMutation();
  const [removeCartItem, { isLoading: removingItem }] =
    useRemoveCartItemMutation();
  const [clearCartItems, { isLoading: clearingCart }] = useClearCartMutation();

  const isCartBusy =
    creatingCart || addingItem || updatingQty || removingItem || clearingCart;

  // ===== Handlers =====
  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleCategoryChange = (id: number | null) => {
    setCategoryId(id);
    setPage(1);
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const selectCart = (id: number | null) => setSelectedCartId(id);

  const createAndSelectCart = async (): Promise<number> => {
    if (storeId === null) {
      throw { data: { message: "Pilih toko terlebih dahulu di header." } };
    }
    if (userId == null) {
      throw { data: { message: "Data user belum dimuat. Coba login ulang." } };
    }
    const res = await createCart({
      store_id: storeId,
      user_id: userId,
    } as unknown as CreateCartRequest).unwrap();
    // ⚠️ sesuaikan jika id cart ada di tempat lain pada response
    const id = Number((res as unknown as { data: { id: number } }).data.id);
    setSelectedCartId(id);
    return id;
  };

  // Pastikan ada cart; buat baru kalau belum ada
  const ensureCart = async (): Promise<number> => {
    if (selectedCartId !== null) return selectedCartId;
    return createAndSelectCart();
  };

  // Tombol "Baru" di daftar pesanan
  const newCart = async () => {
    try {
      await createAndSelectCart();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal membuat pesanan baru.";
      notify.error(message);
    }
  };

  const addToCart = async (storeProductId: number, productHint?: StoreProduct) => {
    try {
      const cartId = await ensureCart();
      const existing = cartLines.find((l) => l.storeProductId === storeProductId);
      if (existing) {
        await updateCartItemQty({
          cartId,
          itemId: existing.id,
          // ⚠️ sesuaikan nama field body dengan UpdateCartItemQtyRequest
          body: { qty: existing.qty + 1 } as unknown as UpdateCartItemQtyRequest,
        }).unwrap();
      } else {
        // Hasil scan bisa berasal dari luar halaman list, jadi pakai hint bila ada.
        const product =
          productHint ?? products.find((p) => p.id === storeProductId);
        await addCartItem({
          cartId,
          // ⚠️ sesuaikan nama field body dengan AddCartItemRequest
          body: {
            // kalau product_id = id master product:
            product_id: product?.product_id ?? storeProductId,
            qty: 1,
          } as unknown as AddCartItemRequest,
        }).unwrap();
      }
      return true;
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menambahkan ke pesanan.";
      notify.error(message);
      return false;
    }
  };

  // Tambah produk ke pesanan lewat scan barcode/SKU.
  // Mengembalikan pesan hasil agar UI bisa menampilkan feedback.
  type ScanResult =
    | { ok: true; message: string; product: StoreProduct }
    | { ok: false; message: string };

  const scanBarcode = async (rawCode: string): Promise<ScanResult> => {
    const code = rawCode.trim();
    if (!code) return { ok: false, message: "Kode kosong." };
    if (storeId === null) {
      return { ok: false, message: "Pilih toko dulu di header sebelum scan." };
    }

    try {
      // Backend mencocokkan search ke nama/SKU/barcode. Prioritaskan stok tersedia.
      const inStock = await fetchProductsByBarcode({
        store_id: storeId,
        search: code,
        page: 1,
        page_size: 20,
        only_in_stock: true,
      }).unwrap();

      // Cocokkan paling tepat: barcode sama persis, lalu SKU, lalu nama.
      const exact =
        inStock.data.find((p) => p.barcode?.trim() === code) ??
        inStock.data.find((p) => p.sku?.trim() === code) ??
        inStock.data.find((p) => p.name?.toLowerCase() === code.toLowerCase());

      if (!exact) {
        // Bisa jadi produk ada tapi stok habis -> cek tanpa filter stok untuk pesan jelas.
        const any = await fetchProductsByBarcode({
          store_id: storeId,
          search: code,
          page: 1,
          page_size: 20,
        }).unwrap();
        const match =
          any.data.find((p) => p.barcode?.trim() === code) ??
          any.data.find((p) => p.sku?.trim() === code);

        if (match && match.stock <= 0) {
          return { ok: false, message: `Stok "${match.name}" habis.` };
        }
        return { ok: false, message: `Produk "${code}" tidak ditemukan.` };
      }

      const added = await addToCart(exact.id, exact);
      return added
        ? { ok: true, message: `${exact.name} ditambahkan.`, product: exact }
        : { ok: false, message: `Gagal menambahkan "${exact.name}".` };
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal mencari produk dari barcode.";
      return { ok: false, message };
    }
  };

  const changeQty = async (line: CartLine, delta: number) => {
    if (selectedCartId === null) return;
    const next = line.qty + delta;
    try {
      if (next <= 0) {
        await removeCartItem({ cartId: selectedCartId, itemId: line.id }).unwrap();
      } else {
        await updateCartItemQty({
          cartId: selectedCartId,
          itemId: line.id,
          body: { qty: next } as unknown as UpdateCartItemQtyRequest,
        }).unwrap();
      }
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal mengubah jumlah.";
      notify.error(message);
    }
  };

  const removeLine = async (line: CartLine) => {
    if (selectedCartId === null) return;
    try {
      await removeCartItem({ cartId: selectedCartId, itemId: line.id }).unwrap();
    } catch {
      notify.error("Gagal menghapus item.");
    }
  };

  const clearCart = async () => {
    if (selectedCartId === null || cartLines.length === 0) return;
    const confirmed = await confirmDialog({
      title: "Kosongkan pesanan",
      message: "Kosongkan semua item di pesanan?",
      confirmText: "Kosongkan",
      variant: "warning",
    });
    if (!confirmed) return;
    try {
      await clearCartItems(selectedCartId).unwrap();
    } catch {
      notify.error("Gagal mengosongkan pesanan.");
    }
  };

  // Dipanggil setelah checkout berhasil
  const afterCheckout = async () => {
    const paidId = selectedCartId;
    if (paidId !== null) {
      setPaidCartIds((ids) => [...ids, paidId]);
    }
    setSelectedCartId(null);
    await Promise.all([refetchCarts(), refetch()]);
  };

  return {
    // toko
    storeId,
    // data produk
    products,
    categories,
    getCategoryName,
    pagination,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    // data cart
    carts,
    selectedCartId,
    cartDetail,
    cartLines,
    cartSubtotal,
    cartTotalQty,
    qtyByProduct,
    // status
    isLoading,
    isCategoriesLoading,
    isFetching,
    isError,
    refetch,
    isCartsLoading,
    isCartsError,
    refetchCarts,
    isCartDetailLoading,
    isCartDetailFetching,
    isCartDetailError,
    refetchCartDetail,
    isCartBusy,
    // ui state
    view,
    setView,
    query,
    categoryId,
    // handlers
    handleSearch,
    handleCategoryChange,
    goToPage,
    selectCart,
    newCart,
    addToCart,
    scanBarcode,
    changeQty,
    removeLine,
    clearCart,
    afterCheckout,
  };
}