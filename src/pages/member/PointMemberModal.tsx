import { useState, type FormEvent } from "react";
import {
  Coins,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  useAdjustMemberPointsMutation,
  useGetPointHistoryQuery,
} from "../../features/loyalty/loyaltyApi";
import { useStoreId } from "../../context/StoreContext";
import { formatDate } from "../../utils/formatDate";
import {
  POINT_TYPE_LABELS,
  formatPoints,
  signedPoints,
  type Member,
  type PointTransactionType,
} from "../../types/dto_loyalty";
import { Modal, StatusBadge, TierBadge } from "./memberUi";
import { errorMessage, initials, plainInputClass } from "./memberHelpers";

const TYPE_FILTERS: Array<{ value: "" | PointTransactionType; label: string }> = [
  { value: "", label: "Semua" },
  { value: "EARN", label: "Didapat" },
  { value: "REDEEM", label: "Ditukar" },
  { value: "ADJUSTMENT", label: "Penyesuaian" },
  { value: "REVERSAL", label: "Pembatalan" },
];

const typeStyle: Record<PointTransactionType, string> = {
  EARN: "bg-emerald-50 text-emerald-600",
  REDEEM: "bg-blue-50 text-blue-600",
  ADJUSTMENT: "bg-amber-50 text-amber-600",
  REVERSAL: "bg-red-50 text-red-500",
};

/**
 * Detail point seorang member: saldo, riwayat, dan penyesuaian manual.
 * Data pelanggan hanya ditampilkan (read-only) karena diubah di halaman
 * Pelanggan.
 */
export default function PointMemberModal({
  member,
  onClose,
  onChanged,
}: {
  member: Member;
  onClose: () => void;
  onChanged: (member: Member) => void;
}) {
  const { storeId } = useStoreId();
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<"" | PointTransactionType>("");
  const [adjusting, setAdjusting] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const { data: historyData, isLoading: historyLoading } = useGetPointHistoryQuery({
    customer_id: member.id,
    page,
    page_size: 10,
    ...(typeFilter ? { transaction_type: typeFilter } : {}),
    order_by: "created_at",
    order_direction: "desc",
  });

  const [adjustPoints, { isLoading: savingAdjust }] = useAdjustMemberPointsMutation();

  const rows = historyData?.data ?? [];
  const pagination = historyData?.pagination;

  const resetAdjust = () => {
    setAdjusting(false);
    setAmount("");
    setReason("");
    setFormError("");
  };

  const handleAdjust = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setNotice("");

    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) {
      setFormError("Jumlah point harus bilangan bulat lebih dari 0.");
      return;
    }
    if (reason.trim().length < 3) {
      setFormError("Alasan minimal 3 karakter.");
      return;
    }

    try {
      const res = await adjustPoints({
        id: member.id,
        data: {
          points: value * direction,
          reason: reason.trim(),
          ...(storeId !== null ? { store_id: storeId } : {}),
        },
      }).unwrap();
      if (res.data) onChanged(res.data);
      setNotice(
        direction === 1
          ? `${value} point ditambahkan.`
          : `${value} point dikurangi (maksimal sesuai saldo).`,
      );
      resetAdjust();
    } catch (err) {
      setFormError(errorMessage(err, "Gagal menyesuaikan point."));
    }
  };

  return (
    <Modal
      title={member.name}
      subtitle={member.membership_number ?? "Member"}
      onClose={onClose}
      width="max-w-3xl"
    >
      <div className="space-y-5 px-6 pb-6">
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        {/* Ringkasan saldo */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200">
            <div className="flex items-center gap-2 text-sm text-blue-100">
              <Coins className="h-4 w-4" />
              Saldo Point
            </div>
            <p className="mt-1 text-3xl font-bold">{formatPoints(member.points)}</p>
            <p className="text-xs text-blue-100">poin aktif</p>
          </div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Tier</p>
            <div className="mt-2">
              <TierBadge name={member.membership_tier_name} />
            </div>
            <p className="mt-3 text-xs text-gray-400">
              Member sejak {member.member_since ? formatDate(member.member_since) : "-"}
            </p>
          </div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Status</p>
            <div className="mt-2">
              <StatusBadge active={member.is_active} />
            </div>
            <p className="mt-3 text-xs text-gray-400">
              {member.is_active
                ? "Member aktif mendapat & memakai point."
                : "Member nonaktif tidak memakai point."}
            </p>
          </div>
        </div>

        {/* Info pelanggan (read-only) */}
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-2 text-gray-600">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 text-xs font-bold text-white">
              {initials(member.name)}
            </span>
            {member.customer_code}
          </p>
          <p className="flex items-center gap-2 text-gray-600">
            <Phone className="h-4 w-4 text-gray-400" />
            {member.phone || "-"}
          </p>
          <p className="flex items-center gap-2 truncate text-gray-600">
            <Mail className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="truncate">{member.email || "-"}</span>
          </p>
          {member.address && (
            <p className="flex items-center gap-2 text-gray-600 sm:col-span-3">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="truncate">{member.address}</span>
            </p>
          )}
        </div>

        {/* Penyesuaian point */}
        <div className="rounded-2xl border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-800">Penyesuaian Point</p>
              <p className="text-xs text-gray-500">Tambah atau kurangi point manual; tercatat di riwayat.</p>
            </div>
            {!adjusting && (
              <button
                type="button"
                onClick={() => setAdjusting(true)}
                className="flex items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
              >
                <Plus className="h-3.5 w-3.5" />
                Sesuaikan
              </button>
            )}
          </div>

          {adjusting && (
            <form onSubmit={handleAdjust} className="mt-4 space-y-3">
              {formError && <p className="text-sm text-red-600">{formError}</p>}
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setDirection(1)}
                    className={
                      direction === 1
                        ? "flex items-center justify-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-600 shadow-sm"
                        : "flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-gray-500"
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection(-1)}
                    className={
                      direction === -1
                        ? "flex items-center justify-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-500 shadow-sm"
                        : "flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-gray-500"
                    }
                  >
                    <Minus className="h-3.5 w-3.5" /> Kurangi
                  </button>
                </div>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Jumlah point"
                  className={`${plainInputClass} sm:w-40`}
                />
                <input
                  type="text"
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Alasan (mis. bonus promo)"
                  className={`${plainInputClass} flex-1`}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetAdjust}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAdjust}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingAdjust && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Riwayat point */}
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold text-gray-800">Riwayat Point</p>
            <div className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
              {TYPE_FILTERS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => {
                    setTypeFilter(option.value);
                    setPage(1);
                  }}
                  className={
                    typeFilter === option.value
                      ? "rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 shadow-sm"
                      : "rounded-lg px-3 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {historyLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              Memuat riwayat...
            </div>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Belum ada riwayat point.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {rows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${typeStyle[row.transaction_type] ?? "bg-gray-100 text-gray-500"}`}
                    >
                      {row.direction >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-800">
                        {POINT_TYPE_LABELS[row.transaction_type] ?? row.transaction_type}
                        {row.order_number ? ` · ${row.order_number}` : ""}
                      </p>
                      <p className="truncate text-xs text-gray-400">
                        {formatDate(row.created_at)}
                        {row.created_by_name ? ` · ${row.created_by_name}` : ""}
                        {row.description ? ` · ${row.description}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={
                        row.direction >= 0
                          ? "text-sm font-bold text-emerald-600"
                          : "text-sm font-bold text-red-500"
                      }
                    >
                      {signedPoints(row)}
                    </p>
                    <p className="text-xs text-gray-400">saldo {formatPoints(row.balance_after)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {pagination && pagination.total_pages > 1 && (
            <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
              <span>
                {pagination.total_items} entri · halaman {pagination.current_page}/{pagination.total_pages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 font-semibold text-gray-600 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.total_pages}
                  onClick={() => setPage(page + 1)}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 font-semibold text-gray-600 disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
