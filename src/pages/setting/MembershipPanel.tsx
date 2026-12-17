import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Crown,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  useCreateMembershipTierMutation,
  useDeleteMembershipTierMutation,
  useGetMembershipTiersQuery,
  useUpdateMembershipTierActiveMutation,
  useUpdateMembershipTierMutation,
} from "../../features/membership/membershipTierApi";
import {
  tierLabel,
  type MembershipTier,
} from "../../types/dto_membership_tier";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

interface Draft {
  name: string;
  min_points: string;
  discount_percent: string;
  is_active: boolean;
}

const emptyDraft: Draft = {
  name: "",
  min_points: "0",
  discount_percent: "",
  is_active: true,
};

const toDraft = (tier: MembershipTier): Draft => ({
  name: tier.name,
  min_points: String(tier.min_points ?? "0"),
  discount_percent: String(tier.discount_percent ?? ""),
  is_active: tier.is_active,
});

const points = (value: string | number | null | undefined) =>
  Number(value ?? 0).toLocaleString("id-ID");

const errorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
};

// ===== Form tambah / ubah =====

function TierForm({
  storeId,
  editing,
  onClose,
}: {
  storeId: number;
  editing: MembershipTier | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    editing ? toDraft(editing) : emptyDraft,
  );
  const [error, setError] = useState("");

  const [create, createState] = useCreateMembershipTierMutation();
  const [update, updateState] = useUpdateMembershipTierMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const percent = Number(draft.discount_percent);
    const minPoints = Number(draft.min_points) || 0;

    if (!draft.name.trim()) {
      setError("Nama tier wajib diisi.");
      return;
    }
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      setError("Diskon member harus antara 0 dan 100 persen.");
      return;
    }
    if (minPoints < 0) {
      setError("Minimal poin tidak boleh negatif.");
      return;
    }

    const payload = {
      name: draft.name.trim(),
      min_points: String(minPoints),
      discount_percent: String(percent),
      is_active: draft.is_active,
    };

    try {
      if (editing) {
        await update({ id: editing.id, data: payload }).unwrap();
        notify.success("Tier member diperbarui.");
      } else {
        await create({ store_id: storeId, ...payload }).unwrap();
        notify.success("Tier member ditambahkan.");
      }
      onClose();
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan tier member."));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">
              {editing ? "Ubah Tingkat Anggota" : "Tambah Tingkat Anggota"}
            </h3>
            <p className="text-xs text-gray-500">
              Berlaku untuk semua toko milik owner ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="tierName" className="mb-1 block text-sm font-medium text-gray-700">
              Nama Tingkat
            </label>
            <input
              id="tierName"
              type="text"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="mis. Gold"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="minPoints" className="mb-1 block text-sm font-medium text-gray-700">
                Minimal Poin
              </label>
              <input
                id="minPoints"
                type="number"
                min={0}
                step="1"
                value={draft.min_points}
                onChange={(e) => set("min_points", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="discountPercent" className="mb-1 block text-sm font-medium text-gray-700">
                Diskon (%)
              </label>
              <input
                id="discountPercent"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={draft.discount_percent}
                onChange={(e) => set("discount_percent", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-blue-700">
            Pelanggan otomatis masuk tier ini saat poinnya mencapai minimal poin.
            Diskon dipotong dari subtotal saat checkout.
          </p>

          <label className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-300"
            />
            <span className="text-sm text-gray-700">Aktifkan tingkat ini</span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="h-11 rounded-xl border border-gray-300 px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Simpan Tingkat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ===== Daftar tier member toko =====

export default function MembershipPanel({
  storeId,
}: {
  storeId: number | null;
}) {
  const { data, isLoading, isError, refetch } = useGetMembershipTiersQuery(
    {
      store_id: storeId ?? undefined,
      page_size: 100,
      order_by: "min_points",
      order_direction: "asc",
    },
    { skip: storeId === null },
  );

  const tiers = data?.data ?? [];
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MembershipTier | null>(null);
  const [error, setError] = useState("");

  const [updateActive, activeState] = useUpdateMembershipTierActiveMutation();
  const [remove, removeState] = useDeleteMembershipTierMutation();
  const pendingActiveId = activeState.originalArgs?.id ?? null;

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (tier: MembershipTier) => {
    setEditing(tier);
    setShowForm(true);
  };

  const handleToggle = async (tier: MembershipTier, next: boolean) => {
    setError("");
    try {
      await updateActive({ id: tier.id, is_active: next }).unwrap();
      notify.success(
        next ? "Tier member diaktifkan." : "Tier member dinonaktifkan.",
      );
    } catch (err) {
      setError(errorMessage(err, "Gagal memperbarui status tier."));
    }
  };

  const handleDelete = async (tier: MembershipTier) => {
    const confirmed = await confirmDialog({
      title: "Hapus tier",
      message: `Hapus tier "${tier.name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    setError("");
    try {
      await remove(tier.id).unwrap();
      notify.success("Tier dihapus.");
    } catch (err) {
      setError(errorMessage(err, "Gagal menghapus tier."));
      notify.error(errorMessage(err, "Gagal menghapus tier."));
    }
  };

  if (storeId === null) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Pilih toko di header terlebih dahulu untuk mengatur member.
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold leading-tight text-gray-800">Program Loyalitas</h2>
          <p className="text-sm text-gray-500">
            Tingkat dan diskon anggota berlaku untuk semua toko milik owner ini.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600"
        >
          <Plus className="h-4 w-4" />
          Tambah Tingkat
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {isLoading && tiers.length === 0 && (
        <p className="text-sm text-gray-400">Memuat tingkat anggota...</p>
      )}

      {isError && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
          Gagal memuat tier member.{" "}
          <button type="button" onClick={() => refetch()} className="underline">
            Coba lagi
          </button>
        </p>
      )}

      {!isLoading && !isError && tiers.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center">
          <Crown className="mx-auto mb-2 h-8 w-8 text-gray-300" />
          <p className="text-sm font-medium text-gray-600">Belum ada tingkat anggota</p>
          <p className="mt-1 text-xs text-gray-400">
            Tambahkan tier agar pelanggan member mendapat diskon otomatis.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {tiers.map((tier) => {
          const active = tier.is_active;
          const busy =
            (pendingActiveId === tier.id && activeState.isLoading) ||
            (removeState.isLoading && removeState.originalArgs === tier.id);

          return (
            <div
              key={tier.id}
              className={
                active
                  ? "rounded-2xl border border-gray-100 p-4"
                  : "rounded-2xl border border-gray-100 bg-gray-50/60 p-4"
              }
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-600">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-800">{tier.name}</p>
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
                        {tierLabel(tier)}
                      </span>
                      <span
                        className={
                          active
                            ? "rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600"
                            : "rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-500"
                        }
                      >
                        {active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Minimal {points(tier.min_points)} poin
                    </p>
                  </div>
                </div>

                <div className={busy ? "flex items-center gap-2 opacity-50" : "flex items-center gap-2"}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEdit(tier)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                    aria-label={`Ubah ${tier.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(tier)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    aria-label={`Hapus ${tier.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={`Aktifkan ${tier.name}`}
                    disabled={busy}
                    onClick={() => handleToggle(tier, !active)}
                    className={
                      active
                        ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition disabled:opacity-50"
                        : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition disabled:opacity-50"
                    }
                  >
                    <span
                      className={
                        active
                          ? "absolute left-0.5 top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white shadow transition"
                          : "absolute left-0.5 top-0.5 h-5 w-5 translate-x-0 rounded-full bg-white shadow transition"
                      }
                    />
                  </button>
                </div>
              </div>

              {active && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Otomatis dipakai saat pelanggan member checkout.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {showForm && (
        <TierForm
          storeId={storeId}
          editing={editing}
          onClose={() => setShowForm(false)}
        />
      )}
    </>
  );
}
