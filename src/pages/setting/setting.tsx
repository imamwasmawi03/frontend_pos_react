import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Receipt,
  CreditCard,
  Bell,
  Coins,
  ShieldCheck,
  Save,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Percent,
  Banknote,
  QrCode,
  Landmark,
  Wallet,
  Printer,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import LoyaltyPanel from "./LoyaltyPanel";
import NotificationPanel from "./NotificationPanel";
import PrinterPanel from "./PrinterPanel";
import QrisPanel from "./QrisPanel";
import { useStoreId } from "../../context/StoreContext";
import { useSession } from "../../context/SessionContext";
import {
  useGetStoreSettingQuery,
  useUpdateStoreSettingMutation,
} from "../../features/store_setting/storeSettingApi";
import type { StoreSetting } from "../../types/dto_store_setting";
import { useGetPaymentMethodsQuery, useUpdatePaymentMethodActiveMutation } from "../../features/payment_method/paymentMethodApi";
import { isPaymentMethodActive, type PaymentMethod } from "../../types/dto_payment_method";
import { useChangePasswordMutation } from "../../features/auth/authApi";

type TabKey =
  | "struk"
  | "pembayaran"
  | "qris"
  | "loyalty"
  | "printer"
  | "notifikasi"
  | "keamanan";

const tabs: { key: TabKey; label: string; desc: string; icon: LucideIcon }[] = [
  { key: "struk", label: "Pajak & Struk", desc: "PPN, biaya layanan, struk", icon: Receipt },
  { key: "pembayaran", label: "Pembayaran", desc: "Metode yang diterima", icon: CreditCard },
  { key: "qris", label: "QRIS", desc: "QRIS dinamis WhatsApp", icon: QrCode },
  { key: "loyalty", label: "Point Loyalty", desc: "Rasio & penukaran point", icon: Coins },
  { key: "printer", label: "Printer", desc: "Hubungkan printer struk", icon: Printer },
  { key: "notifikasi", label: "Notifikasi", desc: "Stok dan laporan", icon: Bell },
  { key: "keamanan", label: "Keamanan", desc: "Ubah kata sandi", icon: ShieldCheck },
];

const inputClass =
  "w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const plainInputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function Field({
  id,
  label,
  icon: Icon,
  children,
}: {
  id: string;
  label: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />}
        {children}
      </div>
    </div>
  );
}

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

function ToggleRow({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
              <Icon className="h-5 w-5" />
            </div>
          )}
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

function SectionHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold leading-tight text-gray-800">{title}</h2>
      <p className="text-sm text-gray-500">{desc}</p>
    </div>
  );
}

// Ikon per kode metode pembayaran (fallback: Wallet).
const PAY_METHOD_ICON: Record<string, LucideIcon> = {
  CASH: Banknote,
  QRIS: QrCode,
  CARD: CreditCard,
  CREDIT: CreditCard,
  DEBIT: CreditCard,
  TRANSFER: Landmark,
  EWALLET: Wallet,
  E_WALLET: Wallet,
  WALLET: Wallet,
};

// Kartu metode pembayaran dari backend + saklar aktif/nonaktif.
function PaymentMethodRow({
  method,
  busy,
  onToggle,
}: {
  method: PaymentMethod;
  busy: boolean;
  onToggle: (next: boolean) => void;
}) {
  const Icon = PAY_METHOD_ICON[method.code.toUpperCase()] ?? Wallet;
  const active = isPaymentMethodActive(method);

  return (
    <div className="rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800">{method.name}</p>
            <p className="text-sm text-gray-500">
              {method.description || `Kode: ${method.code}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={
              active
                ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600"
                : "rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-500"
            }
          >
            {active ? "Aktif" : "Nonaktif"}
          </span>
          <div className={busy ? "pointer-events-none opacity-50" : ""}>
            <Toggle checked={active} onChange={onToggle} label={method.name} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== Pajak & Struk: form dari API /store-setting =====

// State form struk (angka disimpan sebagai string agar mudah diedit).
interface StrukDraft {
  taxEnabled: boolean;
  taxRate: string;
  serviceEnabled: boolean;
  serviceRate: string;
  paperSize: "58mm" | "80mm";
  receiptFooter: string;
  showLogo: boolean;
}

const toDraft = (s: StoreSetting): StrukDraft => ({
  taxEnabled: s.tax_enabled,
  taxRate: String(s.tax_rate),
  serviceEnabled: s.service_enabled,
  serviceRate: String(s.service_rate),
  paperSize: s.paper_size === "80mm" ? "80mm" : "58mm",
  receiptFooter: s.receipt_footer ?? "",
  showLogo: s.show_logo,
});

function StrukForm({
  initial,
  onSaved,
}: {
  initial: StoreSetting;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<StrukDraft>(() => toDraft(initial));
  const [update, updateState] = useUpdateStoreSettingMutation();
  const [error, setError] = useState("");

  const setField = <K extends keyof StrukDraft>(key: K, value: StrukDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setError("");
    try {
      await update({
        store_id: initial.store_id,
        tax_enabled: draft.taxEnabled,
        tax_rate: Number(draft.taxRate) || 0,
        service_enabled: draft.serviceEnabled,
        service_rate: Number(draft.serviceRate) || 0,
        paper_size: draft.paperSize,
        receipt_footer: draft.receiptFooter.trim() || null,
        show_logo: draft.showLogo,
        // Notifikasi dipertahankan (tidak ditampilkan di tab ini).
        low_stock_alert: initial.low_stock_alert,
        low_stock_limit: initial.low_stock_limit,
        daily_report: initial.daily_report,
        new_order_sound: initial.new_order_sound,
      }).unwrap();
      onSaved();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan pengaturan pajak & struk.";
      setError(message);
    }
  };

  return (
    <>
      <SectionHeader title="Pajak & Struk" desc="Atur biaya tambahan dan tampilan struk." />
      <div className="space-y-4">
        <ToggleRow
          icon={Percent}
          title="PPN"
          desc="Tambahkan pajak pada setiap transaksi"
          checked={draft.taxEnabled}
          onChange={(v) => setField("taxEnabled", v)}
        >
          <Field id="taxRate" label="Tarif PPN (%)">
            <input
              id="taxRate"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={draft.taxRate}
              onChange={(e) => setField("taxRate", e.target.value)}
              className={plainInputClass}
            />
          </Field>
        </ToggleRow>

        <ToggleRow
          icon={Percent}
          title="Biaya Layanan"
          desc="Service charge untuk makan di tempat"
          checked={draft.serviceEnabled}
          onChange={(v) => setField("serviceEnabled", v)}
        >
          <Field id="serviceRate" label="Biaya Layanan (%)">
            <input
              id="serviceRate"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={draft.serviceRate}
              onChange={(e) => setField("serviceRate", e.target.value)}
              className={plainInputClass}
            />
          </Field>
        </ToggleRow>

        <div className="rounded-2xl border border-gray-100 p-4">
          <p className="mb-1 text-sm font-medium text-gray-700">Ukuran Kertas Struk</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
            {(["58mm", "80mm"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setField("paperSize", s)}
                className={
                  draft.paperSize === s
                    ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                    : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                }
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <Field id="receiptFooter" label="Pesan di Bawah Struk">
              <textarea
                id="receiptFooter"
                rows={2}
                value={draft.receiptFooter}
                onChange={(e) => setField("receiptFooter", e.target.value)}
                className={`${plainInputClass} resize-none`}
              />
            </Field>
          </div>
        </div>

        <ToggleRow
          title="Tampilkan Logo di Struk"
          desc="Logo toko dicetak di bagian atas struk"
          checked={draft.showLogo}
          onChange={(v) => setField("showLogo", v)}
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
            {updateState.isLoading ? "Menyimpan..." : "Simpan Pajak & Struk"}
          </button>
        </div>
      </div>
    </>
  );
}

function StrukPanel({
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
        Pilih toko di header terlebih dahulu untuk mengatur pajak & struk.
      </div>
    );
  }

  if (isLoading && !setting) {
    return <p className="text-sm text-gray-400">Memuat pengaturan pajak & struk...</p>;
  }

  if (isError || !setting) {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
        Gagal memuat pengaturan pajak & struk.
      </p>
    );
  }

  // `key` memastikan form terisi ulang bila data toko berubah.
  return (
    <StrukForm
      key={`${setting.store_id}-${setting.id ?? "default"}`}
      initial={setting}
      onSaved={onSaved}
    />
  );
}

// Terjemahkan pesan error backend agar konsisten dengan UI berbahasa Indonesia.
function changePasswordErrorMessage(message?: string): string {
  switch (message) {
    case "Current password is incorrect":
      return "Kata sandi saat ini salah.";
    case "New password confirmation does not match":
      return "Konfirmasi kata sandi tidak sama.";
    case "New password must be different from the current password":
      return "Kata sandi baru harus berbeda dari kata sandi saat ini.";
    default:
      return message || "Gagal mengubah kata sandi. Coba lagi.";
  }
}

export default function Settings() {
  const [tab, setTab] = useState<TabKey>("struk");
  const { storeId } = useStoreId();
  const { role } = useSession();
  const isOwnerRole = role === "OWNER" || role === "SUPER_ADMIN";
  // Tab QRIS khusus owner; pengaturan QRIS melekat pada toko yang dipilih.
  const visibleTabs = isOwnerRole ? tabs : tabs.filter((item) => item.key !== "qris");
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keamanan
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwDone, setPwDone] = useState(false);
  const [changePassword, { isLoading: isChangingPw }] = useChangePasswordMutation();

  const flashSaved = () => {
    setSaved(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2500);
  };

  // ===== Metode pembayaran (dari /payment-method, status per toko) =====
  const { data: payMethodData, isLoading: isPayMethodsLoading } = useGetPaymentMethodsQuery(
    {
      store_id: storeId ?? 0,
      page_size: 100,
      order_by: "id",
    },
    { skip: storeId === null },
  );
  const paymentMethods = payMethodData?.data ?? [];

  const [updateActive, updateState] = useUpdatePaymentMethodActiveMutation();
  const [payMethodError, setPayMethodError] = useState("");
  // ID metode yang sedang disimpan (tombolnya dinonaktifkan sementara).
  const pendingPayMethodId = updateState.originalArgs?.id ?? null;

  const handleTogglePayMethod = async (method: PaymentMethod, next: boolean) => {
    setPayMethodError("");
    if (storeId === null) {
      setPayMethodError("Pilih toko terlebih dahulu di header.");
      return;
    }
    try {
      await updateActive({ id: method.id, store_id: storeId, is_active: next }).unwrap();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal memperbarui metode pembayaran.";
      setPayMethodError(message);
    }
  };

  const handlePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwDone(false);
    setPwError("");

    if (!pw.current) {
      setPwError("Masukkan kata sandi saat ini.");
      return;
    }
    if (pw.next.length < 8) {
      setPwError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwError("Konfirmasi kata sandi tidak sama.");
      return;
    }

    try {
      await changePassword({
        current_password: pw.current,
        new_password: pw.next,
        confirm_password: pw.confirm,
      }).unwrap();
      setPw({ current: "", next: "", confirm: "" });
      setPwDone(true);
    } catch (err) {
      const message = (err as { data?: { message?: string } })?.data?.message;
      setPwError(changePasswordErrorMessage(message));
    }
  };

  return (
    <DashboardLayout>
      {/* Title */}
      <div>
        <h1 className="text-xl font-semibold leading-tight text-gray-800">Pengaturan</h1>
        <p className="text-sm text-gray-500">Atur pajak, pembayaran, diskon, dan akun Anda</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        {/* Tab navigation */}
        <nav
          aria-label="Menu pengaturan"
          className="flex gap-2 overflow-x-auto rounded-3xl bg-white p-3 shadow-xl shadow-blue-100/60 lg:flex-col lg:self-start lg:overflow-visible"
        >
          {visibleTabs.map(({ key, label, desc, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={
                  active
                    ? "flex shrink-0 items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-left text-white shadow-lg shadow-blue-200"
                    : "flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                }
              >
                <div
                  className={
                    active
                      ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20"
                      : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100"
                  }
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-sm font-semibold">{label}</p>
                  <p
                    className={
                      active
                        ? "hidden whitespace-nowrap text-xs text-blue-100 lg:block"
                        : "hidden whitespace-nowrap text-xs text-gray-400 lg:block"
                    }
                  >
                    {desc}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Content */}
        <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
          {tab !== "keamanan" && tab !== "loyalty" && tab !== "printer" && tab !== "qris" && (
            <div className="p-6">
              {/* Pajak & struk */}
              {tab === "struk" && <StrukPanel storeId={storeId} onSaved={flashSaved} />}

              {/* Pembayaran */}
              {tab === "pembayaran" && (
                <>
                  <SectionHeader
                    title="Metode Pembayaran"
                    desc="Pilih metode yang diterima di toko ini. Hanya metode aktif yang tampil di kasir."
                  />
                  {storeId === null && (
                    <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                      Pilih toko di header terlebih dahulu untuk mengatur metode pembayaran.
                    </p>
                  )}
                  <div className="space-y-4">
                    {isPayMethodsLoading && paymentMethods.length === 0 && (
                      <p className="text-sm text-gray-400">Memuat metode pembayaran...</p>
                    )}
                    {!isPayMethodsLoading && paymentMethods.length === 0 && (
                      <p className="text-sm text-gray-400">Belum ada metode pembayaran.</p>
                    )}
                    {payMethodError && (
                      <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                        {payMethodError}
                      </p>
                    )}
                    {paymentMethods.map((method) => (
                      <PaymentMethodRow
                        key={method.id}
                        method={method}
                        busy={pendingPayMethodId === method.id && updateState.isLoading}
                        onToggle={(next) => handleTogglePayMethod(method, next)}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Notifikasi */}
              {tab === "notifikasi" && (
                <>
                  <SectionHeader title="Notifikasi" desc="Pilih kabar yang ingin Anda terima di toko ini." />
                  <NotificationPanel storeId={storeId} onSaved={flashSaved} />
                </>
              )}

              {/* Status simpan */}
              {saved && (
                <p
                  role="status"
                  className="mt-4 flex items-center justify-end gap-2 text-sm font-medium text-emerald-600"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Perubahan tersimpan
                </p>
              )}
            </div>
          )}

          {/* Point Loyalty (pengaturan owner) */}
          {tab === "loyalty" && (
            <div className="p-6">
              <LoyaltyPanel canManage={isOwnerRole} />
            </div>
          )}

          {/* QRIS dinamis (pengaturan per toko) */}
          {tab === "qris" && isOwnerRole && (
            <div className="p-6">
              <SectionHeader
                title="QRIS Dinamis"
                desc="Unggah QRIS statis untuk toko ini. QR dinamis dengan nominal pesanan dikirim otomatis ke pelanggan WhatsApp."
              />
              <QrisPanel storeId={storeId} canManage={isOwnerRole} onSaved={flashSaved} />
            </div>
          )}

          {/* Printer Bluetooth (koneksi perangkat, tidak disimpan di server) */}
          {tab === "printer" && (
            <div className="p-6">
              <SectionHeader
                title="Printer Struk"
                desc="Hubungkan printer thermal Bluetooth untuk mencetak struk langsung dari kasir."
              />
              <PrinterPanel />
            </div>
          )}

          {/* Keamanan */}
          {tab === "keamanan" && (
            <form onSubmit={handlePassword}>
              <div className="p-6">
                <SectionHeader title="Keamanan" desc="Ganti kata sandi akun Anda secara berkala." />
                <div className="max-w-md space-y-5">
                  <Field id="currentPw" label="Kata Sandi Saat Ini" icon={Lock}>
                    <input
                      id="currentPw"
                      type={showPw ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={pw.current}
                      onChange={(e) => setPw({ ...pw, current: e.target.value })}
                      className={inputClass}
                    />
                  </Field>

                  <Field id="newPw" label="Kata Sandi Baru" icon={Lock}>
                    <input
                      id="newPw"
                      type={showPw ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={pw.next}
                      onChange={(e) => setPw({ ...pw, next: e.target.value })}
                      placeholder="Minimal 8 karakter"
                      className={inputClass}
                    />
                  </Field>

                  <Field id="confirmPw" label="Ulangi Kata Sandi Baru" icon={Lock}>
                    <input
                      id="confirmPw"
                      type={showPw ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={pw.confirm}
                      onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                      className={inputClass}
                    />
                  </Field>

                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-blue-600"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  </button>

                  {pwError && (
                    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                      {pwError}
                    </p>
                  )}
                  {pwDone && (
                    <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Kata sandi berhasil diubah.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-gray-100 p-6">
                <button
                  type="submit"
                  disabled={isChangingPw}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ShieldCheck className="h-5 w-5" />
                  {isChangingPw ? "Menyimpan..." : "Ubah Kata Sandi"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}