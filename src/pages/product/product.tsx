import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Package,
  X,
  Tags,
  Hash,
  Barcode,
  Banknote,
  Loader2,
  Store,
  ImagePlus,
} from "lucide-react";
import { useRef, useState } from "react";
import DashboardLayout from "../layout/layout";
import type { Product as ProductData } from "../../types/dto_product";
import { useProduct } from "../../hooks/product_hook"; // sesuaikan path hook
import { useStoreId } from "../../context/StoreContext";
import { useStoreReceipt } from "../../hooks/store_receipt_hook";
import { useLazyGetProductsQuery } from "../../features/product/productApi";
import { notify } from "../../utils/notification";
import { resolveImageUrl } from "../../utils/imageUrl";
import BarcodePrintModal from "../../components/product/BarcodePrintModal";

const rupiah = (n: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

export default function Product() {
  const {
    products,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    isLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    canAssign,
    canManageMaster,
    stores,
    assigning,
    assignTarget,
    assignForm,
    assignError,
    categories,
    isCategoriesLoading,
    view,
    setView,
    query,
    showModal,
    editingId,
    form,
    formError,
    imagePreview,
    setProductImage,
    removeProductImage,
    handleSearch,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
    openAssign,
    closeAssign,
    updateAssignForm,
    handleAssign,
  } = useProduct();

  // Nama toko aktif (bukan "Toko #id"); data diambil dari header yang sudah
  // di-cache RTK Query sehingga tidak menambah request.
  const { storeId } = useStoreId();
  const { storeInfo } = useStoreReceipt();
  const storeLabel = storeId === null ? "Semua Toko" : storeInfo?.name ?? "Memuat toko...";

  // id kategori -> nama, agar daftar produk menampilkan nama kategori (bukan "Kategori #id").
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.category]));
  const categoryLabel = (id: number) => categoryNameMap.get(id) ?? `Kategori #${id}`;

  // Produk yang akan dicetak barcode-nya (null = modal tertutup).
  const [barcodeProducts, setBarcodeProducts] = useState<ProductData[] | null>(
    null,
  );
  // "Cetak Semua Barcode" mengambil seluruh halaman produk (bukan hanya yang
  // sedang tampil) agar semua produk ikut tercetak.
  const [fetchProducts] = useLazyGetProductsQuery();
  const [isFetchingAllBarcodes, setIsFetchingAllBarcodes] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const showEmpty = !isLoading && !isError && products.length === 0;

  const handlePrintAllBarcodes = async () => {
    setIsFetchingAllBarcodes(true);
    try {
      const pageSize = 100; // batas maksimum page_size di backend
      const collected: ProductData[] = [];
      let nextPage = 1;
      let lastPage = 1;

      // Ambil semua halaman secara berurutan (maks. 100 halaman = 10.000 produk).
      do {
        const response = await fetchProducts({
          page: nextPage,
          page_size: pageSize,
          search: query.trim(),
          order_by: "id",
          order_direction: "desc",
        }).unwrap();

        collected.push(...response.data);
        lastPage = Math.max(1, response.pagination?.total_pages ?? 1);
        nextPage += 1;
      } while (nextPage <= lastPage && nextPage <= 100);

      if (collected.length === 0) {
        notify.info("Belum ada produk untuk dicetak barcode-nya.");
        return;
      }

      setBarcodeProducts(collected);
    } catch {
      notify.error("Gagal memuat seluruh produk untuk dicetak barcode-nya.");
    } finally {
      setIsFetchingAllBarcodes(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Produk</h1>
          <p className="text-sm text-gray-500">Kelola menu dan harga yang dijual di kasir</p>
        </div>
        {canManageMaster && (
          <button
            type="button"
            onClick={openAdd}
            className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Produk Baru
          </button>
        )}
      </div>

      {/* List card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        {/* Toolbar */}
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Semua Produk</h2>
              <p className="flex items-center gap-1 text-sm text-gray-500">
                <Store className="h-3.5 w-3.5 text-blue-600" />
                {storeLabel}
                <span className="text-gray-300">·</span>
                {totalItems} produk ditemukan
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1 lg:w-64 lg:flex-none">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari produk"
                  className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {products.length > 0 && (
                <button
                  type="button"
                  onClick={handlePrintAllBarcodes}
                  disabled={isFetchingAllBarcodes}
                  className="flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isFetchingAllBarcodes ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Barcode className="h-4 w-4" />
                  )}
                  {isFetchingAllBarcodes
                    ? "Memuat produk..."
                    : "Cetak Semua Barcode"}
                </button>
              )}

              {/* View toggle */}
              <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
                <button
                  type="button"
                  aria-label="Tampilan kartu"
                  onClick={() => setView("card")}
                  className={
                    view === "card"
                      ? "flex h-8 w-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm"
                      : "flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:text-gray-800"
                  }
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Tampilan tabel"
                  onClick={() => setView("table")}
                  className={
                    view === "table"
                      ? "flex h-8 w-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm"
                      : "flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:text-gray-800"
                  }
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-4 text-sm text-gray-500">Memuat data produk...</p>
          </div>
        )}

        {/* Error state */}
        {isError && !isLoading && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <X className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Gagal memuat data</p>
            <p className="text-sm text-gray-500">Periksa koneksi atau coba lagi.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty state */}
        {showEmpty && (
          <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <Package className="h-8 w-8" />
            </div>
            <p className="mt-4 font-semibold text-gray-800">Produk tidak ditemukan</p>
            <p className="text-sm text-gray-500">Coba ubah kata kunci pencarian.</p>
          </div>
        )}

        {/* Card view */}
        {!isError && products.length > 0 && view === "card" && (
          <div
            className={`grid grid-cols-1 gap-4 px-6 pb-6 sm:grid-cols-4 xl:grid-cols-4 ${
              isFetching ? "opacity-60 transition" : ""
            }`}
          >
            {products.map((p: ProductData) => (
              <div
                key={p.id}
                className="group rounded-3xl border border-gray-100 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
              >
                {/* Icon area */}
                <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-blue-50 to-white">
                  {p.image_url ? (
                    <img
                      src={resolveImageUrl(p.image_url) ?? ""}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <>
                      <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-200/40" />
                      <div className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-blue-200/30" />
                      <Package className="relative h-12 w-12 text-blue-600 drop-shadow-md transition duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                    </>
                  )}

                  {p.sku && (
                    <span className="absolute left-2 top-2 inline-flex max-w-[60%] items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-blue-600 backdrop-blur">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      <span className="truncate">{p.sku}</span>
                    </span>
                  )}
                </div>

                {/* Body */}
                <div className="mt-3 px-1 pb-1">
                  <p className="text-xs font-medium text-blue-600">{categoryLabel(p.category_id)}</p>
                  <p className="truncate font-semibold text-gray-800">{p.name}</p>

                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-gray-900">{rupiah(p.selling_price)}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Cetak barcode ${p.name}`}
                        title="Cetak barcode"
                        onClick={() => setBarcodeProducts([p])}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Barcode className="h-4 w-4" />
                      </button>
                      {canAssign && (
                        <button
                          type="button"
                          aria-label={`Assign ${p.name} ke toko`}
                          title="Assign ke toko"
                          onClick={() => openAssign(p)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-emerald-50 hover:text-emerald-600"
                        >
                          <Store className="h-4 w-4" />
                        </button>
                      )}
                      {canManageMaster && (
                        <>
                          <button
                            type="button"
                            aria-label={`Ubah ${p.name}`}
                            onClick={() => openEdit(p)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${p.name}`}
                            disabled={deleting}
                            onClick={() => handleDelete(p)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table view */}
        {!isError && products.length > 0 && view === "table" && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Produk</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Harga Beli</th>
                  <th className="px-4 py-3 font-semibold">Harga Jual</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p: ProductData) => (
                  <tr key={p.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                          {p.image_url ? (
                            <img
                              src={resolveImageUrl(p.image_url) ?? ""}
                              alt={p.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.sku || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        {categoryLabel(p.category_id)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-gray-600">{rupiah(p.purchase_price)}</td>
                    <td className="px-4 py-4 font-semibold text-gray-800">{rupiah(p.selling_price)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Cetak barcode ${p.name}`}
                          title="Cetak barcode"
                          onClick={() => setBarcodeProducts([p])}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Barcode className="h-4 w-4" />
                        </button>
                        {canAssign && (
                          <button
                            type="button"
                            aria-label={`Assign ${p.name} ke toko`}
                            title="Assign ke toko"
                            onClick={() => openAssign(p)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-emerald-50 hover:text-emerald-600"
                          >
                            <Store className="h-4 w-4" />
                          </button>
                        )}
                        {canManageMaster && (
                          <>
                            <button
                              type="button"
                              aria-label={`Ubah ${p.name}`}
                              onClick={() => openEdit(p)}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${p.name}`}
                              disabled={deleting}
                              onClick={() => handleDelete(p)}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row">
          <p className="text-sm text-gray-500">
            Menampilkan{" "}
            <span className="font-semibold text-gray-800">
              {from}–{to}
            </span>{" "}
            dari <span className="font-semibold text-gray-800">{totalItems}</span> produk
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

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => goToPage(n)}
                className={
                  n === currentPage
                    ? "flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-md shadow-blue-200"
                    : "flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                }
              >
                {n}
              </button>
            ))}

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

      {/* Modal Tambah / Ubah Produk */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
                  <Package className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {editingId !== null ? "Ubah Produk" : "Produk Baru"}
                  </h3>
                  <p className="text-sm text-gray-500">Isi data produk di bawah ini</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeModal}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Fields */}
            <div className="space-y-5 px-6 pb-2">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="image" className="mb-1 block text-sm font-medium text-gray-700">
                  Gambar Produk <span className="font-normal text-gray-400">(opsional)</span>
                </label>
                <div className="flex items-center gap-4">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-gray-50">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview produk"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="h-8 w-8 text-gray-300" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-2">
                    <input
                      ref={imageInputRef}
                      id="image"
                      type="file"
                      accept="image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) => setProductImage(e.target.files?.[0] ?? null)}
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
                    >
                      <ImagePlus className="h-4 w-4" />
                      {imagePreview ? "Ganti Gambar" : "Pilih Gambar"}
                    </button>
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={() => {
                          removeProductImage();
                          if (imageInputRef.current) imageInputRef.current.value = "";
                        }}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                        Hapus Gambar
                      </button>
                    )}
                    <p className="text-xs text-gray-400">JPG/PNG, maks 5 MB.</p>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
                  Nama Produk
                </label>
                <div className="relative">
                  <Package className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => updateForm({ name: e.target.value })}
                    placeholder="Contoh: Nasi Goreng Spesial"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="category_id" className="mb-1 block text-sm font-medium text-gray-700">
                    Kategori
                  </label>
                  <div className="relative">
                    <Tags className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <select
                      id="category_id"
                      required
                      value={form.category_id}
                      onChange={(e) => updateForm({ category_id: e.target.value })}
                      className="w-full appearance-none rounded-xl border border-gray-300 py-3 pl-10 pr-10 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    >
                      <option value="">
                        {isCategoriesLoading ? "Memuat kategori..." : "Pilih kategori"}
                      </option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.parent_id != null
                            ? `${c.category} (sub dari #${c.parent_id})`
                            : c.category}
                        </option>
                      ))}
                    </select>
                  </div>
                  {!isCategoriesLoading && categories.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">
                      Belum ada kategori. Buat kategori terlebih dahulu di halaman Kategori.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sku" className="mb-1 block text-sm font-medium text-gray-700">
                    SKU
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="sku"
                      type="text"
                      value={form.sku}
                      onChange={(e) => updateForm({ sku: e.target.value })}
                      placeholder="SKU-001"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="barcode" className="mb-1 block text-sm font-medium text-gray-700">
                    Barcode
                  </label>
                  <div className="relative">
                    <Barcode className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="barcode"
                      type="text"
                      value={form.barcode}
                      onChange={(e) => updateForm({ barcode: e.target.value })}
                      placeholder="899..."
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="purchase_price" className="mb-1 block text-sm font-medium text-gray-700">
                    Harga Beli (Rp)
                  </label>
                  <div className="relative">
                    <Banknote className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="purchase_price"
                      type="number"
                      required
                      min={0}
                      step="any"
                      value={form.purchase_price}
                      onChange={(e) => updateForm({ purchase_price: e.target.value })}
                      placeholder="15000"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="selling_price" className="mb-1 block text-sm font-medium text-gray-700">
                    Harga Jual (Rp)
                  </label>
                  <div className="relative">
                    <Banknote className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="selling_price"
                      type="number"
                      required
                      min={0}
                      step="any"
                      value={form.selling_price}
                      onChange={(e) => updateForm({ selling_price: e.target.value })}
                      placeholder="25000"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 p-6">
              <button
                type="button"
                onClick={closeModal}
                className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-70"
              >
                {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {isSaving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan Produk"}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Modal Assign Produk ke Toko */}
      {canAssign && assignTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeAssign}
        >
          <form
            onSubmit={handleAssign}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-200">
                  {assignTarget.image_url ? (
                    <img
                      src={resolveImageUrl(assignTarget.image_url) ?? ""}
                      alt={assignTarget.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    Assign ke Toko
                  </h3>
                  <p className="text-sm text-gray-500">{assignTarget.name}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeAssign}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 pb-2">
              {assignError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {assignError}
                </div>
              )}

              <div>
                <label htmlFor="assign-store" className="mb-1 block text-sm font-medium text-gray-700">
                  Toko Tujuan
                </label>
                <select
                  id="assign-store"
                  required
                  value={assignForm.store_id}
                  onChange={(e) => updateAssignForm({ store_id: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Pilih toko</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_store} (#{s.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="assign-price" className="mb-1 block text-sm font-medium text-gray-700">
                  Harga Jual Khusus Toko (Rp)
                </label>
                <input
                  id="assign-price"
                  type="number"
                  min={0}
                  step="any"
                  value={assignForm.selling_price}
                  onChange={(e) => updateAssignForm({ selling_price: e.target.value })}
                  placeholder="Kosongkan untuk harga master"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <p className="mt-1 text-xs text-gray-400">
                  Setiap toko boleh punya harga jual berbeda untuk produk yang sama.
                </p>
              </div>

              <div>
                <label htmlFor="assign-min-stock" className="mb-1 block text-sm font-medium text-gray-700">
                  Minimum Stok
                </label>
                <input
                  id="assign-min-stock"
                  type="number"
                  min={0}
                  step={1}
                  value={assignForm.min_stock}
                  onChange={(e) => updateAssignForm({ min_stock: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-6">
              <button
                type="button"
                onClick={closeAssign}
                className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={assigning}
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:opacity-70"
              >
                {assigning ? <Loader2 className="h-5 w-5 animate-spin" /> : <Store className="h-5 w-5" />}
                {assigning ? "Menyimpan..." : "Assign Produk"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Cetak Barcode */}
      {barcodeProducts && barcodeProducts.length > 0 && (
        <BarcodePrintModal
          products={barcodeProducts}
          onClose={() => setBarcodeProducts(null)}
        />
      )}
    </DashboardLayout>
  );
}