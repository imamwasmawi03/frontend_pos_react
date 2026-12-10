import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  Check,
  Clock,
  FileText,
  Loader2,
  Megaphone,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import { useStoreId } from "../../context/StoreContext";
import { useGetStoresQuery } from "../../features/store/storeApi";
import { useGetCustomersQuery } from "../../features/customer/customerApi";
import {
  useCancelBroadcastMutation,
  useCancelCampaignMutation,
  useCancelReminderMutation,
  useCreateBroadcastMutation,
  useCreateCampaignMutation,
  useCreateReminderMutation,
  useCreateTemplateMutation,
  useDeleteBroadcastMutation,
  useDeleteCampaignMutation,
  useDeleteReminderMutation,
  useDeleteTemplateMutation,
  useListBroadcastRecipientsQuery,
  useListBroadcastsQuery,
  useListCampaignRecipientsQuery,
  useListCampaignsQuery,
  useListRemindersQuery,
  useListTemplatesQuery,
  useSendBroadcastMutation,
  useSendCampaignMutation,
  useSendReminderMutation,
  useUpdateReminderMutation,
  useUpdateTemplateMutation,
  useListWhatsAppOrdersQuery,
  useConfirmWhatsAppOrderMutation,
  useCancelWhatsAppOrderMutation,
} from "../../features/whatsapp/whatsappMessagingApi";
import type {
  BroadcastData,
  CampaignData,
  CreateBroadcastDto,
  CreateCampaignDto,
  CreateReminderDto,
  CreateTemplateDto,
  MessageAudience,
  ReminderData,
  ReminderRecurrence,
  TemplateData,
  UpdateReminderDto,
  WhatsAppOrderData,
} from "../../types/dto_whatsapp_messaging";
import type { Customer } from "../../types/dto_customer";
import { useDebounce } from "../../utils/useDebounce";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const PAGE_SIZE = 10;

const inputClass =
  "w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200";

const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500";

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

/** Nilai `datetime-local` -> RFC3339 (UTC). */
const toIso = (local: string) => {
  if (!local) return null;
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** RFC3339 -> nilai `datetime-local` pada zona waktu browser. */
const toLocalInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

const defaultScheduleInput = () => {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

/**
 * Halaman daftar yang otomatis kembali ke halaman 1 saat filter berubah,
 * tanpa efek samping `useEffect` (menghindari render berantai).
 */
function useFilteredPage(filterKey: string) {
  const [state, setState] = useState({ key: filterKey, page: 1 });
  const page = state.key === filterKey ? state.page : 1;
  const setPage = (next: number) => setState({ key: filterKey, page: next });
  return [page, setPage] as const;
}

// ==================== BADGE ====================

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SCHEDULED: "bg-amber-50 text-amber-600",
  QUEUED: "bg-blue-50 text-blue-600",
  RUNNING: "bg-indigo-50 text-indigo-600",
  PAUSED: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-600",
  FAILED: "bg-red-50 text-red-600",
  CANCELLED: "bg-gray-100 text-gray-500",
  PENDING: "bg-amber-50 text-amber-600",
  SENT: "bg-emerald-50 text-emerald-600",
  SKIPPED: "bg-gray-100 text-gray-500",
};

function StatusBadge({ status }: { status: string }) {
  const label = (status || "—").toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        STATUS_STYLES[label] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </span>
  );
}

// ==================== MODAL ====================

function Modal({
  title,
  subtitle,
  icon,
  wide,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92vh] w-full ${
          wide ? "max-w-2xl" : "max-w-lg"
        } overflow-y-auto rounded-3xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-200">
              {icon}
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

// ==================== CUSTOMER PICKER ====================

function CustomerPicker({
  storeId,
  selectedIds,
  multiple,
  onChange,
  onSelect,
}: {
  storeId: number | null;
  selectedIds: number[];
  multiple: boolean;
  onChange: (ids: number[]) => void;
  onSelect?: (customer: Customer) => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 300);

  const { data, isFetching } = useGetCustomersQuery({
    page: 1,
    page_size: 100,
    search: debounced.trim() || undefined,
    store_id: storeId ?? undefined,
  });

  const customers = data?.data ?? [];

  const toggle = (customer: Customer) => {
    const active = selectedIds.includes(customer.id);
    if (!multiple) {
      onChange(active ? [] : [customer.id]);
    } else {
      onChange(
        active
          ? selectedIds.filter((id) => id !== customer.id)
          : [...selectedIds, customer.id],
      );
    }
    onSelect?.(customer);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="relative border-b border-gray-100 p-2">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari pelanggan berdasarkan nama / nomor..."
          className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
      </div>

      <div className="max-h-56 overflow-y-auto">
        {isFetching && customers.length === 0 && (
          <div className="flex items-center gap-2 px-4 py-6 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat pelanggan...
          </div>
        )}

        {!isFetching && customers.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-gray-500">
            Tidak ada pelanggan yang cocok.
          </p>
        )}

        {customers.map((customer) => {
          const checked = selectedIds.includes(customer.id);
          return (
            <label
              key={customer.id}
              className={`flex cursor-pointer items-center gap-3 border-b border-gray-50 px-3 py-2.5 text-sm transition last:border-0 hover:bg-emerald-50/40 ${
                checked ? "bg-emerald-50/60" : ""
              }`}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={multiple ? undefined : "wa-customer"}
                checked={checked}
                onChange={() => toggle(customer)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-gray-800">
                  {customer.name}
                </span>
                <span className="block truncate text-xs text-gray-500">
                  {customer.phone || "Tanpa nomor telepon"}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {multiple && (
        <div className="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
          {selectedIds.length} pelanggan dipilih
        </div>
      )}
    </div>
  );
}

// ==================== TEMPLATE ====================

const TEMPLATE_CATEGORIES = [
  { value: "RECEIPT", label: "Struk" },
  { value: "REMINDER", label: "Pengingat" },
  { value: "PROMO", label: "Promo" },
  { value: "FOLLOW_UP", label: "Tindak Lanjut" },
  { value: "CUSTOM", label: "Kustom" },
];

interface TemplateForm {
  name: string;
  category: string;
  body: string;
  is_active: boolean;
}

const emptyTemplateForm: TemplateForm = {
  name: "",
  category: "CUSTOM",
  body: "",
  is_active: true,
};

function TemplateTab({ storeId, storeNames }: TabProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useFilteredPage(
    `${storeId ?? "all"}|${debouncedSearch}|${category}`,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TemplateData | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyTemplateForm);
  const [formError, setFormError] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useListTemplatesQuery({
    store_id: storeId ?? undefined,
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    category: category || undefined,
  });

  const [createTemplate, { isLoading: creating }] = useCreateTemplateMutation();
  const [updateTemplate, { isLoading: updating }] = useUpdateTemplateMutation();
  const [deleteTemplate, { isLoading: deleting }] = useDeleteTemplateMutation();
  const saving = creating || updating;

  const templates = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyTemplateForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (template: TemplateData) => {
    setEditing(template);
    setForm({
      name: template.name,
      category: template.category,
      body: template.body,
      is_active: template.is_active,
    });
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

    if (form.name.trim().length < 2) {
      setFormError("Nama template minimal 2 karakter.");
      return;
    }
    if (!form.body.trim()) {
      setFormError("Isi template wajib diisi.");
      return;
    }

    try {
      if (editing) {
        await updateTemplate({
          id: editing.id,
          data: {
            name: form.name.trim(),
            category: form.category,
            body: form.body.trim(),
            is_active: form.is_active,
          },
        }).unwrap();
        notify.success("Template diperbarui.");
      } else {
        if (storeId === null) {
          setFormError("Pilih toko aktif di header terlebih dahulu.");
          return;
        }
        const payload: CreateTemplateDto = {
          store_id: storeId,
          name: form.name.trim(),
          category: form.category,
          body: form.body.trim(),
          is_active: form.is_active,
        };
        await createTemplate(payload).unwrap();
        notify.success("Template dibuat.");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan template."));
    }
  };

  const handleDelete = async (template: TemplateData) => {
    const ok = await confirmDialog({
      title: "Hapus template",
      message: `Hapus template "${template.name}"? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteTemplate(template.id).unwrap();
      notify.success("Template dihapus.");
      if (templates.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal menghapus template."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama template..."
            className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Semua kategori</option>
          {TEMPLATE_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>

        <button
          type="button"
          onClick={openAdd}
          disabled={storeId === null}
          title={storeId === null ? "Pilih toko aktif di header" : undefined}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Template Baru
        </button>
      </div>

      {storeId === null && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Pilih toko aktif di header untuk membuat template, siaran, campaign, atau pengingat baru.
        </div>
      )}

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat template. Coba muat ulang.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        {isLoading && templates.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat template...
          </div>
        ) : templates.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FileText className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">Belum ada template</p>
            <p className="mt-1 text-sm text-gray-500">
              Simpan pesan yang sering dipakai agar pembuatan siaran lebih cepat.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Isi Pesan</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Toko</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {templates.map((template) => (
                  <tr key={template.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">{template.name}</p>
                      <p className="text-xs text-gray-400">
                        Diperbarui {formatDateTime(template.updated_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
                        {TEMPLATE_CATEGORIES.find((c) => c.value === template.category)?.label ??
                          template.category}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="truncate text-gray-600">{template.body}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={template.is_active ? "SENT" : "SKIPPED"} />
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {storeNames.get(template.store_id) ?? `Toko #${template.store_id}`}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(template)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-300 hover:text-emerald-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => handleDelete(template)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <Pager
            from={(page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, total)}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="template"
          />
        )}
      </div>

      {modalOpen && (
        <Modal
          title={editing ? "Ubah Template" : "Template Baru"}
          subtitle="Pesan tersimpan yang dapat dipakai berulang"
          icon={<FileText className="h-6 w-6" />}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
            <div>
              <label className={labelClass}>Nama Template</label>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="Contoh: Promo Akhir Tahun"
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Kategori</label>
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, category: event.target.value }))
                  }
                  className={inputClass}
                >
                  {TEMPLATE_CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, is_active: event.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Aktif
                </label>
              </div>
            </div>

            <div>
              <label className={labelClass}>Isi Pesan</label>
              <textarea
                value={form.body}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, body: event.target.value }))
                }
                rows={6}
                placeholder="Tulis pesan WhatsApp..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="h-10 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Simpan Perubahan" : "Buat Template"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ==================== RECIPIENTS ====================

function RecipientsModal({
  kind,
  id,
  name,
  onClose,
}: {
  kind: "broadcast" | "campaign";
  id: number;
  name: string;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");

  const params = {
    page,
    page_size: PAGE_SIZE,
    status: status || undefined,
  };

  const broadcast = useListBroadcastRecipientsQuery(
    { broadcastId: id, params },
    { skip: kind !== "broadcast" },
  );
  const campaign = useListCampaignRecipientsQuery(
    { campaignId: id, params },
    { skip: kind !== "campaign" },
  );

  const active = kind === "broadcast" ? broadcast : campaign;
  const recipients = active.data?.data ?? [];
  const meta = active.data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);

  return (
    <Modal
      title="Status Penerima"
      subtitle={name}
      icon={<Users className="h-6 w-6" />}
      wide
      onClose={onClose}
    >
      <div className="space-y-4 px-6 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          >
            <option value="">Semua status</option>
            <option value="PENDING">PENDING</option>
            <option value="QUEUED">QUEUED</option>
            <option value="SENT">SENT</option>
            <option value="FAILED">FAILED</option>
            <option value="SKIPPED">SKIPPED</option>
          </select>
          <button
            type="button"
            onClick={() => active.refetch()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
          >
            <RefreshCw
              className={`h-4 w-4 ${active.isFetching ? "animate-spin" : ""}`}
            />
            Muat ulang
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200/70">
          {active.isLoading && recipients.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-8 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              Memuat penerima...
            </div>
          ) : recipients.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-gray-500">
              Tidak ada penerima untuk filter ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nomor</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Percobaan</th>
                    <th className="px-4 py-3 font-semibold">Terkirim</th>
                    <th className="px-4 py-3 font-semibold">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recipients.map((recipient) => (
                    <tr key={recipient.id}>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {recipient.phone_number}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={recipient.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-600">{recipient.attempts}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatDateTime(recipient.sent_at)}
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <p className="truncate text-red-500">
                          {recipient.error_message ?? "—"}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {total > 0 && (
            <Pager
              from={(page - 1) * PAGE_SIZE + 1}
              to={Math.min(page * PAGE_SIZE, total)}
              total={total}
              page={page}
              totalPages={totalPages}
              onPage={setPage}
              label="penerima"
            />
          )}
        </div>
      </div>
    </Modal>
  );
}

// ==================== BROADCAST ====================

const AUDIENCES: { value: MessageAudience; label: string }[] = [
  { value: "ALL", label: "Semua pelanggan aktif" },
  { value: "MEMBERS", label: "Pelanggan member" },
  { value: "BIRTHDAY", label: "Ulang tahun hari ini" },
  { value: "INACTIVE", label: "Pelanggan tidak aktif" },
  { value: "CUSTOM", label: "Pilih pelanggan tertentu" },
];

type SendMode = "draft" | "now" | "schedule";

interface BroadcastForm {
  name: string;
  template_id: string;
  message_body: string;
  audience: MessageAudience;
  mode: SendMode;
  scheduled_at: string;
  customer_ids: number[];
}

const emptyBroadcastForm = (): BroadcastForm => ({
  name: "",
  template_id: "",
  message_body: "",
  audience: "ALL",
  mode: "draft",
  scheduled_at: defaultScheduleInput(),
  customer_ids: [],
});

function BroadcastTab({ storeId, storeNames }: TabProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useFilteredPage(
    `${storeId ?? "all"}|${debouncedSearch}|${status}`,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BroadcastForm>(emptyBroadcastForm);
  const [formError, setFormError] = useState("");
  const [recipientsOf, setRecipientsOf] = useState<BroadcastData | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useListBroadcastsQuery({
    store_id: storeId ?? undefined,
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
  });

  const { data: templatesData } = useListTemplatesQuery({
    store_id: storeId ?? undefined,
    page: 1,
    page_size: 100,
    active_only: true,
  });

  const [createBroadcast, { isLoading: creating }] = useCreateBroadcastMutation();
  const [sendBroadcast, { isLoading: sending }] = useSendBroadcastMutation();
  const [cancelBroadcast, { isLoading: cancelling }] = useCancelBroadcastMutation();
  const [deleteBroadcast, { isLoading: deleting }] = useDeleteBroadcastMutation();

  const broadcasts = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const templates = templatesData?.data ?? [];
  const busy = sending || cancelling || deleting;

  const openAdd = () => {
    setForm(emptyBroadcastForm());
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (creating) return;
    setModalOpen(false);
    setFormError("");
  };

  const applyTemplate = (value: string) => {
    const template = templates.find((item) => String(item.id) === value);
    setForm((prev) => ({
      ...prev,
      template_id: value,
      message_body: template ? template.body : prev.message_body,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (storeId === null) {
      setFormError("Pilih toko aktif di header terlebih dahulu.");
      return;
    }
    if (form.name.trim().length < 2) {
      setFormError("Nama siaran minimal 2 karakter.");
      return;
    }
    if (!form.template_id && !form.message_body.trim()) {
      setFormError("Pilih template atau tulis isi pesan.");
      return;
    }
    if (form.audience === "CUSTOM" && form.customer_ids.length === 0) {
      setFormError("Pilih minimal satu pelanggan untuk audiens kustom.");
      return;
    }

    const scheduledAt = form.mode === "schedule" ? toIso(form.scheduled_at) : null;
    if (form.mode === "schedule" && !scheduledAt) {
      setFormError("Jadwal pengiriman tidak valid.");
      return;
    }

    try {
      const payload: CreateBroadcastDto = {
        store_id: storeId,
        name: form.name.trim(),
        template_id: form.template_id ? Number(form.template_id) : null,
        message_body: form.message_body.trim() || null,
        audience: form.audience,
        send_now: form.mode === "now",
        scheduled_at: scheduledAt,
        customer_ids: form.audience === "CUSTOM" ? form.customer_ids : null,
      };
      await createBroadcast(payload).unwrap();
      notify.success(
        form.mode === "now"
          ? "Siaran diantrekan."
          : form.mode === "schedule"
            ? "Siaran dijadwalkan."
            : "Siaran disimpan sebagai draf.",
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal membuat siaran."));
    }
  };

  const handleSend = async (broadcast: BroadcastData) => {
    const ok = await confirmDialog({
      title: "Antrekan Siaran",
      message: `Antrekan siaran "${broadcast.name}" ke ${broadcast.total_recipients} penerima?`,
      confirmText: "Antrekan",
      variant: "info",
    });
    if (!ok) return;
    try {
      const result = await sendBroadcast(broadcast.id).unwrap();
      notify.success(
        `${result.queued} pesan diantrekan (${result.backend}).`,
      );
    } catch (err) {
      notify.error(errorMessage(err, "Gagal mengantrekan siaran."));
    }
  };

  const handleCancel = async (broadcast: BroadcastData) => {
    const ok = await confirmDialog({
      title: "Batalkan Siaran",
      message: `Batalkan siaran "${broadcast.name}"? Penerima yang belum terkirim tidak akan diproses.`,
      confirmText: "Batalkan",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await cancelBroadcast(broadcast.id).unwrap();
      notify.success("Siaran dibatalkan.");
    } catch (err) {
      notify.error(errorMessage(err, "Gagal membatalkan siaran."));
    }
  };

  const handleDelete = async (broadcast: BroadcastData) => {
    const ok = await confirmDialog({
      title: "Hapus Siaran",
      message: `Hapus siaran "${broadcast.name}" beserta status penerimanya?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteBroadcast(broadcast.id).unwrap();
      notify.success("Siaran dihapus.");
      if (broadcasts.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal menghapus siaran."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama siaran..."
            className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Semua status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="QUEUED">QUEUED</option>
          <option value="RUNNING">RUNNING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>

        <button
          type="button"
          onClick={openAdd}
          disabled={storeId === null}
          title={storeId === null ? "Pilih toko aktif di header" : undefined}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Siaran Baru
        </button>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat siaran. Coba muat ulang.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        {isLoading && broadcasts.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat siaran...
          </div>
        ) : broadcasts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Megaphone className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">Belum ada siaran</p>
            <p className="mt-1 text-sm text-gray-500">
              Buat siaran untuk mengirim pesan ke banyak pelanggan sekaligus.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Siaran</th>
                  <th className="px-4 py-3 font-semibold">Audiens</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Progres</th>
                  <th className="px-4 py-3 font-semibold">Jadwal</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {broadcasts.map((broadcast) => (
                  <tr key={broadcast.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">{broadcast.name}</p>
                      <p className="max-w-xs truncate text-xs text-gray-400">
                        {broadcast.message_body}
                      </p>
                      <p className="text-xs text-gray-400">
                        {storeNames.get(broadcast.store_id) ??
                          `Toko #${broadcast.store_id}`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {AUDIENCES.find((item) => item.value === broadcast.audience)?.label ??
                        broadcast.audience}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={broadcast.status} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-700">
                        {broadcast.sent_count}/{broadcast.total_recipients} terkirim
                      </p>
                      <p className="text-xs text-red-500">
                        {broadcast.failed_count} gagal
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {formatDateTime(broadcast.scheduled_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {!["COMPLETED", "CANCELLED"].includes(broadcast.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSend(broadcast)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Kirim
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRecipientsOf(broadcast)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-300 hover:text-emerald-600"
                        >
                          <Users className="h-3.5 w-3.5" />
                          Penerima
                        </button>
                        {!["COMPLETED", "CANCELLED"].includes(broadcast.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCancel(broadcast)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Batal
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(broadcast)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <Pager
            from={(page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, total)}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="siaran"
          />
        )}
      </div>

      {modalOpen && (
        <Modal
          title="Siaran Baru"
          subtitle="Kirim satu pesan ke banyak pelanggan"
          icon={<Megaphone className="h-6 w-6" />}
          wide
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
            <div>
              <label className={labelClass}>Nama Siaran</label>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="Contoh: Promo Akhir Tahun"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Template (opsional)</label>
              <select
                value={form.template_id}
                onChange={(event) => applyTemplate(event.target.value)}
                className={inputClass}
              >
                <option value="">Tanpa template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Isi Pesan</label>
              <textarea
                value={form.message_body}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, message_body: event.target.value }))
                }
                rows={5}
                placeholder="Kosongkan untuk memakai isi template."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className={labelClass}>Audiens</label>
              <select
                value={form.audience}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    audience: event.target.value as MessageAudience,
                  }))
                }
                className={inputClass}
              >
                {AUDIENCES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {form.audience === "CUSTOM" && (
              <div>
                <label className={labelClass}>Pilih Pelanggan</label>
                <CustomerPicker
                  storeId={storeId}
                  multiple
                  selectedIds={form.customer_ids}
                  onChange={(ids) =>
                    setForm((prev) => ({ ...prev, customer_ids: ids }))
                  }
                />
              </div>
            )}

            <div>
              <label className={labelClass}>Waktu Pengiriman</label>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { value: "draft", label: "Simpan draf" },
                    { value: "now", label: "Antrekan sekarang" },
                    { value: "schedule", label: "Jadwalkan" },
                  ] as { value: SendMode; label: string }[]
                ).map((item) => (
                  <label
                    key={item.value}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
                      form.mode === item.value
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="broadcast-mode"
                      checked={form.mode === item.value}
                      onChange={() =>
                        setForm((prev) => ({ ...prev, mode: item.value }))
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            {form.mode === "schedule" && (
              <div>
                <label className={labelClass}>Tanggal & Jam</label>
                <input
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, scheduled_at: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            )}

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={creating}
                className="h-10 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-60"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Siaran
              </button>
            </div>
          </form>
        </Modal>
      )}

      {recipientsOf && (
        <RecipientsModal
          kind="broadcast"
          id={recipientsOf.id}
          name={recipientsOf.name}
          onClose={() => setRecipientsOf(null)}
        />
      )}
    </div>
  );
}

// ==================== CAMPAIGN ====================

interface CampaignForm extends BroadcastForm {
  throttle_per_minute: string;
}

const emptyCampaignForm = (): CampaignForm => ({
  ...emptyBroadcastForm(),
  throttle_per_minute: "30",
});

function CampaignTab({ storeId, storeNames }: TabProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useFilteredPage(
    `${storeId ?? "all"}|${debouncedSearch}|${status}`,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CampaignForm>(emptyCampaignForm);
  const [formError, setFormError] = useState("");
  const [recipientsOf, setRecipientsOf] = useState<CampaignData | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useListCampaignsQuery({
    store_id: storeId ?? undefined,
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
  });

  const { data: templatesData } = useListTemplatesQuery({
    store_id: storeId ?? undefined,
    page: 1,
    page_size: 100,
    active_only: true,
  });

  const [createCampaign, { isLoading: creating }] = useCreateCampaignMutation();
  const [sendCampaign, { isLoading: sending }] = useSendCampaignMutation();
  const [cancelCampaign, { isLoading: cancelling }] = useCancelCampaignMutation();
  const [deleteCampaign, { isLoading: deleting }] = useDeleteCampaignMutation();

  const campaigns = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const templates = templatesData?.data ?? [];
  const busy = sending || cancelling || deleting;

  const openAdd = () => {
    setForm(emptyCampaignForm());
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (creating) return;
    setModalOpen(false);
    setFormError("");
  };

  const applyTemplate = (value: string) => {
    const template = templates.find((item) => String(item.id) === value);
    setForm((prev) => ({
      ...prev,
      template_id: value,
      message_body: template ? template.body : prev.message_body,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (storeId === null) {
      setFormError("Pilih toko aktif di header terlebih dahulu.");
      return;
    }
    if (form.name.trim().length < 2) {
      setFormError("Nama campaign minimal 2 karakter.");
      return;
    }
    if (!form.template_id && !form.message_body.trim()) {
      setFormError("Pilih template atau tulis isi pesan.");
      return;
    }
    if (form.audience === "CUSTOM" && form.customer_ids.length === 0) {
      setFormError("Pilih minimal satu pelanggan untuk audiens kustom.");
      return;
    }

    const throttle = Number(form.throttle_per_minute);
    if (!Number.isInteger(throttle) || throttle < 1 || throttle > 600) {
      setFormError("Batas kirim per menit harus 1–600.");
      return;
    }

    const scheduledAt = form.mode === "schedule" ? toIso(form.scheduled_at) : null;
    if (form.mode === "schedule" && !scheduledAt) {
      setFormError("Jadwal pengiriman tidak valid.");
      return;
    }

    try {
      const payload: CreateCampaignDto = {
        store_id: storeId,
        name: form.name.trim(),
        template_id: form.template_id ? Number(form.template_id) : null,
        message_body: form.message_body.trim() || null,
        audience: form.audience,
        send_now: form.mode === "now",
        scheduled_at: scheduledAt,
        customer_ids: form.audience === "CUSTOM" ? form.customer_ids : null,
        throttle_per_minute: throttle,
      };
      await createCampaign(payload).unwrap();
      notify.success(
        form.mode === "now"
          ? "Campaign dimulai."
          : form.mode === "schedule"
            ? "Campaign dijadwalkan."
            : "Campaign disimpan sebagai draf.",
      );
      setModalOpen(false);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal membuat campaign."));
    }
  };

  const handleSend = async (campaign: CampaignData) => {
    const ok = await confirmDialog({
      title: "Mulai Campaign",
      message: `Mulai campaign "${campaign.name}" ke ${campaign.total_recipients} penerima?`,
      confirmText: "Mulai",
      variant: "info",
    });
    if (!ok) return;
    try {
      const result = await sendCampaign(campaign.id).unwrap();
      notify.success(`${result.queued} pesan diantrekan (${result.backend}).`);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal memulai campaign."));
    }
  };

  const handleCancel = async (campaign: CampaignData) => {
    const ok = await confirmDialog({
      title: "Batalkan Campaign",
      message: `Batalkan campaign "${campaign.name}"? Penerima yang belum terkirim tidak akan diproses.`,
      confirmText: "Batalkan",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await cancelCampaign(campaign.id).unwrap();
      notify.success("Campaign dibatalkan.");
    } catch (err) {
      notify.error(errorMessage(err, "Gagal membatalkan campaign."));
    }
  };

  const handleDelete = async (campaign: CampaignData) => {
    const ok = await confirmDialog({
      title: "Hapus Campaign",
      message: `Hapus campaign "${campaign.name}" beserta status penerimanya?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteCampaign(campaign.id).unwrap();
      notify.success("Campaign dihapus.");
      if (campaigns.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal menghapus campaign."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama campaign..."
            className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Semua status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="RUNNING">RUNNING</option>
          <option value="PAUSED">PAUSED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>

        <button
          type="button"
          onClick={openAdd}
          disabled={storeId === null}
          title={storeId === null ? "Pilih toko aktif di header" : undefined}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Campaign Baru
        </button>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat campaign. Coba muat ulang.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        {isLoading && campaigns.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat campaign...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CalendarClock className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">Belum ada campaign</p>
            <p className="mt-1 text-sm text-gray-500">
              Jadwalkan pengiriman bertahap dengan batas kirim per menit.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Campaign</th>
                  <th className="px-4 py-3 font-semibold">Audiens</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Progres</th>
                  <th className="px-4 py-3 font-semibold">Jadwal</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.map((campaign) => (
                  <tr key={campaign.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">{campaign.name}</p>
                      <p className="max-w-xs truncate text-xs text-gray-400">
                        {campaign.message_body}
                      </p>
                      <p className="text-xs text-gray-400">
                        {campaign.throttle_per_minute}/menit ·{" "}
                        {storeNames.get(campaign.store_id) ??
                          `Toko #${campaign.store_id}`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {AUDIENCES.find((item) => item.value === campaign.audience)?.label ??
                        campaign.audience}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={campaign.status} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-700">
                        {campaign.sent_count}/{campaign.total_recipients} terkirim
                      </p>
                      <p className="text-xs text-red-500">{campaign.failed_count} gagal</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {formatDateTime(campaign.scheduled_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {!["COMPLETED", "CANCELLED"].includes(campaign.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSend(campaign)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Mulai
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRecipientsOf(campaign)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-300 hover:text-emerald-600"
                        >
                          <Users className="h-3.5 w-3.5" />
                          Penerima
                        </button>
                        {!["COMPLETED", "CANCELLED"].includes(campaign.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCancel(campaign)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Batal
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(campaign)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <Pager
            from={(page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, total)}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="campaign"
          />
        )}
      </div>

      {modalOpen && (
        <Modal
          title="Campaign Baru"
          subtitle="Kirim bertahap dengan batas per menit"
          icon={<CalendarClock className="h-6 w-6" />}
          wide
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
            <div>
              <label className={labelClass}>Nama Campaign</label>
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="Contoh: Follow-up Pelanggan Baru"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Template (opsional)</label>
              <select
                value={form.template_id}
                onChange={(event) => applyTemplate(event.target.value)}
                className={inputClass}
              >
                <option value="">Tanpa template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Isi Pesan</label>
              <textarea
                value={form.message_body}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, message_body: event.target.value }))
                }
                rows={5}
                placeholder="Kosongkan untuk memakai isi template."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Audiens</label>
                <select
                  value={form.audience}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      audience: event.target.value as MessageAudience,
                    }))
                  }
                  className={inputClass}
                >
                  {AUDIENCES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Batas Kirim / Menit</label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={form.throttle_per_minute}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      throttle_per_minute: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {form.audience === "CUSTOM" && (
              <div>
                <label className={labelClass}>Pilih Pelanggan</label>
                <CustomerPicker
                  storeId={storeId}
                  multiple
                  selectedIds={form.customer_ids}
                  onChange={(ids) =>
                    setForm((prev) => ({ ...prev, customer_ids: ids }))
                  }
                />
              </div>
            )}

            <div>
              <label className={labelClass}>Waktu Pengiriman</label>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { value: "draft", label: "Simpan draf" },
                    { value: "now", label: "Mulai sekarang" },
                    { value: "schedule", label: "Jadwalkan" },
                  ] as { value: SendMode; label: string }[]
                ).map((item) => (
                  <label
                    key={item.value}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
                      form.mode === item.value
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="campaign-mode"
                      checked={form.mode === item.value}
                      onChange={() =>
                        setForm((prev) => ({ ...prev, mode: item.value }))
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            {form.mode === "schedule" && (
              <div>
                <label className={labelClass}>Tanggal & Jam</label>
                <input
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, scheduled_at: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>
            )}

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={creating}
                className="h-10 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-60"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Campaign
              </button>
            </div>
          </form>
        </Modal>
      )}

      {recipientsOf && (
        <RecipientsModal
          kind="campaign"
          id={recipientsOf.id}
          name={recipientsOf.name}
          onClose={() => setRecipientsOf(null)}
        />
      )}
    </div>
  );
}

// ==================== REMINDER ====================

const RECURRENCES: { value: ReminderRecurrence; label: string }[] = [
  { value: "NONE", label: "Sekali" },
  { value: "DAILY", label: "Harian" },
  { value: "WEEKLY", label: "Mingguan" },
  { value: "MONTHLY", label: "Bulanan" },
];

interface ReminderForm {
  customer_id: string;
  phone_number: string;
  template_id: string;
  message_body: string;
  remind_at: string;
  recurrence: ReminderRecurrence;
}

const emptyReminderForm = (): ReminderForm => ({
  customer_id: "",
  phone_number: "",
  template_id: "",
  message_body: "",
  remind_at: defaultScheduleInput(),
  recurrence: "NONE",
});

function ReminderTab({ storeId }: TabProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useFilteredPage(
    `${storeId ?? "all"}|${debouncedSearch}|${status}`,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderData | null>(null);
  const [form, setForm] = useState<ReminderForm>(emptyReminderForm);
  const [formError, setFormError] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useListRemindersQuery({
    store_id: storeId ?? undefined,
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
  });

  const { data: templatesData } = useListTemplatesQuery({
    store_id: storeId ?? undefined,
    page: 1,
    page_size: 100,
    active_only: true,
  });

  const { data: customersData } = useGetCustomersQuery({
    page: 1,
    page_size: 100,
    store_id: storeId ?? undefined,
  });

  const [createReminder, { isLoading: creating }] = useCreateReminderMutation();
  const [updateReminder, { isLoading: updating }] = useUpdateReminderMutation();
  const [sendReminder, { isLoading: sending }] = useSendReminderMutation();
  const [cancelReminder, { isLoading: cancelling }] = useCancelReminderMutation();
  const [deleteReminder, { isLoading: deleting }] = useDeleteReminderMutation();

  const reminders = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const templates = templatesData?.data ?? [];
  const busy = sending || cancelling || deleting;
  const saving = creating || updating;

  const customerNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const customer of customersData?.data ?? []) map.set(customer.id, customer.name);
    return map;
  }, [customersData]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyReminderForm());
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (reminder: ReminderData) => {
    setEditing(reminder);
    setForm({
      customer_id: reminder.customer_id ? String(reminder.customer_id) : "",
      phone_number: reminder.phone_number,
      template_id: reminder.template_id ? String(reminder.template_id) : "",
      message_body: reminder.message_body,
      remind_at: toLocalInput(reminder.remind_at),
      recurrence: (reminder.recurrence as ReminderRecurrence) ?? "NONE",
    });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setFormError("");
  };

  const applyTemplate = (value: string) => {
    const template = templates.find((item) => String(item.id) === value);
    setForm((prev) => ({
      ...prev,
      template_id: value,
      message_body: template ? template.body : prev.message_body,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (storeId === null) {
      setFormError("Pilih toko aktif di header terlebih dahulu.");
      return;
    }
    if (!form.customer_id && !form.phone_number.trim()) {
      setFormError("Pilih pelanggan atau isi nomor WhatsApp.");
      return;
    }
    if (!form.template_id && !form.message_body.trim()) {
      setFormError("Pilih template atau tulis isi pesan.");
      return;
    }
    const remindAt = toIso(form.remind_at);
    if (!remindAt) {
      setFormError("Tanggal & jam pengingat tidak valid.");
      return;
    }

    try {
      if (editing) {
        const payload: UpdateReminderDto = {
          ...(form.customer_id ? { customer_id: Number(form.customer_id) } : {}),
          ...(form.phone_number.trim()
            ? { phone_number: form.phone_number.trim() }
            : {}),
          ...(form.template_id ? { template_id: Number(form.template_id) } : {}),
          ...(form.message_body.trim()
            ? { message_body: form.message_body.trim() }
            : {}),
          remind_at: remindAt,
          recurrence: form.recurrence,
        };
        await updateReminder({ id: editing.id, data: payload }).unwrap();
        notify.success("Pengingat diperbarui.");
      } else {
        const payload: CreateReminderDto = {
          store_id: storeId,
          customer_id: form.customer_id ? Number(form.customer_id) : null,
          phone_number: form.phone_number.trim() || null,
          template_id: form.template_id ? Number(form.template_id) : null,
          message_body: form.message_body.trim() || null,
          remind_at: remindAt,
          recurrence: form.recurrence,
        };
        await createReminder(payload).unwrap();
        notify.success("Pengingat dibuat.");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyimpan pengingat."));
    }
  };

  const handleSend = async (reminder: ReminderData) => {
    const ok = await confirmDialog({
      title: "Kirim Pengingat",
      message: `Kirim pengingat ke ${reminder.phone_number} sekarang?`,
      confirmText: "Kirim",
      variant: "info",
    });
    if (!ok) return;
    try {
      const result = await sendReminder(reminder.id).unwrap();
      notify.success(`${result.queued} pengingat diantrekan (${result.backend}).`);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal mengirim pengingat."));
    }
  };

  const handleCancel = async (reminder: ReminderData) => {
    const ok = await confirmDialog({
      title: "Batalkan Pengingat",
      message: `Batalkan pengingat ke ${reminder.phone_number}?`,
      confirmText: "Batalkan",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await cancelReminder(reminder.id).unwrap();
      notify.success("Pengingat dibatalkan.");
    } catch (err) {
      notify.error(errorMessage(err, "Gagal membatalkan pengingat."));
    }
  };

  const handleDelete = async (reminder: ReminderData) => {
    const ok = await confirmDialog({
      title: "Hapus Pengingat",
      message: `Hapus pengingat untuk ${reminder.phone_number}?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteReminder(reminder.id).unwrap();
      notify.success("Pengingat dihapus.");
      if (reminders.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal menghapus pengingat."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nomor pengingat..."
            className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Semua status</option>
          <option value="SCHEDULED">SCHEDULED</option>
          <option value="QUEUED">QUEUED</option>
          <option value="SENT">SENT</option>
          <option value="FAILED">FAILED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>

        <button
          type="button"
          onClick={openAdd}
          disabled={storeId === null}
          title={storeId === null ? "Pilih toko aktif di header" : undefined}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Pengingat Baru
        </button>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat pengingat. Coba muat ulang.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        {isLoading && reminders.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat pengingat...
          </div>
        ) : reminders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Clock className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">Belum ada pengingat</p>
            <p className="mt-1 text-sm text-gray-500">
              Jadwalkan pesan pengingat untuk pelanggan tertentu.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Penerima</th>
                  <th className="px-4 py-3 font-semibold">Pesan</th>
                  <th className="px-4 py-3 font-semibold">Jadwal</th>
                  <th className="px-4 py-3 font-semibold">Ulangi</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reminders.map((reminder) => (
                  <tr key={reminder.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">
                        {reminder.customer_id
                          ? (customerNames.get(reminder.customer_id) ??
                            `Pelanggan #${reminder.customer_id}`)
                          : "Nomor manual"}
                      </p>
                      <p className="text-xs text-gray-500">{reminder.phone_number}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="truncate text-gray-600">{reminder.message_body}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {formatDateTime(reminder.remind_at)}
                      <p className="text-xs text-gray-400">
                        Terkirim {formatDateTime(reminder.sent_at)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {RECURRENCES.find((item) => item.value === reminder.recurrence)
                        ?.label ?? reminder.recurrence}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={reminder.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {!["SENT", "CANCELLED"].includes(reminder.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSend(reminder)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Kirim
                          </button>
                        )}
                        {!["SENT", "QUEUED", "CANCELLED"].includes(reminder.status) && (
                          <button
                            type="button"
                            onClick={() => openEdit(reminder)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-300 hover:text-emerald-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                        )}
                        {!["SENT", "CANCELLED"].includes(reminder.status) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleCancel(reminder)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Batal
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(reminder)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <Pager
            from={(page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, total)}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="pengingat"
          />
        )}
      </div>

      {modalOpen && (
        <Modal
          title={editing ? "Ubah Pengingat" : "Pengingat Baru"}
          subtitle="Pesan terjadwal untuk satu pelanggan"
          icon={<Clock className="h-6 w-6" />}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
            <div>
              <label className={labelClass}>Pelanggan (opsional)</label>
              <CustomerPicker
                storeId={storeId}
                multiple={false}
                selectedIds={form.customer_id ? [Number(form.customer_id)] : []}
                onChange={(ids) =>
                  setForm((prev) => ({
                    ...prev,
                    customer_id: ids.length ? String(ids[0]) : "",
                  }))
                }
                onSelect={(customer) =>
                  setForm((prev) => ({ ...prev, phone_number: customer.phone }))
                }
              />
              <p className="mt-1 text-xs text-gray-400">
                Nomor di bawah akan dipakai bila diisi.
              </p>
            </div>

            <div>
              <label className={labelClass}>Nomor WhatsApp</label>
              <input
                value={form.phone_number}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, phone_number: event.target.value }))
                }
                placeholder="628xxxxxxxxxx"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Template (opsional)</label>
              <select
                value={form.template_id}
                onChange={(event) => applyTemplate(event.target.value)}
                className={inputClass}
              >
                <option value="">Tanpa template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Isi Pesan</label>
              <textarea
                value={form.message_body}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, message_body: event.target.value }))
                }
                rows={4}
                placeholder="Kosongkan untuk memakai isi template."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Tanggal & Jam</label>
                <input
                  type="datetime-local"
                  value={form.remind_at}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, remind_at: event.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Ulangi</label>
                <select
                  value={form.recurrence}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      recurrence: event.target.value as ReminderRecurrence,
                    }))
                  }
                  className={inputClass}
                >
                  {RECURRENCES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="h-10 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Simpan Perubahan" : "Buat Pengingat"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ==================== ORDER DARI CHAT ====================

const formatRupiah = (value: string | null | undefined) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  if (Number.isNaN(amount)) return value;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
};

function OrderTab({ storeId, storeNames }: TabProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useFilteredPage(
    `${storeId ?? "all"}|${debouncedSearch}|${status}`,
  );

  const { data, isLoading, isFetching, isError, refetch } = useListWhatsAppOrdersQuery({
    store_id: storeId ?? undefined,
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
  });

  const [confirmOrder, { isLoading: confirming }] = useConfirmWhatsAppOrderMutation();
  const [cancelOrder, { isLoading: cancelling }] = useCancelWhatsAppOrderMutation();

  const orders = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const busy = confirming || cancelling;

  const handleConfirm = async (order: WhatsAppOrderData) => {
    if (
      !(await confirmDialog({
        title: "Konfirmasi pembayaran",
        message: `Tandai pesanan ${order.order_number} (${formatRupiah(
          order.total,
        )}) sebagai sudah dibayar?`,
        confirmText: "Konfirmasi",
      }))
    ) {
      return;
    }
    try {
      await confirmOrder(order.order_id).unwrap();
      notify.success(
        `Pesanan ${order.order_number} dikonfirmasi. Pesan pembayaran berhasil dikirim ke pelanggan.`,
      );
    } catch (err) {
      notify.error(errorMessage(err, "Gagal mengonfirmasi pesanan."));
    }
  };

  const handleCancel = async (order: WhatsAppOrderData) => {
    if (
      !(await confirmDialog({
        title: "Batalkan pesanan",
        message: `Batalkan pesanan ${order.order_number}? Stok akan dikembalikan.`,
        confirmText: "Batalkan",
        variant: "danger",
      }))
    ) {
      return;
    }
    try {
      await cancelOrder(order.order_id).unwrap();
      notify.success(`Pesanan ${order.order_number} dibatalkan.`);
    } catch (err) {
      notify.error(errorMessage(err, "Gagal membatalkan pesanan."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nomor pesanan / nomor WA..."
            className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Semua status</option>
          <option value="PENDING">PENDING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-emerald-400 hover:text-emerald-600"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Muat ulang
        </button>

        <p className="ml-auto max-w-md text-right text-xs text-gray-500">
          Pelanggan memesan lewat chat WhatsApp toko: kirim <b>#menu</b>, lalu{" "}
          <b>#order</b> dan <b>#ya</b>. Pesanan muncul di sini otomatis.
        </p>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat order WhatsApp. Coba muat ulang.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        {isLoading && orders.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat order WhatsApp...
          </div>
        ) : orders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShoppingCart className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">Belum ada order WhatsApp</p>
            <p className="mt-1 text-sm text-gray-500">
              Order yang dibuat pelanggan lewat chat akan tampil di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pesanan</th>
                  <th className="px-4 py-3 font-semibold">Pemesan</th>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Dibuat</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => {
                  const settled =
                    order.status.toUpperCase() === "CANCELLED" ||
                    order.payment_status.toUpperCase() === "PAID";
                  return (
                    <tr key={order.id} className="hover:bg-gray-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800">{order.order_number}</p>
                        <p className="text-xs text-gray-500">
                          {storeNames.get(order.store_id) ?? `Toko #${order.store_id}`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800">
                          {order.push_name?.trim() || "Pelanggan WhatsApp"}
                        </p>
                        <p className="text-xs text-gray-500">{order.phone_number}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <ul className="space-y-0.5 text-xs text-gray-600">
                          {order.items.slice(0, 4).map((item) => (
                            <li key={item.id} className="truncate">
                              {item.qty}x {item.product_name}
                            </li>
                          ))}
                          {order.items.length > 4 && (
                            <li className="text-gray-400">
                              +{order.items.length - 4} item lainnya
                            </li>
                          )}
                        </ul>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-800">
                        {formatRupiah(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={order.status} />
                          <span className="text-[11px] uppercase tracking-wide text-gray-400">
                            {order.payment_status}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDateTime(order.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {!settled && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleConfirm(order)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Konfirmasi
                            </button>
                          )}
                          {!settled && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCancel(order)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Batal
                            </button>
                          )}
                          {settled && <span className="text-xs text-gray-400">Selesai</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <Pager
            from={(page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, total)}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="order WhatsApp"
          />
        )}
      </div>
    </div>
  );
}

// ==================== HALAMAN ====================

interface TabProps {
  storeId: number | null;
  storeNames: Map<number, string>;
}

type TabKey = "templates" | "broadcasts" | "campaigns" | "reminders" | "orders";

const TABS: { key: TabKey; label: string; icon: typeof FileText }[] = [
  { key: "templates", label: "Template", icon: FileText },
  { key: "broadcasts", label: "Siaran", icon: Megaphone },
  { key: "campaigns", label: "Campaign", icon: CalendarClock },
  { key: "reminders", label: "Pengingat", icon: Clock },
  { key: "orders", label: "Order WA", icon: ShoppingCart },
];

export default function WhatsAppMessagingPage() {
  const { storeId } = useStoreId();
  const [tab, setTab] = useState<TabKey>("templates");

  const { data: storesData } = useGetStoresQuery({ page: 1, page_size: 100 });
  const storeNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const store of storesData?.data ?? []) map.set(store.id, store.name_store);
    return map;
  }, [storesData]);

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900">
            <MessageSquareText className="h-6 w-6 text-emerald-600" />
            Pesan & Siaran WhatsApp
          </h1>
          <p className="text-sm text-gray-500">
            Kelola template, siaran, campaign, dan pengingat pelanggan per toko.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1 rounded-xl bg-gray-100/80 p-1 ring-1 ring-inset ring-gray-200/60">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={
                tab === item.key
                  ? "inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-600 shadow-sm ring-1 ring-inset ring-gray-200/60"
                  : "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {tab === "templates" && (
          <TemplateTab storeId={storeId} storeNames={storeNames} />
        )}
        {tab === "broadcasts" && (
          <BroadcastTab storeId={storeId} storeNames={storeNames} />
        )}
        {tab === "campaigns" && (
          <CampaignTab storeId={storeId} storeNames={storeNames} />
        )}
        {tab === "reminders" && <ReminderTab storeId={storeId} storeNames={storeNames} />}
        {tab === "orders" && <OrderTab storeId={storeId} storeNames={storeNames} />}
      </div>
    </DashboardLayout>
  );
}
