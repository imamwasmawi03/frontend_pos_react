import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Hash,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import {
  useCreateSupplierMutation,
  useDeleteSupplierMutation,
  useGetSupplierSummaryQuery,
  useGetSuppliersQuery,
  useUpdateSupplierMutation,
} from "../../features/supplier/supplierApi";
import {
  MAX_PAYMENT_TERM_DAYS,
  type CreateSupplierDto,
  type Supplier,
  type SupplierListParams,
  type UpdateSupplierDto,
} from "../../types/dto_supplier";
import { useDebounce } from "../../utils/useDebounce";
import { useStoreId } from "../../context/StoreContext";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const PAGE_SIZE = 10;

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

/** Nilai formulir (semua string; dikonversi saat submit). */
interface SupplierForm {
  code: string;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  tax_number: string;
  payment_term_days: string;
  bank_account: string;
  is_active: boolean;
  notes: string;
}

const emptyForm = (): SupplierForm => ({
  code: "",
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  tax_number: "",
  payment_term_days: "",
  bank_account: "",
  is_active: true,
  notes: "",
});

const formFromSupplier = (supplier: Supplier): SupplierForm => ({
  code: supplier.code,
  name: supplier.name,
  contact_person: supplier.contact_person ?? "",
  phone: supplier.phone ?? "",
  email: supplier.email ?? "",
  address: supplier.address ?? "",
  city: supplier.city ?? "",
  tax_number: supplier.tax_number ?? "",
  payment_term_days:
    supplier.payment_term_days === null ? "" : String(supplier.payment_term_days),
  bank_account: supplier.bank_account ?? "",
  is_active: supplier.is_active,
  notes: supplier.notes ?? "",
});

/** Teks kosong dikirim sebagai null agar backend mengosongkan kolom. */
const nullable = (value: string) => (value.trim() ? value.trim() : null);

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

const termLabel = (days: number | null) => {
  if (days === null) return "Tunai";
  if (days === 0) return "Tunai";
  return `${days} hari`;
};

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
      <AlertCircle className="h-3.5 w-3.5" />
      Nonaktif
    </span>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-semibold leading-tight text-gray-800">{title}</h3>
              <p className="text-sm text-gray-500">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function SupplierPage() {
  const { storeId } = useStoreId();

  // ===== Daftar & filter =====
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const debouncedSearch = useDebounce(search, 350);

  const params: SupplierListParams = {
    page,
    page_size: PAGE_SIZE,
    order_by: "name",
    order_direction: "asc",
    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    ...(statusFilter === "active" ? { is_active: true } : {}),
    ...(statusFilter === "inactive" ? { is_active: false } : {}),
  };

  const {
    data: listData,
    isLoading,
    isFetching,
    isError,
  } = useGetSuppliersQuery(params);
  const { data: summaryData } = useGetSupplierSummaryQuery();

  const suppliers = listData?.data ?? [];
  const pagination = listData?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;
  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const summary = summaryData?.data;

  // ===== Mutasi =====
  const [createSupplier, { isLoading: creating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: updating }] = useUpdateSupplierMutation();
  const [deleteSupplier, { isLoading: deleting }] = useDeleteSupplierMutation();
  const saving = creating || updating;

  // ===== Modal tambah/ubah =====
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const updateForm = (patch: Partial<SupplierForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    setForm(formFromSupplier(supplier));
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setFormError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setNotice("");

    if (!form.code.trim()) {
      setFormError("Kode supplier wajib diisi.");
      return;
    }

    if (form.name.trim().length < 2) {
      setFormError("Nama supplier minimal 2 karakter.");
      return;
    }

    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Format email tidak valid.");
      return;
    }

    const termRaw = form.payment_term_days.trim();
    let paymentTerm: number | null = null;
    if (termRaw !== "") {
      const parsed = Number(termRaw);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_PAYMENT_TERM_DAYS) {
        setFormError(`Termin pembayaran harus bilangan bulat 0–${MAX_PAYMENT_TERM_DAYS} hari.`);
        return;
      }
      paymentTerm = parsed;
    }

    try {
      if (editing) {
        // Hanya kirim field yang berubah (update parsial).
        const original = formFromSupplier(editing);
        const patch: UpdateSupplierDto = {};
        if (form.code.trim() !== original.code) patch.code = form.code.trim();
        if (form.name.trim() !== original.name) patch.name = form.name.trim();
        if (form.contact_person !== original.contact_person) patch.contact_person = nullable(form.contact_person);
        if (form.phone !== original.phone) patch.phone = nullable(form.phone);
        if (form.email !== original.email) patch.email = nullable(form.email);
        if (form.address !== original.address) patch.address = nullable(form.address);
        if (form.city !== original.city) patch.city = nullable(form.city);
        if (form.tax_number !== original.tax_number) patch.tax_number = nullable(form.tax_number);
        if (form.payment_term_days !== original.payment_term_days) patch.payment_term_days = paymentTerm;
        if (form.bank_account !== original.bank_account) patch.bank_account = nullable(form.bank_account);
        if (form.is_active !== original.is_active) patch.is_active = form.is_active;
        if (form.notes !== original.notes) patch.notes = nullable(form.notes);

        if (Object.keys(patch).length === 0) {
          setNotice("Tidak ada perubahan untuk disimpan.");
          return;
        }

        await updateSupplier({ id: editing.id, data: patch }).unwrap();
      } else {
        const payload: CreateSupplierDto = {
          code: form.code.trim(),
          name: form.name.trim(),
          contact_person: nullable(form.contact_person),
          phone: nullable(form.phone),
          email: nullable(form.email),
          address: nullable(form.address),
          city: nullable(form.city),
          tax_number: nullable(form.tax_number),
          payment_term_days: paymentTerm,
          bank_account: nullable(form.bank_account),
          is_active: form.is_active,
          notes: nullable(form.notes),
          // Toko aktif hanya dicatat sebagai asal pendaftaran.
          ...(storeId !== null ? { store_id: storeId } : {}),
        };
        await createSupplier(payload).unwrap();
      }

      setModalOpen(false);
      setEditing(null);
      const message = editing ? "Supplier diperbarui." : "Supplier ditambahkan.";
      setNotice(message);
      notify.success(message);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan supplier."));
    }
  };

  const handleDelete = async (supplier: Supplier) => {
    const confirmed = await confirmDialog({
      title: "Hapus supplier",
      message: `Hapus supplier "${supplier.name}"? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    setNotice("");
    try {
      await deleteSupplier(supplier.id).unwrap();
      setNotice("Supplier dihapus.");
      notify.success("Supplier dihapus.");
      if (suppliers.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal menghapus supplier."));
    }
  };

  const stats = useMemo(
    () => [
      {
        label: "Total Supplier",
        value: summary?.total ?? totalItems,
        icon: Building2,
        featured: true,
      },
      { label: "Aktif", value: summary?.active ?? 0, icon: CheckCircle2 },
      { label: "Nonaktif", value: summary?.inactive ?? 0, icon: AlertCircle },
      { label: "Hasil Filter", value: totalItems, icon: Users },
    ],
    [summary, totalItems],
  );

  const goToPage = (next: number) => {
    if (next >= 1 && next <= totalPages) setPage(next);
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPage(1);
  };

  return (
    <DashboardLayout>
      {/* Judul */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Supplier</h1>
          <p className="text-sm text-gray-500">
            Data supplier untuk semua toko milik Anda
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          Supplier Baru
        </button>
      </div>

      {/* Ringkasan */}
      <div className="hidden grid-cols-2 gap-4 sm:grid lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, featured }) => (
          <div
            key={label}
            className={
              featured
                ? "relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200"
                : "rounded-3xl border border-gray-100 bg-white p-5 shadow-sm"
            }
          >
            {featured && (
              <>
                <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                <div className="absolute -bottom-10 right-10 h-20 w-20 rounded-full bg-white/10" />
              </>
            )}
            <div className="relative flex items-center gap-4">
              <div
                className={
                  featured
                    ? "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white"
                    : "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600"
                }
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className={featured ? "text-sm text-blue-100" : "text-sm text-gray-500"}>{label}</p>
                <p className={featured ? "truncate text-2xl font-bold" : "truncate text-2xl font-bold text-gray-900"}>
                  {value}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {notice}
          </span>
          <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice("")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Daftar */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <div className="space-y-4 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold leading-tight text-gray-800">Daftar Supplier</h2>
              <p className="text-sm text-gray-500">{totalItems} supplier ditemukan</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative sm:w-72">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari kode, nama, kontak, email"
                  className="w-full rounded-xl border border-transparent bg-gray-100 py-2.5 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
                {[
                  { value: "" as const, label: "Semua" },
                  { value: "active" as const, label: "Aktif" },
                  { value: "inactive" as const, label: "Nonaktif" },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => {
                      setStatusFilter(option.value);
                      setPage(1);
                    }}
                    className={
                      statusFilter === option.value
                        ? "rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 shadow-sm"
                        : "rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={resetFilters}
                title="Reset filter"
                aria-label="Reset filter"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Loading / error / kosong */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat supplier...
          </div>
        )}

        {isError && (
          <div className="mx-6 mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            Gagal memuat data supplier. Coba muat ulang halaman.
          </div>
        )}

        {!isLoading && !isError && suppliers.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <Building2 className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold text-gray-800">Belum ada supplier</p>
              <p className="text-sm text-gray-500">
                {search || statusFilter
                  ? "Tidak ada supplier yang cocok dengan filter."
                  : "Tambahkan supplier pertama untuk mulai mencatat pemasok barang."}
              </p>
            </div>
            {!search && !statusFilter && (
              <button
                type="button"
                onClick={openAdd}
                className="mt-1 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Supplier Baru
              </button>
            )}
          </div>
        )}

        {/* Tabel */}
        {suppliers.length > 0 && (
          <div className={`overflow-x-auto ${isFetching ? "opacity-60 transition" : ""}`}>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Supplier</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold">Alamat</th>
                  <th className="px-4 py-3 font-semibold">Termin</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {suppliers.map((supplier) => (
                  <tr key={supplier.id} className="transition hover:bg-blue-50/40">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-sm font-bold text-white">
                          {initials(supplier.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-800">{supplier.name}</p>
                          <p className="text-xs text-gray-400">{supplier.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-gray-700">{supplier.contact_person || "-"}</p>
                      <p className="text-xs text-gray-400">{supplier.phone || "-"}</p>
                    </td>
                    <td className="max-w-[220px] px-4 py-4">
                      <p className="truncate text-gray-600">{supplier.address || "-"}</p>
                      <p className="text-xs text-gray-400">{supplier.city || "-"}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-600">{termLabel(supplier.payment_term_days)}</td>
                    <td className="px-4 py-4">
                      <StatusBadge active={supplier.is_active} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={`Ubah ${supplier.name}`}
                          onClick={() => openEdit(supplier)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${supplier.name}`}
                          disabled={deleting}
                          onClick={() => handleDelete(supplier)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-6 py-4 text-sm text-gray-500 sm:flex-row">
            <p>
              Menampilkan {from}–{to} dari {totalItems}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium text-gray-700">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Halaman berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal tambah / ubah */}
      {modalOpen && (
        <Modal
          title={editing ? "Ubah Supplier" : "Supplier Baru"}
          subtitle={editing ? editing.code : "Isi data supplier di bawah ini"}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit}>
            <div className="space-y-5 px-6 pb-2">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="code" className="mb-1 block text-sm font-medium text-gray-700">
                    Kode Supplier <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="code"
                      type="text"
                      maxLength={50}
                      value={form.code}
                      onChange={(event) => updateForm({ code: event.target.value })}
                      placeholder="SUP-001"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
                    Nama Supplier <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="name"
                      type="text"
                      maxLength={150}
                      value={form.name}
                      onChange={(event) => updateForm({ name: event.target.value })}
                      placeholder="PT Sumber Makmur"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact_person" className="mb-1 block text-sm font-medium text-gray-700">
                    Nama Kontak
                  </label>
                  <div className="relative">
                    <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="contact_person"
                      type="text"
                      maxLength={150}
                      value={form.contact_person}
                      onChange={(event) => updateForm({ contact_person: event.target.value })}
                      placeholder="Budi"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">
                    Telepon
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="phone"
                      type="tel"
                      maxLength={30}
                      value={form.phone}
                      onChange={(event) => updateForm({ phone: event.target.value })}
                      placeholder="0812-3456-7890"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    maxLength={150}
                    value={form.email}
                    onChange={(event) => updateForm({ email: event.target.value })}
                    placeholder="supplier@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-1 block text-sm font-medium text-gray-700">
                  Alamat
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <textarea
                    id="address"
                    rows={2}
                    value={form.address}
                    onChange={(event) => updateForm({ address: event.target.value })}
                    placeholder="Jl. Contoh No. 1"
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
                    Kota
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="city"
                      type="text"
                      maxLength={100}
                      value={form.city}
                      onChange={(event) => updateForm({ city: event.target.value })}
                      placeholder="Medan"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="tax_number" className="mb-1 block text-sm font-medium text-gray-700">
                    NPWP
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="tax_number"
                      type="text"
                      maxLength={50}
                      value={form.tax_number}
                      onChange={(event) => updateForm({ tax_number: event.target.value })}
                      placeholder="01.234.567.8-901.000"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="payment_term_days" className="mb-1 block text-sm font-medium text-gray-700">
                    Termin Pembayaran (hari)
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="payment_term_days"
                      type="number"
                      min={0}
                      max={MAX_PAYMENT_TERM_DAYS}
                      value={form.payment_term_days}
                      onChange={(event) => updateForm({ payment_term_days: event.target.value })}
                      placeholder="Kosongkan untuk tunai"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bank_account" className="mb-1 block text-sm font-medium text-gray-700">
                    Rekening Bank
                  </label>
                  <div className="relative">
                    <Landmark className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      id="bank_account"
                      type="text"
                      maxLength={100}
                      value={form.bank_account}
                      onChange={(event) => updateForm({ bank_account: event.target.value })}
                      placeholder="BCA 1234567890"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="notes" className="mb-1 block text-sm font-medium text-gray-700">
                  Catatan
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  value={form.notes}
                  onChange={(event) => updateForm({ notes: event.target.value })}
                  placeholder="Catatan tambahan (opsional)"
                  className="w-full resize-none rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Status</p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  {[
                    { value: true, label: "Aktif" },
                    { value: false, label: "Nonaktif" },
                  ].map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => updateForm({ is_active: option.value })}
                      className={
                        form.is_active === option.value
                          ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                          : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                      }
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-gray-400">
                  Supplier nonaktif tetap tersimpan tetapi tidak ditawarkan saat membuat dokumen pembelian.
                </p>
              </div>
            </div>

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
                disabled={saving}
                className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-70"
              >
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Supplier"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  );
}
