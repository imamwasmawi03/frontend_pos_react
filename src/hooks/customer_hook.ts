import { useEffect, useState, type FormEvent } from "react";
import {
  useGetCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
} from "../features/customer/customerApi";
import type { CreateCustomerDto, Customer } from "../types/dto_customer";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";

export const PAGE_SIZE = 8;

// Sesuaikan dengan nilai gender di backend
export const GENDERS = [
  { value: "male", label: "Laki-laki" },
  { value: "female", label: "Perempuan" },
];

// Form memakai string semua (store_id diubah ke number saat submit)
export interface CustomerForm {
  store_id: string;
  customer_code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  date_of_birth: string; // "YYYY-MM-DD"
  balance: string;
  credit_limit: string;
  is_active: boolean; // diubah ke string saat submit
  is_member: boolean;
  membership_tier_id: string; // "" = otomatis dari poin
}

export const emptyForm: CustomerForm = {
  store_id: "",
  customer_code: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  gender: "male",
  date_of_birth: "",
  balance: "0",
  credit_limit: "0",
  is_active: true,
  is_member: false,
  membership_tier_id: "",
};

// is_active di API bertipe string. Sesuaikan jika backend memakai nilai lain
const toActiveString = (v: boolean) => (v ? "true" : "false");
export const isActiveValue = (v: string | boolean | null | undefined) =>
  v === true || String(v).toLowerCase() === "true" || String(v).toLowerCase() === "active";

export function useCustomer() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CustomerForm>({ ...emptyForm });
  const [formError, setFormError] = useState("");

  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko)
  const { storeId } = useStoreId();

  // Kembali ke halaman 1 saat toko berganti
  useEffect(() => {
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } = useGetCustomersQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
    ...(storeId !== null ? { store_id: storeId } : {}),
  });
  const [createCustomer, { isLoading: creating }] = useCreateCustomerMutation();
  const [updateCustomer, { isLoading: updating }] = useUpdateCustomerMutation();
  const [deleteCustomer, { isLoading: deleting }] = useDeleteCustomerMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const customers = data?.data ?? [];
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

  const updateForm = (patch: Partial<CustomerForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    // Store ID terisi otomatis dari toko yang dipilih di header
    setForm({ ...emptyForm, store_id: storeId !== null ? String(storeId) : "" });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (c: Customer) => {
    setEditingId(c.id);
    setForm({
      store_id: String(c.store_id),
      customer_code: c.customer_code,
      name: c.name,
      email: c.email,
      phone: c.phone,
      address: c.address,
      gender: c.gender,
      date_of_birth: c.date_of_birth?.slice(0, 10) ?? "", // jaga-jaga jika ada bagian waktu
      balance: String(c.balance ?? "0"),
      credit_limit: String(c.credit_limit ?? "0"),
      is_active: isActiveValue(c.is_active),
      is_member: Boolean(c.is_member),
      membership_tier_id:
        c.membership_tier_id != null ? String(c.membership_tier_id) : "",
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

    const formStoreId = Number(form.store_id);
    if (!Number.isInteger(formStoreId) || formStoreId < 1) {
      setFormError("Store ID harus berupa angka yang valid.");
      return;
    }

    // Point tidak dikirim: saldo point hanya berubah lewat transaksi/penyesuaian
    // di halaman Point agar tetap konsisten dengan riwayatnya.
    // Nomor keanggotaan unik dibuat otomatis oleh backend.
    const body: CreateCustomerDto = {
      store_id: formStoreId,
      customer_code: form.customer_code.trim(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      gender: form.gender,
      date_of_birth: form.date_of_birth,
      balance: form.balance.trim() || "0",
      credit_limit: form.credit_limit.trim() || "0",
      is_active: toActiveString(form.is_active),
      is_member: form.is_member,
      membership_tier_id: null,
    };

    try {
      if (editingId !== null) {
        await updateCustomer({ id: editingId, data: body }).unwrap();
        notify.success("Pelanggan diperbarui.");
      } else {
        await createCustomer(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("Pelanggan ditambahkan.");
      }
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan pelanggan. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (c: Customer) => {
    const confirmed = await confirmDialog({
      title: "Hapus pelanggan",
      message: `Hapus pelanggan "${c.name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteCustomer(c.id).unwrap();
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (customers.length === 1 && page > 1) setPage(page - 1);
      notify.success("Pelanggan dihapus.");
    } catch {
      notify.error("Gagal menghapus pelanggan.");
    }
  };

  return {
    // data
    customers,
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