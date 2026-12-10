import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Info,
  QrCode,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useDeleteStoreQrisMutation,
  useGetStoreQrisQuery,
  useUpdateStoreQrisMutation,
  useUploadStoreQrisMutation,
} from "../../features/store_qris/storeQrisApi";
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
  onChange: (v: boolean) => void;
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

function formatUpdatedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function QrisPanel({
  storeId,
  canManage,
  onSaved,
}: {
  storeId: number | null;
  canManage: boolean;
  onSaved: () => void;
}) {
  const { data, isLoading, isError } = useGetStoreQrisQuery(storeId ?? 0, {
    skip: storeId === null,
  });
  const qris = data?.data;

  const [upload, uploadState] = useUploadStoreQrisMutation();
  const [update, updateState] = useUpdateStoreQrisMutation();
  const [remove, removeState] = useDeleteStoreQrisMutation();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  // Pratinjau lokal dibuat dari file yang dipilih; object URL dibebaskan
  // setiap kali file berganti atau panel ditutup.
  const localPreview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(() => {
    if (!localPreview) return;
    return () => URL.revokeObjectURL(localPreview);
  }, [localPreview]);

  if (storeId === null) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Pilih toko di header terlebih dahulu untuk mengatur QRIS.
      </div>
    );
  }

  if (isLoading && !qris) {
    return <p className="text-sm text-gray-400">Memuat pengaturan QRIS...</p>;
  }

  if (isError || !qris) {
    return (
      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
        Gagal memuat pengaturan QRIS.
      </p>
    );
  }

  const savedImageUrl = resolveImageUrl(qris.image_url);
  const previewUrl = localPreview ?? savedImageUrl;
  const busy = uploadState.isLoading || updateState.isLoading || removeState.isLoading;
  const updatedAt = formatUpdatedAt(qris.updated_at);

  const flashDone = (message: string) => {
    setDone(message);
  };

  const handleFileChange = (selected: File | null) => {
    setError("");
    setDone("");
    if (!selected) {
      setFile(null);
      return;
    }
    const extension = selected.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["jpg", "jpeg", "png"].includes(extension)) {
      setError("Format gambar QRIS harus JPG atau PNG.");
      return;
    }
    if (selected.size > MAX_IMAGE_BYTES) {
      setError("Ukuran gambar QRIS maksimal 5 MB.");
      return;
    }
    if (selected.type && !ALLOWED_TYPES.includes(selected.type)) {
      setError("Format gambar QRIS harus JPG atau PNG.");
      return;
    }
    setFile(selected);
  };

  const handleUpload = async () => {
    setError("");
    setDone("");
    if (!file) {
      setError("Pilih gambar QRIS terlebih dahulu.");
      return;
    }

    const form = new FormData();
    form.append("store_id", String(storeId));
    form.append("image", file);

    try {
      await upload(form).unwrap();
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onSaved();
      flashDone(
        "QRIS berhasil disimpan. QR dinamis otomatis dikirim saat ada pesanan WhatsApp.",
      );
    } catch (err) {
      setError(errorMessage(err, "Gagal mengunggah QRIS."));
    }
  };

  const saveFlags = async (flags: { is_active: boolean; pos_enabled: boolean }, message: string) => {
    setError("");
    setDone("");
    try {
      await update({ store_id: storeId, ...flags }).unwrap();
      onSaved();
      flashDone(message);
    } catch (err) {
      setError(errorMessage(err, "Gagal memperbarui status QRIS."));
    }
  };

  const handleToggleWhatsApp = (next: boolean) =>
    saveFlags(
      { is_active: next, pos_enabled: qris.pos_enabled },
      next ? "QRIS WhatsApp diaktifkan." : "QRIS WhatsApp dinonaktifkan.",
    );

  const handleTogglePos = (next: boolean) =>
    saveFlags(
      { is_active: qris.is_active, pos_enabled: next },
      next
        ? "QRIS dinamis diaktifkan di kasir."
        : "QRIS dinamis dinonaktifkan di kasir.",
    );

  const handleDelete = async () => {
    setError("");
    setDone("");
    if (!window.confirm("Hapus gambar QRIS? QR dinamis tidak akan dikirim lagi.")) {
      return;
    }
    try {
      await remove(storeId).unwrap();
      onSaved();
      flashDone("QRIS berhasil dihapus.");
    } catch (err) {
      setError(errorMessage(err, "Gagal menghapus QRIS."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gray-100 p-4">
        <div className="flex flex-col gap-5 sm:flex-row">
          {/* Pratinjau gambar */}
          <div className="flex w-full shrink-0 items-center justify-center sm:w-56">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Gambar QRIS"
                className="h-56 w-56 rounded-2xl border border-gray-100 bg-white object-contain p-2"
              />
            ) : (
              <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-gray-50 text-gray-400">
                <QrCode className="h-10 w-10" />
                <p className="px-4 text-center text-xs">Belum ada gambar QRIS</p>
              </div>
            )}
          </div>

          {/* Status & aksi */}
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
                {qris.merchant_name || "QRIS Toko"}
              </p>
            </div>

            <p className="text-sm text-gray-500">
              Gambar QRIS statis dari bank/e-wallet Anda. Nominal pesanan
              disisipkan otomatis saat QR dikirim ke pelanggan WhatsApp atau
              ditampilkan di kasir.
            </p>

            {updatedAt && (
              <p className="text-xs text-gray-400">Terakhir diubah: {updatedAt}</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={inputRef}
                id="qrisFile"
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                disabled={!canManage || busy}
                className="block w-full max-w-xs cursor-pointer rounded-xl border border-gray-300 text-sm text-gray-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-blue-600 hover:file:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
              />

              <button
                type="button"
                onClick={handleUpload}
                disabled={!canManage || busy || !file}
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploadState.isLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploadState.isLoading ? "Mengunggah..." : "Unggah QRIS"}
              </button>

              {qris.image_url && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={!canManage || busy}
                  className="flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800">Kirim QRIS otomatis</p>
                <p className="text-xs text-gray-500">
                  Sertakan QR dinamis pada setiap pesanan WhatsApp yang dibuat.
                </p>
              </div>
              <Toggle
                checked={qris.is_active}
                onChange={handleToggleWhatsApp}
                label="Kirim QRIS otomatis"
                disabled={!canManage || busy || !qris.image_url}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800">Tampilkan QRIS di Kasir</p>
                <p className="text-xs text-gray-500">
                  Tampilkan QR dinamis pada modal pembayaran di halaman POS saat
                  metode QRIS dipilih.
                </p>
              </div>
              <Toggle
                checked={qris.pos_enabled}
                onChange={handleTogglePos}
                label="Tampilkan QRIS di Kasir"
                disabled={!canManage || busy || !qris.image_url}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-xs text-blue-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          QRIS ini hanya berlaku untuk toko yang sedang dipilih. Pastikan gambar
          yang diunggah adalah QRIS statis resmi (bukan QRIS dinamis dengan
          nominal tetap) agar nominal pesanan dapat diisi otomatis.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {done && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-600"
        >
          <CheckCircle2 className="h-4 w-4" />
          {done}
        </p>
      )}

      {!canManage && (
        <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
          <Save className="h-4 w-4" />
          Hanya owner yang dapat mengubah pengaturan QRIS.
        </p>
      )}
    </div>
  );
}
