import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Info,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useDeletePlatformQrisMutation,
  useGetPlatformQrisQuery,
  useUpdatePlatformQrisMutation,
  useUploadPlatformQrisMutation,
} from "../../features/subscribe/subscriptionApi";
import { resolveImageUrl } from "../../utils/imageUrl";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg"];

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={
        checked
          ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-50"
          : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-50"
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

function errorMessage(err: unknown, fallback: string): string {
  return (err as { data?: { message?: string } })?.data?.message ?? fallback;
}

function formatUpdatedAt(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Pengaturan QRIS statis platform untuk pembayaran langganan.
 * Hanya tampil di halaman pengelolaan paket milik SUPER_ADMIN.
 */
export default function PlatformQrisPanel() {
  const { data, isLoading, isError } = useGetPlatformQrisQuery();
  const qris = data?.data ?? null;

  const [upload, uploadState] = useUploadPlatformQrisMutation();
  const [update, updateState] = useUpdatePlatformQrisMutation();
  const [remove, removeState] = useDeletePlatformQrisMutation();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const localPreview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(() => {
    if (!localPreview) return;
    return () => URL.revokeObjectURL(localPreview);
  }, [localPreview]);

  if (isLoading && !qris) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-400">
        Memuat pengaturan QRIS langganan...
      </div>
    );
  }

  if (isError || !qris) {
    return (
      <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
        Gagal memuat pengaturan QRIS langganan.
      </p>
    );
  }

  const savedImageUrl = resolveImageUrl(qris.image_url);
  const previewUrl = localPreview ?? savedImageUrl;
  const busy =
    uploadState.isLoading || updateState.isLoading || removeState.isLoading;
  const updatedAt = formatUpdatedAt(qris.updated_at);

  const handleFileChange = (selectedFile: File | null) => {
    setError("");
    setDone("");
    if (!selectedFile) {
      setFile(null);
      return;
    }
    const extension = selectedFile.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["jpg", "jpeg", "png"].includes(extension)) {
      setError("Format gambar QRIS harus JPG atau PNG.");
      return;
    }
    if (selectedFile.size > MAX_IMAGE_BYTES) {
      setError("Ukuran gambar QRIS maksimal 5 MB.");
      return;
    }
    if (selectedFile.type && !ALLOWED_TYPES.includes(selectedFile.type)) {
      setError("Format gambar QRIS harus JPG atau PNG.");
      return;
    }
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    setError("");
    setDone("");
    if (!file) {
      setError("Pilih gambar QRIS terlebih dahulu.");
      return;
    }

    const form = new FormData();
    form.append("image", file);

    try {
      const result = await upload(form).unwrap();
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setDone(result.message);
    } catch (err) {
      setError(errorMessage(err, "Gagal mengunggah QRIS langganan."));
    }
  };

  const handleToggleActive = async (next: boolean) => {
    setError("");
    setDone("");
    try {
      const result = await update({ is_active: next }).unwrap();
      setDone(
        next
          ? "QRIS langganan diaktifkan untuk modal pembayaran."
          : result.message,
      );
    } catch (err) {
      setError(errorMessage(err, "Gagal memperbarui status QRIS langganan."));
    }
  };

  const handleDelete = async () => {
    setError("");
    setDone("");
    if (
      !window.confirm(
        "Hapus gambar QRIS langganan? Owner tidak bisa membayar dengan QRIS sampai QRIS diunggah kembali.",
      )
    ) {
      return;
    }
    try {
      const result = await remove().unwrap();
      setDone(result.message);
    } catch (err) {
      setError(errorMessage(err, "Gagal menghapus QRIS langganan."));
    }
  };

  return (
    <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
      <div className="flex items-start gap-4 p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
          <QrCode className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-semibold leading-tight text-gray-800">
            QRIS Pembayaran Langganan
          </h2>
          <p className="text-sm text-gray-500">
            Satu QRIS statis platform untuk menagih langganan. Nominal QR
            dinamis otomatis mengikuti paket dan periode yang dipilih owner.
          </p>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="rounded-2xl border border-gray-100 p-4">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex w-full shrink-0 items-center justify-center sm:w-56">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Gambar QRIS langganan"
                  className="h-56 w-56 rounded-2xl border border-gray-100 bg-white object-contain p-2"
                />
              ) : (
                <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-gray-50 text-gray-400">
                  <QrCode className="h-10 w-10" />
                  <p className="px-4 text-center text-xs">
                    Belum ada gambar QRIS langganan
                  </p>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex items-center gap-3">
                <span
                  className={
                    qris.is_active
                      ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600"
                      : "rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-500"
                  }
                >
                  {qris.is_active ? "Aktif" : "Nonaktif"}
                </span>
                <p className="text-sm font-semibold text-gray-800">
                  {qris.merchant_name || "QRIS Platform"}
                </p>
              </div>

              <p className="text-sm text-gray-500">
                Unggah gambar QRIS statis resmi milik platform (JPG/PNG, maks 5
                MB). Backend menyisipkan nominal tagihan ke dalam QR sehingga
                angka yang dipindai selalu sama dengan total di modal
                pembayaran.
              </p>

              {updatedAt && (
                <p className="text-xs text-gray-400">
                  Terakhir diubah: {updatedAt}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(event) =>
                    handleFileChange(event.target.files?.[0] ?? null)
                  }
                  disabled={busy}
                  className="block w-full max-w-xs cursor-pointer rounded-xl border border-gray-300 text-sm text-gray-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-blue-600 hover:file:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={busy || !file}
                  className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploadState.isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadState.isLoading
                    ? "Mengunggah..."
                    : qris.image_url
                      ? "Ganti QRIS"
                      : "Unggah QRIS"}
                </button>

                {qris.image_url && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    Hapus
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800">
                    Tampilkan QRIS di halaman langganan
                  </p>
                  <p className="text-xs text-gray-500">
                    Jika nonaktif, modal pembayaran owner tidak menampilkan QR
                    dan pembayaran QRIS tidak dapat diproses.
                  </p>
                </div>
                <Toggle
                  checked={qris.is_active}
                  onChange={handleToggleActive}
                  label="Tampilkan QRIS di halaman langganan"
                  disabled={busy || !qris.image_url}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-xs text-blue-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Pastikan yang diunggah adalah QRIS statis dari bank/e-wallet
            platform, bukan QRIS dinamis bernominal tetap, agar nominal tagihan
            dapat diisi otomatis.
          </p>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {done && (
          <p
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-600"
          >
            <CheckCircle2 className="h-4 w-4" />
            {done}
          </p>
        )}
      </div>
    </div>
  );
}
