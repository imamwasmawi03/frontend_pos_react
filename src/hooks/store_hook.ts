import { useState, type FormEvent } from "react";
import {
  useGetStoresQuery,
  useCreateStoreMutation,
  useUpdateStoreMutation,
  useDeleteStoreMutation,
} from "../features/store/storeApi";
import type { CreateStoreDto, Store } from "../types/dto_store";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";
// import { useSession } from "../context/SessionContext";

export const PAGE_SIZE = 8;

// Form memakai string semua (owner_id diubah ke number saat submit)
export interface StoreForm {
  name_store: string;
  number_store: string;
  addres_store: string;
  logo_store: string;
  owner_id: string;
}

export const emptyForm: StoreForm = {
  name_store: "",
  number_store: "",
  addres_store: "",
  logo_store: "",
  owner_id: "",
};

export function useStore() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<StoreForm>({ ...emptyForm });
  const [formError, setFormError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko).
  // Halaman ini mengelola daftar toko, jadi daftar TIDAK difilter per toko.
  const { storeId, setStoreId } = useStoreId();
  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } = useGetStoresQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
  });
  const [createStore, { isLoading: creating }] = useCreateStoreMutation();
  const [updateStore, { isLoading: updating }] = useUpdateStoreMutation();
  const [deleteStore, { isLoading: deleting }] = useDeleteStoreMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const stores = data?.data ?? [];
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

  const updateForm = (patch: Partial<StoreForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (s: Store) => {
    setEditingId(s.id);
    setForm({
      name_store: s.name_store,
      number_store: s.number_store,
      addres_store: s.addres_store,
      logo_store: s.logo_store,
      owner_id: String(s.owner_id),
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    const body: CreateStoreDto = {
      name_store: form.name_store.trim(),
      number_store: form.number_store.trim(),
      addres_store: form.addres_store.trim(),
      logo_store: form.logo_store.trim()
    };

    try {
      if (editingId !== null) {
        await updateStore({ id: editingId, data: body }).unwrap();
        notify.success("Toko diperbarui.");
      } else {
        await createStore(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("Toko ditambahkan.");
      }
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan toko. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (s: Store) => {
    const confirmed = await confirmDialog({
      title: "Hapus toko",
      message: `Hapus toko "${s.name_store}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteStore(s.id).unwrap();
      // Jika toko yang dihapus sedang dipilih di header, kembali ke Semua Toko
      if (storeId === s.id) setStoreId(null);
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (stores.length === 1 && page > 1) setPage(page - 1);
      notify.success("Toko dihapus.");
    } catch {
      notify.error("Gagal menghapus toko.");
    }
  };

  return {
    // data
    stores,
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