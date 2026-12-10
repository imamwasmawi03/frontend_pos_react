import { useState, useSyncExternalStore } from "react";
import {
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  CheckCircle2,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  connectPrinter,
  disconnectPrinter,
  getPrinterName,
  isBluetoothSupported,
  subscribePrinter,
} from "../../utils/ble_printer";

// ===== Printer: hubungkan printer thermal Bluetooth (Web Bluetooth) =====
// Koneksi hanya hidup selama halaman tidak dimuat ulang dan browser
// mendukung Web Bluetooth (Chrome/Edge). Karena itu statusnya disimpan di
// modul `ble_printer` dan dipakai bersama oleh kasir saat mencetak struk.

export default function PrinterPanel() {
  const name = useSyncExternalStore(subscribePrinter, getPrinterName);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const supported = isBluetoothSupported();

  const handleConnect = async () => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await connectPrinter();
      setMessage("Printer berhasil dihubungkan. Struk akan dicetak langsung dari kasir.");
    } catch (err) {
      // NotFoundError = pengguna menutup daftar perangkat; bukan kegagalan.
      if ((err as Error).name !== "NotFoundError") setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    setError("");
    setMessage("");
    disconnectPrinter();
    setMessage("Printer diputus. Cetak struk akan memakai dialog print browser.");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gray-100 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={
                name
                  ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
                  : "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500"
              }
            >
              {name ? <Printer className="h-5 w-5" /> : <BluetoothOff className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-gray-800">
                {name ? "Printer Terhubung" : "Hubungkan Printer Bluetooth"}
              </p>
              <p className="truncate text-sm text-gray-500">
                {name ?? "Belum ada printer yang terhubung pada perangkat ini."}
              </p>
            </div>
          </div>

          {name ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              <Bluetooth className="h-4 w-4" />
              Putuskan
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={busy || !supported}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BluetoothConnected className="h-4 w-4" />
              )}
              {busy ? "Menghubungkan..." : "Hubungkan Printer"}
            </button>
          )}
        </div>

        {!supported && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
            Browser ini tidak mendukung Web Bluetooth. Gunakan Chrome atau Edge di komputer
            atau perangkat yang memiliki Bluetooth.
          </p>
        )}

        {message && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        {name && (
          <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
            <RefreshCw className="h-3.5 w-3.5" />
            Pemutusan otomatis akan tersambung kembali saat struk berikutnya dicetak.
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-gray-100 p-4 text-sm text-gray-600">
        <p className="font-semibold text-gray-800">Cara Kerja</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-500">
          <li>
            Koneksi berlaku untuk perangkat dan browser ini; pengaturan tidak tersimpan di server
            dan perlu dihubungkan ulang setelah halaman dimuat ulang.
          </li>
          <li>Struk dicetak langsung ke printer tanpa dialog print saat printer terhubung.</li>
          <li>
            Bila printer tidak terhubung, struk tetap dicetak lewat dialog print browser sebagai
            cadangan.
          </li>
        </ul>
      </div>
    </div>
  );
}
