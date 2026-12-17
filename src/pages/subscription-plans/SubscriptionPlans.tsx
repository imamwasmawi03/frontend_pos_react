import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  Pencil,
  Plus,
  Power,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import DashboardLayout from "../layout/layout";
import PlatformQrisPanel from "./PlatformQrisPanel";
import {
  useCreateAdminPlanMutation,
  useDeleteAdminPlanMutation,
  useGetAdminPlansQuery,
  useUpdateAdminPlanMutation,
} from "../../features/subscribe/subscriptionApi";
import type {
  AdminPlanItem,
  CreatePlanDto,
  UpdatePlanDto,
} from "../../types/dto_subscription";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

function apiMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
}

interface PlanFormState {
  code: string;
  name: string;
  description: string;
  monthly: string;
  yearly_discount_percent: string;
  max_stores: string;
  max_employees: string;
  popular: boolean;
  sort_order: string;
  is_active: boolean;
  features: string[];
}

const EMPTY_FORM: PlanFormState = {
  code: "",
  name: "",
  description: "",
  monthly: "0",
  yearly_discount_percent: "0",
  max_stores: "",
  max_employees: "",
  popular: false,
  sort_order: "0",
  is_active: true,
  features: [""],
};

function formFromPlan(plan: AdminPlanItem): PlanFormState {
  return {
    code: plan.code,
    name: plan.name,
    description: plan.description,
    monthly: String(plan.monthly),
    yearly_discount_percent: String(plan.yearly_discount_percent),
    max_stores: plan.max_stores === null ? "" : String(plan.max_stores),
    max_employees:
      plan.max_employees === null ? "" : String(plan.max_employees),
    popular: plan.popular,
    sort_order: String(plan.sort_order),
    is_active: plan.is_active,
    features: plan.features.length > 0 ? [...plan.features] : [""],
  };
}

/** Kosongkan input opsional (max toko/karyawan) = tanpa batas. */
function optionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function toNumber(value: string): number {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Payload update dari paket yang sudah ada (dipakai untuk aktif kembali). */
function updatePayloadFromPlan(
  plan: AdminPlanItem,
  isActiveOverride?: boolean,
): UpdatePlanDto {
  return {
    name: plan.name,
    description: plan.description ? plan.description : null,
    monthly: plan.monthly,
    yearly_discount_percent: plan.yearly_discount_percent,
    features: plan.features,
    max_stores: plan.max_stores,
    max_employees: plan.max_employees,
    popular: plan.popular,
    sort_order: plan.sort_order,
    is_active: isActiveOverride ?? plan.is_active,
  };
}

export default function SubscriptionPlans() {
  const {
    data,
    isLoading,
    isError,
  } = useGetAdminPlansQuery();

  const [createPlan, createState] = useCreateAdminPlanMutation();
  const [updatePlan, updateState] = useUpdateAdminPlanMutation();
  const [deletePlan, deleteState] = useDeleteAdminPlanMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPlanItem | null>(null);
  const [form, setForm] = useState<PlanFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const plans = data?.data ?? [];
  const isSaving = createState.isLoading || updateState.isLoading;
  const isDeleting = deleteState.isLoading;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(plan: AdminPlanItem) {
    setEditing(plan);
    setForm(formFromPlan(plan));
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    if (isSaving) return;
    setFormOpen(false);
    setFormError("");
  }

  function updateField<K extends keyof PlanFormState>(
    key: K,
    value: PlanFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setFeature(index: number, value: string) {
    setForm((prev) => {
      const next = [...prev.features];
      next[index] = value;
      return { ...prev, features: next };
    });
  }

  function addFeature() {
    setForm((prev) => ({ ...prev, features: [...prev.features, ""] }));
  }

  function removeFeature(index: number) {
    setForm((prev) => {
      const next = prev.features.filter((_, i) => i !== index);
      return { ...prev, features: next.length > 0 ? next : [""] };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const name = form.name.trim();
    if (!name) {
      setFormError("Nama paket wajib diisi.");
      return;
    }

    const monthly = toNumber(form.monthly);
    if (monthly < 0) {
      setFormError("Harga tidak boleh negatif.");
      return;
    }

    const discount = toNumber(form.yearly_discount_percent);
    if (discount < 0 || discount > 100) {
      setFormError("Diskon tahunan harus di antara 0 dan 100.");
      return;
    }

    const features = form.features.map((f) => f.trim()).filter(Boolean);

    const basePayload = {
      name,
      description: form.description.trim() ? form.description.trim() : null,
      monthly,
      yearly_discount_percent: discount,
      features,
      max_stores: optionalNumber(form.max_stores),
      max_employees: optionalNumber(form.max_employees),
      popular: form.popular,
      sort_order: toNumber(form.sort_order),
      is_active: form.is_active,
    };

    try {
      if (editing) {
        const result = await updatePlan({
          id: editing.id,
          data: basePayload,
        }).unwrap();
        setNotice(result.message);
      } else {
        const code = form.code.trim().toLowerCase();
        if (!/^[a-z0-9_-]{2,50}$/.test(code)) {
          setFormError(
            "Kode paket 2-50 karakter, hanya huruf, angka, '-' atau '_'.",
          );
          return;
        }

        const payload: CreatePlanDto = { code, ...basePayload };
        const result = await createPlan(payload).unwrap();
        setNotice(result.message);
      }

      setFormOpen(false);
    } catch (error) {
      setFormError(apiMessage(error, "Gagal menyimpan paket."));
    }
  }

  async function handleToggleActive(plan: AdminPlanItem) {
    setNotice("");

    if (plan.is_active) {
      const confirmed = window.confirm(
        `Nonaktifkan paket "${plan.name}"? Paket tidak akan tampil di halaman langganan.`,
      );
      if (!confirmed) return;

      try {
        const result = await deletePlan(plan.id).unwrap();
        setNotice(result.message);
      } catch (error) {
        setNotice(apiMessage(error, "Gagal menonaktifkan paket."));
      }
      return;
    }

    try {
      const result = await updatePlan({
        id: plan.id,
        data: updatePayloadFromPlan(plan, true),
      }).unwrap();
      setNotice(result.message);
    } catch (error) {
      setNotice(apiMessage(error, "Gagal mengaktifkan paket."));
    }
  }

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">
            Paket Langganan
          </h1>
          <p className="text-sm text-gray-500">
            Atur harga dan fitur paket yang dilihat calon pelanggan.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300"
        >
          <Plus className="h-5 w-5" />
          Tambah Paket
        </button>
      </div>

      {/* QRIS pembayaran langganan (khusus SUPER_ADMIN) */}
      <PlatformQrisPanel />

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat paket langganan. Coba muat ulang halaman.
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memuat paket...
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">
          <Sparkles className="mx-auto h-10 w-10 text-blue-500" />
          <p className="mt-3 text-sm font-medium text-gray-700">
            Belum ada paket langganan.
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Tambahkan paket pertama agar calon pelanggan bisa berlangganan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${
                plan.is_active
                  ? "border-gray-100"
                  : "border-dashed border-gray-300 opacity-70"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold leading-tight text-gray-800">
                      {plan.name}
                    </h2>
                    <p className="font-mono text-xs text-gray-400">
                      {plan.code}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  {plan.popular && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600">
                      <Crown className="h-3 w-3" />
                      Populer
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      plan.is_active
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {plan.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
              </div>

              {plan.description && (
                <p className="mt-4 text-sm text-gray-500">{plan.description}</p>
              )}

              <div className="mt-5">
                <p className="text-2xl font-bold text-gray-900">
                  {rupiah(plan.monthly)}
                  <span className="text-sm font-medium text-gray-400">
                    {" "}
                    /bulan
                  </span>
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Diskon tahunan {plan.yearly_discount_percent}% ·{" "}
                  {plan.max_stores === null
                    ? "Toko tanpa batas"
                    : `Maks ${plan.max_stores} toko`}{" "}
                  ·{" "}
                  {plan.max_employees === null
                    ? "Karyawan tanpa batas"
                    : `Maks ${plan.max_employees} karyawan`}
                </p>
              </div>

              <ul className="mt-5 flex-1 space-y-2">
                {plan.features.length === 0 ? (
                  <li className="text-sm text-gray-400">Belum ada fitur.</li>
                ) : (
                  plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-gray-600"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {feature}
                    </li>
                  ))
                )}
              </ul>

              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(plan)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600"
                >
                  <Pencil className="h-4 w-4" />
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(plan)}
                  disabled={isDeleting}
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    plan.is_active
                      ? "border border-red-200 text-red-600 hover:bg-red-50"
                      : "border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                  }`}
                >
                  <Power className="h-4 w-4" />
                  {plan.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal tambah / ubah */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeForm}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between px-6 pb-2 pt-6">
              <div>
                <h3 className="text-xl font-semibold leading-tight text-gray-800">
                  {editing ? "Ubah Paket" : "Tambah Paket"}
                </h3>
                <p className="text-sm text-gray-500">
                  Harga dan fitur langsung tampil di halaman langganan.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeForm}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-4 px-6 pb-6 pt-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Kode paket
                  </span>
                  <input
                    value={form.code}
                    onChange={(event) =>
                      updateField("code", event.target.value)
                    }
                    disabled={Boolean(editing)}
                    placeholder="mis. starter"
                    className={`${inputClass} disabled:bg-gray-100 disabled:text-gray-500`}
                  />
                  <span className="mt-1 block text-xs text-gray-400">
                    Kode tidak bisa diubah setelah paket dibuat.
                  </span>
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Nama paket
                  </span>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="mis. Business"
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Deskripsi
                </span>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  rows={2}
                  placeholder="Ringkasan singkat paket"
                  className={inputClass}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Harga / bulan
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.monthly}
                    onChange={(event) =>
                      updateField("monthly", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Diskon tahunan (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.yearly_discount_percent}
                    onChange={(event) =>
                      updateField(
                        "yearly_discount_percent",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Urutan tampil
                  </span>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(event) =>
                      updateField("sort_order", event.target.value)
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Maks. toko
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.max_stores}
                    onChange={(event) =>
                      updateField("max_stores", event.target.value)
                    }
                    placeholder="Kosong = tanpa batas"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Maks. karyawan
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.max_employees}
                    onChange={(event) =>
                      updateField("max_employees", event.target.value)
                    }
                    placeholder="Kosong = tanpa batas"
                    className={inputClass}
                  />
                </label>
              </div>

              {/* Fitur: bisa ditambah & dikurangi */}
              <div className="space-y-2 rounded-2xl border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Fitur paket
                    </p>
                    <p className="text-xs text-gray-400">
                      Tambah atau hapus baris fitur sesuai kebutuhan.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addFeature}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah fitur
                  </button>
                </div>

                <div className="space-y-2">
                  {form.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        value={feature}
                        onChange={(event) =>
                          setFeature(index, event.target.value)
                        }
                        placeholder={`Fitur ${index + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => removeFeature(index)}
                        aria-label={`Hapus fitur ${index + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-gray-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.popular}
                    onChange={(event) =>
                      updateField("popular", event.target.checked)
                    }
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Tandai populer
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) =>
                      updateField("is_active", event.target.checked)
                    }
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Aktif (tampil di halaman langganan)
                </label>
              </div>

              {formError && (
                <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSaving
                    ? "Menyimpan..."
                    : editing
                      ? "Simpan Perubahan"
                      : "Buat Paket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
