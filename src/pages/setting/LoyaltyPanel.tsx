import { useState, type FormEvent } from "react";
import { AlertCircle, Coins, Loader2, Save, Sparkles, Timer } from "lucide-react";
import {
  useGetLoyaltySettingsQuery,
  useUpdateLoyaltySettingsMutation,
} from "../../features/loyalty/loyaltyApi";
import {
  MAX_EARN_RATE,
  MAX_EXPIRY_DAYS,
  MAX_REDEEM_VALUE,
  type LoyaltySettings,
  type UpdateLoyaltySettingsDto,
} from "../../types/dto_loyalty";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

interface LoyaltyForm {
  loyalty_enabled: boolean;
  earn_rate: string;
  redeem_value: string;
  min_redeem: string;
  expiry_days: string;
}

const toForm = (settings: LoyaltySettings): LoyaltyForm => ({
  loyalty_enabled: settings.loyalty_enabled,
  earn_rate: String(Number(settings.earn_rate)),
  redeem_value: String(Number(settings.redeem_value)),
  min_redeem: String(Number(settings.min_redeem)),
  expiry_days: settings.expiry_days === null ? "" : String(settings.expiry_days),
});

/**
 * Pengaturan program loyalty milik OWNER (berlaku untuk semua tokonya).
 * Endpoint `/loyalty/settings` hanya dapat diakses role OWNER.
 */
export default function LoyaltyPanel({ canManage }: { canManage: boolean }) {
  const { data, isLoading, isError, refetch } = useGetLoyaltySettingsQuery(undefined, {
    skip: !canManage,
  });
  const settings = data?.data;

  if (!canManage) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-300 py-14 text-center">
        <AlertCircle className="h-8 w-8 text-gray-300" />
        <div>
          <p className="font-semibold text-gray-800">Hanya pemilik usaha</p>
          <p className="text-sm text-gray-500">
            Pengaturan program point hanya dapat diubah oleh OWNER.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading && !settings) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        Memuat pengaturan point...
      </div>
    );
  }

  if (isError || !settings) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
        Gagal memuat pengaturan loyalty.{" "}
        <button type="button" onClick={() => refetch()} className="underline">
          Coba lagi
        </button>
      </div>
    );
  }

  // `key` memastikan form terisi ulang setelah pengaturan tersimpan.
  return (
    <LoyaltyForm
      key={`${settings.updated_at}-${settings.loyalty_enabled}`}
      initial={settings}
    />
  );
}

function LoyaltyForm({ initial }: { initial: LoyaltySettings }) {
  const [form, setForm] = useState<LoyaltyForm>(() => toForm(initial));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [updateSettings, { isLoading: saving }] = useUpdateLoyaltySettingsMutation();

  const updateForm = (patch: Partial<LoyaltyForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaved(false);

    const earnRate = Number(form.earn_rate);
    const redeemValue = Number(form.redeem_value);
    const minRedeem = Number(form.min_redeem);

    if (!Number.isFinite(earnRate) || earnRate <= 0 || earnRate > MAX_EARN_RATE) {
      setError(
        `Rasio perolehan harus lebih dari 0 dan maksimal ${MAX_EARN_RATE.toLocaleString("id-ID")}.`,
      );
      return;
    }
    if (!Number.isFinite(redeemValue) || redeemValue <= 0 || redeemValue > MAX_REDEEM_VALUE) {
      setError(
        `Nilai tukar point harus lebih dari 0 dan maksimal ${MAX_REDEEM_VALUE.toLocaleString("id-ID")}.`,
      );
      return;
    }
    if (!Number.isFinite(minRedeem) || minRedeem < 0) {
      setError("Minimum redeem tidak boleh negatif.");
      return;
    }

    let expiryDays: number | null = null;
    if (form.expiry_days.trim() !== "") {
      const parsed = Number(form.expiry_days);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_EXPIRY_DAYS) {
        setError(`Masa berlaku harus bilangan bulat 0–${MAX_EXPIRY_DAYS} hari.`);
        return;
      }
      expiryDays = parsed === 0 ? null : parsed;
    }

    const payload: UpdateLoyaltySettingsDto = {
      loyalty_enabled: form.loyalty_enabled,
      earn_rate: earnRate,
      redeem_value: redeemValue,
      min_redeem: minRedeem,
      expiry_days: expiryDays,
    };

    try {
      await updateSettings(payload).unwrap();
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan pengaturan loyalty."));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-start justify-between gap-4 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200">
        <div>
          <p className="flex items-center gap-2 text-sm text-blue-100">
            <Coins className="h-4 w-4" />
            Program Point Loyalty
          </p>
          <p className="mt-1 text-lg font-semibold">Berlaku untuk semua toko milik Anda</p>
          <p className="text-xs text-blue-100">
            Member yang terdaftar di satu toko dapat memakai saldo point yang sama di toko lain.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={form.loyalty_enabled}
          aria-label="Aktifkan program loyalty"
          onClick={() => updateForm({ loyalty_enabled: !form.loyalty_enabled })}
          className={
            form.loyalty_enabled
              ? "relative h-7 w-12 shrink-0 rounded-full bg-white/90 transition"
              : "relative h-7 w-12 shrink-0 rounded-full bg-white/30 transition"
          }
        >
          <span
            className={
              form.loyalty_enabled
                ? "absolute left-0.5 top-0.5 h-6 w-6 translate-x-5 rounded-full bg-blue-600 shadow transition"
                : "absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition"
            }
          />
        </button>
      </div>

      <p className="text-sm text-gray-500">
        {form.loyalty_enabled
          ? "Program aktif: member mendapat dan dapat menukar point."
          : "Program nonaktif: transaksi tidak menghasilkan maupun memakai point."}
      </p>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
          Pengaturan loyalty disimpan.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="earn_rate" className="mb-1 block text-sm font-medium text-gray-700">
            1 Point untuk Setiap (Rp)
          </label>
          <div className="relative">
            <Sparkles className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
            <input
              id="earn_rate"
              type="number"
              min={1}
              step={1}
              value={form.earn_rate}
              onChange={(event) => updateForm({ earn_rate: event.target.value })}
              placeholder="10000"
              className={`${inputClass} pl-10`}
            />
          </div>
          <p className="mt-1.5 text-xs text-gray-400">
            Contoh: 10.000 berarti belanja Rp10.000 mendapat 1 point.
          </p>
        </div>

        <div>
          <label htmlFor="redeem_value" className="mb-1 block text-sm font-medium text-gray-700">
            Nilai Tukar (Rp per 1 Point)
          </label>
          <div className="relative">
            <Coins className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
            <input
              id="redeem_value"
              type="number"
              min={1}
              step={1}
              value={form.redeem_value}
              onChange={(event) => updateForm({ redeem_value: event.target.value })}
              placeholder="100"
              className={`${inputClass} pl-10`}
            />
          </div>
          <p className="mt-1.5 text-xs text-gray-400">
            Contoh: 100 berarti 1 point = potongan Rp100.
          </p>
        </div>

        <div>
          <label htmlFor="min_redeem" className="mb-1 block text-sm font-medium text-gray-700">
            Minimum Point per Redeem
          </label>
          <input
            id="min_redeem"
            type="number"
            min={0}
            step={1}
            value={form.min_redeem}
            onChange={(event) => updateForm({ min_redeem: event.target.value })}
            placeholder="10"
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-gray-400">
            Member tidak dapat menukar point di bawah jumlah ini.
          </p>
        </div>

        <div>
          <label htmlFor="expiry_days" className="mb-1 block text-sm font-medium text-gray-700">
            Masa Berlaku Point (hari)
          </label>
          <div className="relative">
            <Timer className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
            <input
              id="expiry_days"
              type="number"
              min={0}
              max={MAX_EXPIRY_DAYS}
              step={1}
              value={form.expiry_days}
              onChange={(event) => updateForm({ expiry_days: event.target.value })}
              placeholder="Kosongkan untuk tanpa kedaluwarsa"
              className={`${inputClass} pl-10`}
            />
          </div>
          <p className="mt-1.5 text-xs text-gray-400">
            Kosongkan bila point tidak pernah kedaluwarsa.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end border-t border-gray-100 pt-5">
        <button
          type="submit"
          disabled={saving}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          {saving ? "Menyimpan..." : "Simpan Pengaturan"}
        </button>
      </div>
    </form>
  );
}
