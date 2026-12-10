import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} from "../features/product/productApi";
import type {
  Product,
  ProductMutationBody,
  UpdateProductDto,
} from "../types/dto_product";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";
import { useGetStoresQuery } from "../features/store/storeApi";
import { useGetCategoriesQuery } from "../features/category/categoryApi";
import { useAssignStoreProductMutation } from "../features/store_product/storeProductApi";
import { confirmDialog } from "../utils/confirm";
import { resolveImageUrl } from "../utils/imageUrl";
import { notify } from "../utils/notification";

export const PAGE_SIZE = 8;

// Form memakai string semua (category_id diubah ke number saat submit).
// Produk adalah master data milik OWNER, jadi tidak lagi butuh store_id.
export interface ProductForm {
  category_id: string;
  name: string;
  sku: string;
  barcode: string;
  purchase_price: string;
  selling_price: string;
  /** Gambar yang sudah tersimpan di server. */
  image_url: string;
  /** File baru yang dipilih user (belum diupload). */
  image_file: File | null;
  /** Tandai agar gambar lama dihapus saat submit. */
  remove_image: boolean;
}

export const emptyForm: ProductForm = {
  category_id: "",
  name: "",
  sku: "",
  barcode: "",
  purchase_price: "0",
  selling_price: "0",
  image_url: "",
  image_file: null,
  remove_image: false,
};

// Form assign produk master ke toko + harga khusus toko.
export interface AssignForm {
  store_id: string;
  /** Kosong = memakai harga master. */
  selling_price: string;
  min_stock: string;
}

export const emptyAssignForm: AssignForm = {
  store_id: "",
  selling_price: "",
  min_stock: "0",
};

const isValidId = (n: number) => Number.isInteger(n) && n >= 1;

export function useProduct() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>({ ...emptyForm });
  const [formError, setFormError] = useState("");

  // Preview: file baru memakai object URL, selain itu gambar dari server.
  const imagePreview = useMemo(() => {
    if (form.image_file) return URL.createObjectURL(form.image_file);
    return resolveImageUrl(form.image_url);
  }, [form.image_file, form.image_url]);

  useEffect(() => {
    if (!imagePreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  // Assign produk master ke toko (khusus OWNER / SUPER_ADMIN).
  const [assignTarget, setAssignTarget] = useState<Product | null>(null);
  const [assignForm, setAssignForm] = useState<AssignForm>({ ...emptyAssignForm });
  const [assignError, setAssignError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko). Dipakai sebagai
  // nilai awal pada modal assign, bukan untuk memfilter katalog.
  const { storeId } = useStoreId();

  // ===== API =====
  //
  // Katalog produk adalah master milik OWNER. Daftar selalu menampilkan
  // seluruh produk owner agar produk yang belum di-assign tetap bisa
  // di-assign ke toko mana pun. Filter toko hanya dipakai di halaman POS.
  const { data, isLoading, isFetching, isError, refetch } = useGetProductsQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
  });
  const [createProduct, { isLoading: creating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateProductMutation();
  const [deleteProduct, { isLoading: deleting }] = useDeleteProductMutation();

  // Kategori master (untuk select di form produk).
  const { data: categoryData, isLoading: isCategoriesLoading } = useGetCategoriesQuery({
    page: 1,
    page_size: 100,
    search: "",
    order_by: "category",
    order_direction: "asc",
  });
  const categories = categoryData?.data ?? [];

  // ===== Assign produk ke toko =====
  // OWNER/SUPER_ADMIN boleh assign ke semua tokonya; MANAGER hanya ke toko
  // penempatannya (dibatasi `useGetStoresQuery` + pengecekan scope backend).
  const { isOwner: isOwnerRole, isSuperAdmin, role } = useSession();
  const canAssign = isOwnerRole || isSuperAdmin || role === "MANAGER";
  // Master produk (create/update/delete) tetap hanya OWNER/SUPER_ADMIN.
  const canManageMaster = isOwnerRole || isSuperAdmin;
  const { data: storeData } = useGetStoresQuery(
    { page: 1, page_size: 100, order_by: "id", order_direction: "asc" },
    { skip: !canAssign }
  );
  const stores = storeData?.data ?? [];
  const [assignStoreProduct, { isLoading: assigning }] = useAssignStoreProductMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const products = data?.data ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;

  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const isSaving = creating || updating;

  // ===== Handlers =====
  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1); // kembali ke halaman 1 saat kata kunci berubah
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const updateForm = (patch: Partial<ProductForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      category_id: String(p.category_id),
      name: p.name,
      sku: p.sku ?? "",
      barcode: p.barcode ?? "",
      purchase_price: String(p.purchase_price ?? "0"),
      selling_price: String(p.selling_price ?? "0"),
      image_url: p.image_url ?? "",
      image_file: null,
      remove_image: false,
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
  };

  const setProductImage = (file: File | null) => {
    updateForm({ image_file: file, remove_image: false });
  };

  const removeProductImage = () => {
    updateForm({ image_file: null, image_url: "", remove_image: true });
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    const categoryId = Number(form.category_id);
    if (!isValidId(categoryId)) {
      setFormError("Pilih kategori terlebih dahulu.");
      return;
    }

    const base = {
      category_id: categoryId,
      name: form.name.trim(),
      sku: form.sku.trim(),
      barcode: form.barcode.trim(),
      purchase_price: form.purchase_price.trim() || "0",
      selling_price: form.selling_price.trim() || "0",
    };

    let body: ProductMutationBody;
    if (form.image_file) {
      // Kirim multipart hanya saat ada file baru.
      const formData = new FormData();
      formData.append("category_id", String(base.category_id));
      formData.append("name", base.name);
      formData.append("sku", base.sku);
      formData.append("barcode", base.barcode);
      formData.append("purchase_price", base.purchase_price);
      formData.append("selling_price", base.selling_price);
      formData.append("image", form.image_file);
      body = formData;
    } else if (editingId !== null && form.remove_image) {
      const updateBody: UpdateProductDto = { ...base, remove_image: true };
      body = updateBody;
    } else {
      body = {
        ...base,
        ...(form.image_url ? { image_url: form.image_url } : {}),
      };
    }

    try {
      if (editingId !== null) {
        await updateProduct({ id: editingId, data: body }).unwrap();
        notify.success("Produk diperbarui.");
      } else {
        await createProduct(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("Produk ditambahkan.");
      }
      closeModal();
    } catch (err) {
      console.error("save product error:", err);
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan produk. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (p: Product) => {
    const confirmed = await confirmDialog({
      title: "Hapus produk",
      message: `Hapus produk "${p.name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteProduct(p.id).unwrap();
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (products.length === 1 && page > 1) setPage(page - 1);
      notify.success("Produk dihapus.");
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menghapus produk.";
      notify.error(message);
    }
  };

  // ===== Handlers assign =====
  const openAssign = (p: Product) => {
    setAssignTarget(p);
    setAssignForm({
      store_id: storeId !== null ? String(storeId) : "",
      selling_price: "",
      min_stock: "0",
    });
    setAssignError("");
  };

  const closeAssign = () => {
    setAssignTarget(null);
    setAssignForm({ ...emptyAssignForm });
    setAssignError("");
  };

  const updateAssignForm = (patch: Partial<AssignForm>) =>
    setAssignForm((prev) => ({ ...prev, ...patch }));

  const handleAssign = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setAssignError("");

    if (!assignTarget) return;

    const assignStoreId = Number(assignForm.store_id);
    if (!isValidId(assignStoreId)) {
      setAssignError("Pilih toko tujuan terlebih dahulu.");
      return;
    }

    const rawPrice = assignForm.selling_price.trim();
    if (rawPrice !== "" && Number(rawPrice) < 0) {
      setAssignError("Harga jual tidak boleh negatif.");
      return;
    }

    const minStock = Number(assignForm.min_stock);
    if (!Number.isInteger(minStock) || minStock < 0) {
      setAssignError("Minimum stok harus berupa angka bulat >= 0.");
      return;
    }

    try {
      await assignStoreProduct({
        store_id: assignStoreId,
        product_id: assignTarget.id,
        selling_price: rawPrice === "" ? null : rawPrice,
        min_stock: minStock,
      }).unwrap();
      closeAssign();
      // Segarkan katalog supaya status assignment terbaru terbaca.
      refetch();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal men-assign produk ke toko.";
      setAssignError(message);
    }
  };

  return {
    // data
    products,
    categories,
    isCategoriesLoading,
    pagination,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    // status
    isLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    // assignment
    canAssign,
    canManageMaster,
    stores,
    assigning,
    assignTarget,
    assignForm,
    assignError,
    // ui state
    view,
    setView,
    query,
    showModal,
    editingId,
    form,
    formError,
    imagePreview,
    // handlers
    handleSearch,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    setProductImage,
    removeProductImage,
    handleSubmit,
    handleDelete,
    openAssign,
    closeAssign,
    updateAssignForm,
    handleAssign,
  };
}