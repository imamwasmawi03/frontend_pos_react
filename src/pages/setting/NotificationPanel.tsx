import { useState } from "react";
import { Bell, Mail, Save, type LucideIcon } from "lucide-react";
import {
  useGetStoreSettingQuery,
  useUpdateStoreSettingMutation,
} from "../../features/store_setting/storeSettingApi";
import type { StoreSetting } from "../../types/dto_store_setting";

// ===== Notifikasi: form dari API /store-setting (per toko) =====

interface NotifDraft {
  lowStockAlert: boolean;
  lowStockLimit: string;
  dailyReport: boolean;
  newOrderSound: boolean;
}

const toDraft = (s: StoreSetting): NotifDraft => ({
  lowStockAlert: s.low_stock_alert,
  lowStockLimit: String(s.low_stock_limit),
  dailyReport: s.daily_report,
  newOrderSound: s.new_order_sound,
});

// Nilai pajak & struk tidak diubah saat menyimpan notifikasi.
const strukFields = (s: StoreSetting) => ({
  tax_enabled: s.tax_enabled,
  tax_rate: s.tax_rate,
  service_enabled: s.service_enabled,
  service_rate: s.service_rate,
  paper_size: s.paper_size,
  receipt_footer: s.receipt_footer,
  show_logo: s.show_logo,
});

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={
        checked
          ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition focus:outline-none focus:ring-2 focus:ring-blue-300"
          : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition focus:outline-none focus:ring-2 focus:ring-blue-200"
      }
    >
      <span
        className={
          checked
            ? "absolute left-0.5 top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white shadow transition"
            : "absolute left-0.5 top-0.5 h-5 w-5 translate-x-0 rounded-full bg-white shadow transition"
        }
      />
    </button>
  );
}

function NotifRow({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
  children,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800">{title}</p>
            <p className="text-sm text-gray-500">{desc}</p>
          </div>
        </div>
        <Toggle checked={checked} onChange={onChange} label={title} />
      </div>
      {checked && children && <div className="mt-4 border-t border-gray-100 pt-4">{children}</div>}
    </div>
  );
}

function NotifForm({
  initial,
  onSaved,
}: {
  initial: StoreSetting;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<NotifDraft>(() => toDraft(initial));
  const [update, updateState] = useUpdateStoreSettingMutation();
  const [error, setError] = useState("");

  const setField = <K extends keyof NotifDraft>(key: K, value: NotifDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setError("");
    try {
      await update({
        store_id: initial.store_id,
        ...strukFields(initial),
        low_stock_alert: draft.lowStockAlert,
        low_stock_limit: Math.max(0, Math.floor(Number(draft.lowStockLimit) || 0)),
        daily_report: draft.dailyReport,
        new_order_sound: draft.newOrderSound,
      }).unwrap();
      onSaved();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan pengaturan notifikasi.";
      setError(message);
    }
  };

  return (
    <div className="space-y-4">
      <NotifRow
        icon={Bell}
        title="Peringatan Stok Menipis"
        desc="Beri tahu saat stok produk hampir habis"
        checked={draft.lowStockAlert}
        onChange={(v) => setField("lowStockAlert", v)}
      >
        <div>
          <label htmlFor="lowStockLimit" className="mb-1 block text-sm font-medium text-gray-700">
            Batas stok menipis (unit)
          </label>
          <input
            id="lowStockLimit"
            type="number"
            min={0}
            value={draft.lowStockLimit}
            onChange={(e) => setField("lowStockLimit", e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </NotifRow>

      <NotifRow
        icon={Mail}
        title="Laporan Harian"
        desc="Ringkasan penjualan dikirim ke email setiap malam"
        checked={draft.dailyReport}
        onChange={(v) => setField("dailyReport", v)}
      />

      <NotifRow
        icon={Bell}
        title="Suara Pesanan Baru"
        desc="Putar nada saat ada pesanan masuk"
        checked={draft.newOrderSound}
        onChange={(v) => setField("newOrderSound", v)}
      />

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={updateState.isLoading}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {updateState.isLoading ? "Menyimpan..." : "Simpan Notifikasi"}
        </button>
      </div>
    </div>
  );
}

export default function NotificationPanel({
  storeId,
  onSaved,
}: {
  storeId: number | null;
  onSaved: () => void;
}) {
  const { data, isLoading, isError } = useGetStoreSettingQuery(storeId ?? 0, {
    skip: storeId === null,
  });
  const setting = data?.data;

  if (storeId === null) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Pilih toko di header terlebih dahulu untuk mengatur notifikasi.
      </div>
    );
  }

  if (isLoading && !setting) {
    return <p className="text-sm text-gray-400">Memuat pengaturan notifikasi...</p>;
  }

  if (isError || !setting) {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
        Gagal memuat pengaturan notifikasi.
      </p>
    );
  }

  // `key` memastikan form terisi ulang bila data toko berubah.
  return (
    <NotifForm
      key={`${setting.store_id}-${setting.id ?? "default"}`}
      initial={setting}
      onSaved={onSaved}
    />
  );
}