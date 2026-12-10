import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Mail,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { useUpdateComplaintMutation } from "../../features/complaint/complaintApi";
import {
  COMPLAINT_PRIORITY_OPTIONS,
  COMPLAINT_STATUS_OPTIONS,
  type ComplaintItem,
} from "../../types/dto_complaint";
import { roleLabel } from "../../utils/roles";
import { complaintCategoryLabel } from "../../utils/complaint";
import { notify } from "../../utils/notification";
import {
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
} from "./ComplaintBadges";

interface ComplaintDetailModalProps {
  ticket: ComplaintItem;
  /** true = SUPER_ADMIN dapat menindaklanjuti tiket. */
  canHandle: boolean;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

function formatDateTime(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ComplaintDetailModal({
  ticket,
  canHandle,
  onClose,
}: ComplaintDetailModalProps) {
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [adminResponse, setAdminResponse] = useState(
    ticket.admin_response ?? "",
  );
  const [formError, setFormError] = useState<string | null>(null);

  const [updateComplaint, { isLoading }] = useUpdateComplaintMutation();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    try {
      await updateComplaint({
        id: ticket.id,
        data: {
          status,
          priority,
          admin_response: adminResponse.trim() || null,
        },
      }).unwrap();

      notify.success("Tiket pengaduan berhasil ditindaklanjuti.");
      onClose();
    } catch (err) {
      const e = err as { data?: { message?: string } };
      setFormError(
        e?.data?.message ?? "Gagal menyimpan tindak lanjut pengaduan.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold text-gray-600">
                {ticket.ticket_number}
              </span>
              <ComplaintStatusBadge status={ticket.status} />
              <ComplaintPriorityBadge priority={ticket.priority} />
            </div>
            <h2 className="mt-2 text-lg font-semibold text-gray-800">
              {ticket.subject}
            </h2>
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

        <div className="mt-4 grid gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-4 text-sm sm:grid-cols-2">
          <p className="flex items-start gap-2 text-gray-600">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <span>
              <span className="block font-medium text-gray-800">
                {ticket.user_name || "-"}
              </span>
              <span className="text-xs text-gray-400">
                {roleLabel(ticket.user_role)}
              </span>
            </span>
          </p>
          <p className="flex items-start gap-2 text-gray-600">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <span className="break-all">{ticket.user_email || "-"}</span>
          </p>
          <p className="flex items-start gap-2 text-gray-600">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <span>{ticket.store_name ?? "Pengaduan umum"}</span>
          </p>
          <p className="flex items-start gap-2 text-gray-600">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
            <span>{formatDateTime(ticket.created_at)}</span>
          </p>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Kategori
          </p>
          <p className="mt-1 text-sm text-gray-700">
            {complaintCategoryLabel(ticket.category)}
          </p>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
            Deskripsi
          </p>
          <p className="mt-1 whitespace-pre-wrap rounded-2xl border border-gray-100 bg-white p-4 text-sm leading-relaxed text-gray-700">
            {ticket.description}
          </p>
        </div>

        {canHandle ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={inputClass}
                >
                  {COMPLAINT_STATUS_OPTIONS.map((option) => (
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
                  {COMPLAINT_PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Tanggapan / penyelesaian
              </label>
              <textarea
                value={adminResponse}
                onChange={(event) => setAdminResponse(event.target.value)}
                rows={4}
                maxLength={5000}
                className={inputClass}
                placeholder="Tuliskan tanggapan atau langkah penyelesaian untuk pelapor."
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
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
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Tindak Lanjut
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Tanggapan tim platform
            </p>
            {ticket.admin_response ? (
              <div className="mt-1 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-emerald-800">
                  {ticket.admin_response}
                </p>
                <p className="mt-2 text-[11px] text-emerald-600">
                  {ticket.handled_by_name
                    ? `Ditangani oleh ${ticket.handled_by_name}`
                    : "Ditangani tim platform"}
                  {ticket.handled_at
                    ? ` · ${formatDateTime(ticket.handled_at)}`
                    : ""}
                </p>
              </div>
            ) : (
              <p className="mt-1 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-500">
                Belum ada tanggapan. Tim platform akan menindaklanjuti
                pengaduan Anda.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
