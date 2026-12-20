import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ScanBarcode, X, Keyboard, Loader2, Camera, CameraOff } from "lucide-react";
import { useBarcodeCamera, cameraUnsupportedMessage } from "../../hooks/use_barcode_camera";

export interface BarcodeScannerProps {
  /** Dipanggil dengan kode hasil scan (barcode/SKU). */
  onScan: (code: string) => Promise<{ ok: boolean; message: string } | void> | void;
  disabled?: boolean;
}

// Scanner genggam (USB/Bluetooth "keyboard wedge") mengetik kode sangat cepat
// lalu menekan Enter. Beda dari mengetik manusia: jarak antar karakter ~1-10ms.
const MAX_KEY_GAP_MS = 35;
const MIN_CODE_LENGTH = 3;

type PanelTab = "manual" | "camera";

/**
 * Kolom scan barcode untuk POS.
 *
 * - Listener global: scanner genggam langsung menambahkan produk tanpa perlu
 *   fokus ke kolom (selama tidak sedang mengetik di input lain).
 * - Tab "Ketikan": ketik/paste kode lalu Enter.
 * - Tab "Kamera": scan lewat kamera (BarcodeDetector) bila didukung browser.
 */
export default function BarcodeScanner({ onScan, disabled }: BarcodeScannerProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PanelTab>("manual");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const runScan = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (!value) return;
      setBusy(true);
      try {
        const res = await onScan(value);
        if (res) setFeedback({ ok: res.ok, text: res.message });
        setCode("");
      } finally {
        setBusy(false);
      }
    },
    [onScan],
  );

  // Kamera: setiap barcode baru terbaca langsung ditambahkan ke pesanan.
  const {
    videoRef,
    state: cameraState,
    error: cameraError,
    support: cameraSupport,
    start: startCamera,
    stop: stopCamera,
  } = useBarcodeCamera({ onDetect: runScan });
  const cameraSupported = cameraSupport.ok;
  const unsupportedHint = cameraSupport.ok
    ? "Scan lewat kamera"
    : cameraUnsupportedMessage(cameraSupport.reason);

  // Umpan balik singkat lalu hilangkan otomatis.
  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 2500);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const closePanel = () => {
    stopCamera();
    setOpen(false);
    setCode("");
    setTab("manual");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void runScan(code);
  };

  // ===== Listener scanner genggam =====
  useEffect(() => {
    if (disabled) return;

    let buffer = "";
    let lastKeyAt = 0;

    const isTypingTarget = (el: EventTarget | null) => {
      const node = el as HTMLElement | null;
      if (!node) return false;
      const tag = node.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        node.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Lewati saat mengetik di kolom lain (mis. pencarian atau modal pembayaran).
      if (isTypingTarget(e.target)) return;

      const now = Date.now();
      if (e.key === "Enter") {
        const scanned = buffer;
        buffer = "";
        lastKeyAt = 0;
        if (scanned.length >= MIN_CODE_LENGTH) {
          e.preventDefault();
          void runScan(scanned);
        }
        return;
      }

      // Rangkaian karakter cepat -> bagian dari scan.
      if (e.key.length === 1) {
        if (now - lastKeyAt > MAX_KEY_GAP_MS) buffer = "";
        buffer += e.key;
        lastKeyAt = now;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, runScan]);

  // Fokus otomatis saat tab ketikan dibuka.
  useEffect(() => {
    if (open && tab === "manual") inputRef.current?.focus();
  }, [open, tab]);

  return (
    <div className="relative">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={disabled}
          title="Scan barcode"
          className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
        >
          <ScanBarcode className="h-3.5 w-3.5" />
          Scan
        </button>
      ) : (
        <div className="flex h-8 items-center gap-1">
          {/* Tab */}
          <div className="flex h-8 items-center rounded-lg bg-gray-100 p-0.5">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setTab("manual");
              }}
              title="Ketikan / scanner genggam"
              className={
                tab === "manual"
                  ? "flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-blue-600 shadow-sm"
                  : "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-gray-500 transition hover:text-gray-700"
              }
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("camera");
                void startCamera();
              }}
              disabled={!cameraSupported}
              title={unsupportedHint}
              className={
                tab === "camera"
                  ? "flex h-7 items-center gap-1 rounded-md bg-white px-2 text-xs font-semibold text-blue-600 shadow-sm"
                  : "flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-gray-500 transition hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              }
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>

          {tab === "manual" ? (
            <form onSubmit={submit} className="flex items-center gap-1">
              <div className="relative">
                <ScanBarcode className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-blue-600" />
                <input
                  ref={inputRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") closePanel();
                  }}
                  disabled={busy || disabled}
                  placeholder="Scan / ketik barcode lalu Enter"
                  className="h-8 w-28 sm:w-56 rounded-lg bg-white pl-8 pr-2 text-xs text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
              <button
                type="submit"
                disabled={busy || disabled || code.trim().length === 0}
                title="Tambah dari kode"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Keyboard className="h-4 w-4" />
                )}
              </button>
            </form>
          ) : (
            <span className="px-1 text-xs text-gray-500">
              {cameraState === "starting"
                ? "Membuka kamera..."
                : cameraState === "running"
                  ? "Arahkan kamera ke barcode"
                  : cameraState === "error"
                    ? "Kamera tidak aktif"
                    : "Kamera siap"}
            </span>
          )}

          <button
            type="button"
            onClick={closePanel}
            title="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pratinjau kamera */}
      {open && tab === "camera" && (cameraSupported ? (
        <div className="absolute right-0 top-10 z-20 w-64 overflow-hidden rounded-xl bg-black shadow-xl">
          <video
            ref={videoRef}
            muted
            playsInline
            className="h-48 w-full object-cover"
          />
          {cameraState === "error" ? (
            <div className="flex flex-col items-center gap-1 bg-gray-900 px-3 py-2 text-center text-xs text-red-300">
              <CameraOff className="h-4 w-4" />
              {cameraError}
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-gray-900 px-3 py-1.5 text-[11px] text-gray-200">
              <Camera className="h-3.5 w-3.5" />
              {cameraState === "running" ? "Mendeteksi otomatis…" : "Menyiapkan kamera…"}
            </div>
          )}
        </div>
      ) : (
        <div className="absolute right-0 top-10 z-20 w-64 rounded-xl bg-white p-3 text-xs text-gray-600 shadow-xl">
          {unsupportedHint} Atau pakai scanner genggam / ketik kode manual.
        </div>
      ))}

      {feedback && (
        <div
          role="status"
          className={
            feedback.ok
              ? "absolute right-0 top-10 z-30 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
              : "absolute right-0 top-10 z-30 max-w-xs rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
          }
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}