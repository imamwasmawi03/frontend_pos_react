import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Send, X } from "lucide-react";
import { useCreateComplaintMutation } from "../../features/complaint/complaintApi";
import { COMPLAINT_CATEGORY_OPTIONS } from "../../types/dto_complaint";
import type { Store } from "../../types/dto_store";
import { notify } from "../../utils/notification";

interface ComplaintFormModalProps {
  /** Toko yang dapat dipilih pelapor (kosong = pengaduan umum). */
  stores: Store[];
  defaultStoreId?: number | null;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string } };
  return e?.data?.message ?? fallback;
};

/** Form pembuatan tiket pengaduan (OWNER / MANAGER / CASHIER). */
export default function ComplaintFormModal({
  stores,
  defaultStoreId,
  onClose,
}: ComplaintFormModalProps) {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("TECHNICAL");
  const [priority, setPriority] = useState("MEDIUM");
  const [description, setDescription] = useState("");
  const [storeId, setStoreId] = useState(
    defaultStoreId ? String(defaultStoreId) : "",
  );
  const [formError, setFormError] = useState<string | null>(null);

  const [createComplaint, { isLoading }] = useCreateComplaintMutation();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();

    if (trimmedSubject.length < 3) {
      setFormError("Subjek pengaduan minimal 3 karakter.");
      return;
    }
    if (trimmedDescription.length < 10) {
      setFormError("Deskripsi pengaduan minimal 10 karakter.");
      return;
    }

    try {
      await createComplaint({
        store_id: storeId ? Number(storeId) : null,
        subject: trimmedSubject,
        category,
        priority,
        description: trimmedDescription,
      }).unwrap();

      notify.success("Pengaduan berhasil dikirim.");
      onClose();
    } catch (err) {
      setFormError(errorMessage(err, "Gagal mengirim pengaduan."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Buat Pengaduan
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Sampaikan kendala atau masukan Anda. Tim platform akan
              menindaklanjuti.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Toko terkait
            </label>
            <select
              value={storeId}
              onChange={(event) => setStoreId(event.target.value)}
              className={inputClass}
            >
              <option value="">Pengaduan umum (tanpa toko)</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name_store}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Subjek
            </label>
            <input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={200}
              className={inputClass}
              placeholder="Contoh: Struk tidak bisa dicetak"
              required
            />
            <p className="mt-1 text-xs text-gray-400">{subject.length}/200</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Kategori
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={inputClass}
              >
                {COMPLAINT_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Prioritas
              </label>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className={inputClass}
              >
                <option value="LOW">Rendah</option>
                <option value="MEDIUM">Sedang</option>
                <option value="HIGH">Tinggi</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Deskripsi
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={5}
              maxLength={5000}
              className={inputClass}
              placeholder="Jelaskan kronologi, pesan error, atau kendala yang Anda alami."
              required
            />
            <p className="mt-1 text-xs text-gray-400">
              {description.length}/5000
            </p>
          </div>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Kirim Pengaduan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
