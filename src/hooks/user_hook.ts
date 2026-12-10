import { useEffect, useState, type FormEvent } from "react";
import {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} from "../features/user/userApi";
import type { CreateUserDto, UpdateUserDto, User } from "../types/dto_user";
import { useDebounce } from "../utils/useDebounce";
import { ASSIGNABLE_ROLES as ROLES, parseRole } from "../utils/roles";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";

export const PAGE_SIZE = 8;

// Role yang boleh dibuat/diubah dari halaman ini (backend menolak SUPER_ADMIN).
export { ROLES };

// Form memakai string semua
export interface UserForm {
  name: string;
  email: string;
  password: string;
  role: string;
  is_active: boolean; // baru
}

export const emptyForm: UserForm = {
  name: "",
  email: "",
  password: "",
  role: "EMPLOYEE",
  is_active: true,
};

export function useUser() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = semua toko dalam lingkup user).
  const { storeId } = useStoreId();

  // Kembali ke halaman 1 saat toko berganti.
  useEffect(() => {
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } = useGetUsersQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
    ...(storeId !== null ? { store_id: storeId } : {}),
  });
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: deleting }] = useDeleteUserMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const users = data?.data ?? [];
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

  const updateForm = (patch: Partial<UserForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (u: User) => {
    setEditingId(u.id);
    setForm({
        name: u.name,
        email: u.email,
        password: "",
        role: parseRole(String(u.role)) ?? "EMPLOYEE",
        is_active: u.is_active ?? true,
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    const base = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        is_active: form.is_active,
    };

    try {
      if (editingId !== null) {
        const body: UpdateUserDto = { ...base };
        if (form.password) body.password = form.password; // kirim hanya jika diisi
        await updateUser({ id: editingId, data: body }).unwrap();
        notify.success("User diperbarui.");
      } else {
        const body: CreateUserDto = { ...base, password: form.password };
        await createUser(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("User ditambahkan.");
      }
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan user. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (u: User) => {
    const confirmed = await confirmDialog({
      title: "Hapus user",
      message: `Hapus user "${u.name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteUser(u.id).unwrap();
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (users.length === 1 && page > 1) setPage(page - 1);
      notify.success("User dihapus.");
    } catch {
      notify.error("Gagal menghapus user.");
    }
  };

  return {
    // data
    users,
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