import { useEffect, useState, type FormEvent } from "react";
import {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} from "../features/category/categoryApi";
import type { CreateCategoryDto, Category } from "../types/dto_category";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";

export const PAGE_SIZE = 8;

// Sesuaikan dengan nilai status di backend
export const STATUSES = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

// Form memakai string semua (parent_id diubah ke number saat submit).
// Kategori adalah master data milik OWNER, jadi tidak lagi butuh store_id.
export interface CategoryForm {
  category: string;
  status: string;
  /** Kosong = kategori root. */
  parent_id: string;
}

export const emptyForm: CategoryForm = {
  category: "",
  status: "active",
  parent_id: "",
};

// Dipakai UI untuk menentukan badge status. Sesuaikan jika backend memakai nilai lain
export const isActiveStatus = (v: string | null | undefined) => {
  const s = String(v ?? "").toLowerCase();
  return s === "active" || s === "true" || s === "aktif";
};

export function useCategory() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryForm>({ ...emptyForm });
  const [formError, setFormError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko)
  const { storeId } = useStoreId();

  // Kembali ke halaman 1 saat toko berganti
  useEffect(() => {
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } = useGetCategoriesQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
    ...(storeId !== null ? { store_id: storeId } : {}),
  });
  const [createCategory, { isLoading: creating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: updating }] = useUpdateCategoryMutation();
  const [deleteCategory, { isLoading: deleting }] = useDeleteCategoryMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const categories = data?.data ?? [];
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

  const updateForm = (patch: Partial<CategoryForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (c: Category) => {
    setEditingId(c.id);
    setForm({
      category: c.category,
      status: c.status,
      parent_id: c.parent_id != null ? String(c.parent_id) : "",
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

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    const parentRaw = form.parent_id.trim();
    const parentId = parentRaw === "" ? null : Number(parentRaw);
    if (parentId !== null && (!Number.isInteger(parentId) || parentId < 1)) {
      setFormError("Parent ID harus berupa angka yang valid.");
      return;
    }

    if (parentId !== null && parentId === editingId) {
      setFormError("Kategori tidak boleh menjadi parent dirinya sendiri.");
      return;
    }

    const body: CreateCategoryDto = {
      category: form.category.trim(),
      status: form.status,
      parent_id: parentId,
    };

    try {
      if (editingId !== null) {
        await updateCategory({ id: editingId, data: body }).unwrap();
        notify.success("Kategori diperbarui.");
      } else {
        await createCategory(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("Kategori ditambahkan.");
      }
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan kategori. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (c: Category) => {
    const confirmed = await confirmDialog({
      title: "Hapus kategori",
      message: `Hapus kategori "${c.category}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteCategory(c.id).unwrap();
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (categories.length === 1 && page > 1) setPage(page - 1);
      notify.success("Kategori dihapus.");
    } catch {
      notify.error("Gagal menghapus kategori.");
    }
  };

  return {
    // data
    categories,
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
    // ui state
    view,
    setView,
    query,
    showModal,
    editingId,
    form,
    formError,
    // handlers
    handleSearch,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
  };
}