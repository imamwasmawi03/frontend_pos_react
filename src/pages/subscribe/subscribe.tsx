import {
  Check,
  Crown,
  Zap,
  Rocket,
  Building2,
  CalendarDays,
  Clock,
  QrCode,
  Receipt,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import {
  useSubscribe,
  perMonth,
  priceFor,
  formatDate,
  type Cycle,
} from "../../hooks/subscribe_hook";
import type { PlanItem } from "../../types/dto_subscription";

// Ikon per kode paket; fallback ke Building2.
const planIcons: Record<string, LucideIcon> = {
  starter: Zap,
  business: Rocket,
  enterprise: Building2,
};
const iconFor = (p: PlanItem): LucideIcon => planIcons[p.id] ?? Building2;

const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

// Status tagihan -> label & warna.
const invoiceStatus = (status: string) => {
  const value = status.toUpperCase();
  if (value === "PAID") {
    return { label: "Lunas", cls: "bg-emerald-50 text-emerald-600", dot: "bg-emerald-500" };
  }
  if (value === "CANCELLED") {
    return { label: "Dibatalkan", cls: "bg-gray-100 text-gray-500", dot: "bg-gray-400" };
  }
  return { label: "Menunggu", cls: "bg-amber-50 text-amber-600", dot: "bg-amber-500" };
};

export default function Subscribe() {
  const {
    plans,
    activePlan,
    currentCycle,
    renewal,
    daysLeft,
    progress,
    invoices,
    cycle,
    selected,
    step,
    pending,
    qris,
    notice,
    error,
    statusMessage,
    selBase,
    selTax,
    selTotal,
    isLoading,
    isQrisLoading,
    qrisError,
    isSubmitting,
    isError,
    setCycle,
    openConfirm,
    closeConfirm,
    pay,
    checkStatus,
    buttonLabel,
  } = useSubscribe();

  const ActiveIcon = activePlan ? iconFor(activePlan) : Building2;
  const activeName = activePlan?.name ?? "Belum berlangganan";

  return (
    <DashboardLayout>
      {/* Title */}
      <div>
        <h1 className="text-xl font-semibold leading-tight text-gray-800">Langganan</h1>
        <p className="text-sm text-gray-500">Pilih paket yang sesuai dengan ukuran usaha Anda</p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {notice}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          Gagal memuat data langganan. Coba muat ulang halaman.
        </div>
      )}

      {/* Paket aktif */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-200">
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-12 right-24 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20">
              <ActiveIcon className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm text-blue-100">Paket aktif</p>
              <p className="text-2xl font-bold">
                {isLoading ? "..." : activeName}{" "}
                {activePlan && (
                  <span className="text-sm font-medium text-blue-100">
                    ({currentCycle === "tahunan" ? "Tahunan" : "Bulanan"})
                  </span>
                )}
              </p>
              {renewal ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-blue-100">
                  <CalendarDays className="h-4 w-4" />
                  Berlaku sampai {formatDate(renewal)}
                </p>
              ) : (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-blue-100">
                  <CalendarDays className="h-4 w-4" />
                  Pilih paket untuk mulai berlangganan
                </p>
              )}
            </div>
          </div>

          {activePlan && (
            <div className="sm:w-64">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-100">Sisa masa aktif</span>
                <span className="font-semibold">{daysLeft} hari</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pilihan periode */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-white p-1 shadow-sm">
          {(["bulanan", "tahunan"] as Cycle[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={
                cycle === c
                  ? "flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-blue-200"
                  : "flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-medium text-gray-600 transition hover:text-blue-600"
              }
            >
              {c === "bulanan" ? "Bulanan" : "Tahunan"}
              {c === "tahunan" && (
                <span
                  className={
                    cycle === c
                      ? "rounded-full bg-white/20 px-2 text-[10px] font-semibold"
                      : "rounded-full bg-emerald-50 px-2 text-[10px] font-semibold text-emerald-600"
                  }
                >
                  Hemat 20%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Kartu paket */}
      {isLoading ? (
        <p className="py-10 text-center text-sm text-gray-500">Memuat paket...</p>
      ) : plans.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500">Paket belum tersedia.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {plans.map((p) => {
            const Icon = iconFor(p);
            const isCurrent = p.id === activePlan?.id && cycle === currentCycle;
            return (
              <div
                key={p.id}
                className={
                  p.popular
                    ? "relative flex flex-col rounded-3xl border-2 border-blue-500 bg-white p-6 shadow-xl shadow-blue-100"
                    : "relative flex flex-col rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
                }
              >
                {p.popular && (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-3 py-1 text-xs font-semibold text-white shadow-md shadow-blue-200">
                    <Crown className="h-3.5 w-3.5" />
                    Paling populer
                  </span>
                )}

                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold leading-tight text-gray-800">{p.name}</h2>
                    <p className="text-sm text-gray-500">{p.description}</p>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-3xl font-bold text-gray-900">
                    {rupiah(perMonth(p, cycle))}
                    <span className="text-sm font-medium text-gray-400"> /bulan</span>
                  </p>
                  <p className="mt-1 h-5 text-sm text-gray-500">
                    {cycle === "tahunan"
                      ? `Ditagih ${rupiah(priceFor(p, cycle))} per tahun`
                      : "Ditagih setiap bulan"}
                  </p>
                </div>

                <ul className="mt-6 flex-1 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-gray-600">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => openConfirm(p)}
                  className={
                    isCurrent
                      ? "mt-8 h-12 cursor-not-allowed rounded-xl bg-gray-100 text-sm font-semibold text-gray-400"
                      : p.popular
                        ? "mt-8 h-12 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300"
                        : "mt-8 h-12 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600"
                  }
                >
                  {buttonLabel(p)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Riwayat tagihan */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <div className="flex items-center gap-4 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">Riwayat Tagihan</h2>
            <p className="text-sm text-gray-500">Semua pembayaran langganan Anda</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">No. Tagihan</th>
                <th className="px-4 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold">Paket</th>
                <th className="px-4 py-3 font-semibold">Jumlah</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                    Belum ada tagihan.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const st = invoiceStatus(inv.payment_status);
                  return (
                    <tr key={inv.invoice_number} className="transition hover:bg-blue-50/40">
                      <td className="px-6 py-4 font-semibold text-gray-800">{inv.invoice_number}</td>
                      <td className="px-4 py-4 text-gray-600">{formatDate(inv.date)}</td>
                      <td className="px-4 py-4 text-gray-600">
                        {inv.plan_name}{" "}
                        <span className="text-xs text-gray-400">({inv.billing_cycle})</span>
                      </td>
                      <td className="px-4 py-4 font-semibold text-gray-800">
                        {rupiah(inv.total_amount)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${st.cls}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal konfirmasi */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={closeConfirm}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
                  {step === "qris" ? (
                    <QrCode className="h-6 w-6" />
                  ) : (
                    (() => {
                      const Icon = iconFor(selected);
                      return <Icon className="h-6 w-6" />;
                    })()
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-gray-800">
                    {step === "qris" ? "Pembayaran QRIS" : "Konfirmasi Langganan"}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {step === "qris"
                      ? "Status: menunggu verifikasi admin"
                      : "Periksa ringkasan sebelum membayar"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={closeConfirm}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {step === "confirm" ? (
              <>
                <div className="space-y-5 px-6 pb-2">
                  {/* Ringkasan */}
                  <div className="space-y-3 rounded-2xl bg-gray-50 p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Paket</span>
                      <span className="font-semibold text-gray-800">{selected.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Periode</span>
                      <span className="font-semibold text-gray-800">
                        {cycle === "tahunan" ? "1 tahun" : "1 bulan"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Harga</span>
                      <span className="font-semibold text-gray-800">{rupiah(selBase)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">PPN 11%</span>
                      <span className="font-semibold text-gray-800">{rupiah(selTax)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-3 text-base">
                      <span className="font-semibold text-gray-800">Total</span>
                      <span className="font-bold text-blue-600">{rupiah(selTotal)}</span>
                    </div>
                  </div>

                  {/* Metode pembayaran: QRIS saja */}
                  <div className="flex items-center gap-3 rounded-2xl border border-gray-200 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <QrCode className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">QRIS</p>
                      <p className="text-xs text-gray-500">
                        {qris
                          ? "Pop-up QRIS muncul setelah Anda menekan tombol Bayar."
                          : qrisError ||
                            "QRIS dinamis belum tersedia. Hubungi admin untuk mengunggah QRIS."}
                      </p>
                    </div>
                  </div>

                  {error && (
                    <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {error}
                    </p>
                  )}

                  <p className="text-xs text-gray-400">
                    Tagihan akan berstatus <span className="font-semibold">PENDING</span> hingga
                    pembayaran diverifikasi admin. Paket aktif setelah dikonfirmasi.
                  </p>
                </div>

                {/* Footer konfirmasi */}
                <div className="flex items-center gap-3 p-6">
                  <button
                    type="button"
                    onClick={closeConfirm}
                    disabled={isSubmitting}
                    className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={pay}
                    disabled={isSubmitting || isQrisLoading || !qris}
                    className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    {isSubmitting ? "Memproses..." : `Bayar ${rupiah(selTotal)}`}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-5 px-6 pb-2">
                  {/* Status pending */}
                  <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                    <div>
                      <p className="text-sm font-semibold text-amber-700">
                        Menunggu verifikasi admin
                      </p>
                      <p className="text-xs text-amber-600">
                        Pembayaran QRIS belum ditandai lunas. Paket aktif setelah admin
                        mengonfirmasi.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-200 p-4">
                    {isQrisLoading ? (
                      <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Menyiapkan QRIS...
                      </div>
                    ) : qris ? (
                      <div className="flex flex-col items-center gap-2">
                        <img
                          src={`data:image/png;base64,${qris.image_base64}`}
                          alt="QRIS pembayaran langganan"
                          className="h-56 w-56 rounded-xl border border-gray-100 bg-white object-contain p-2"
                        />
                        <p className="text-sm font-semibold text-gray-800">
                          {qris.merchant_name || "QRIS"}
                        </p>
                        <p className="text-xs text-gray-500">
                          Nominal{" "}
                          <span className="font-semibold text-gray-700">
                            {rupiah(selTotal)}
                          </span>
                        </p>
                        <p className="text-center text-xs text-gray-400">
                          Pindai QR dengan aplikasi bank atau e-wallet, lalu bayar sesuai nominal.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-8 text-center">
                        <QrCode className="h-10 w-10 text-gray-300" />
                        <p className="text-sm font-medium text-gray-600">
                          QRIS dinamis belum tersedia
                        </p>
                        <p className="text-xs text-gray-400">
                          {qrisError ||
                            "Hubungi admin untuk mengunggah QRIS pembayaran langganan."}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 rounded-2xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
                    <p>
                      No. tagihan:{" "}
                      <span className="font-mono font-semibold text-gray-700">
                        {pending?.invoice.invoice_number ?? "-"}
                      </span>
                    </p>
                    <p>
                      Status pembayaran:{" "}
                      <span className="font-semibold text-amber-600">
                        {pending?.invoice.payment_status ?? "PENDING"}
                      </span>
                    </p>
                  </div>

                  {statusMessage && (
                    <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                      {statusMessage}
                    </p>
                  )}

                  {error && (
                    <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {error}
                    </p>
                  )}
                </div>

                {/* Footer QRIS */}
                <div className="flex items-center gap-3 p-6">
                  <button
                    type="button"
                    onClick={closeConfirm}
                    className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={checkStatus}
                    className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    Cek Status Pembayaran
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}