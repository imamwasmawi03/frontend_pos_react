import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Megaphone, Send, X } from "lucide-react";
import { useBroadcastNotificationMutation } from "../../features/notification/notificationApi";
import {
  BROADCAST_AUDIENCE_OPTIONS,
  type BroadcastAudience,
} from "../../types/dto_notification";
import { notify } from "../../utils/notification";

interface BroadcastNotificationModalProps {
  onClose: () => void;
}

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as { data?: { message?: string } };
  return e?.data?.message ?? fallback;
};

/** Form broadcast notifikasi platform — khusus SUPER_ADMIN. */
export default function BroadcastNotificationModal({
  onClose,
}: BroadcastNotificationModalProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [audience, setAudience] = useState<BroadcastAudience>("ALL");
  const [formError, setFormError] = useState<string | null>(null);

  const [broadcast, { isLoading }] = useBroadcastNotificationMutation();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    const trimmedLink = link.trim();

    if (trimmedTitle.length < 3) {
      setFormError("Judul notifikasi minimal 3 karakter.");
      return;
    }
    if (trimmedMessage.length < 3) {
      setFormError("Pesan notifikasi minimal 3 karakter.");
      return;
    }
    if (
      trimmedLink &&
      (!trimmedLink.startsWith("/") || trimmedLink.startsWith("//"))
    ) {
      setFormError("Link harus berupa path internal, contoh: /dashboard.");
      return;
    }

    try {
      const result = await broadcast({
        title: trimmedTitle,
        message: trimmedMessage,
        link: trimmedLink || null,
        audience,
      }).unwrap();

      notify.success(
        `Notifikasi terkirim ke ${result.sent_count.toLocaleString("id-ID")} pengguna.`,
      );
      onClose();
    } catch (err) {
      setFormError(errorMessage(err, "Gagal mengirim broadcast notifikasi."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Broadcast Notifikasi
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Kirim pengumuman ke lonceng notifikasi pengguna.
              </p>
            </div>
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
              Penerima
            </label>
            <select
              value={audience}
              onChange={(event) =>
                setAudience(event.target.value as BroadcastAudience)
              }
              className={inputClass}
            >
              {BROADCAST_AUDIENCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-400">
              Hanya user aktif yang akan menerima notifikasi.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Judul
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              className={inputClass}
              placeholder="Contoh: Pemeliharaan sistem malam ini"
              required
            />
            <p className="mt-1 text-xs text-gray-400">{title.length}/200</p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Pesan
            </label>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={5}
              maxLength={2000}
              className={inputClass}
              placeholder="Tulis informasi yang ingin disampaikan ke pengguna."
              required
            />
            <p className="mt-1 text-xs text-gray-400">
              {message.length}/2000
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Link tujuan <span className="text-gray-400">(opsional)</span>
            </label>
            <input
              value={link}
              onChange={(event) => setLink(event.target.value)}
              maxLength={300}
              className={inputClass}
              placeholder="/dashboard"
            />
            <p className="mt-1 text-xs text-gray-400">
              Harus path internal yang diawali “/”. Kosongkan bila tidak perlu.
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
              Kirim Broadcast
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
