import {
  CheckCircle2,
  MessageCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router";
import { useListWhatsAppOrdersQuery } from "../../features/whatsapp/whatsappMessagingApi";
import { formatRupiah } from "../../hooks/dashboard_hook";

interface WhatsAppOrderCardProps {
  /** `null` = semua toko yang bisa diakses user. */
  storeId: number | null;
}

/** Format waktu order ringkas untuk daftar dashboard. */
function formatOrderTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Gaya chip status order WhatsApp. */
const STATUS_META: Record<string, { label: string; className: string }> = {
  PENDING: {
    label: "Menunggu",
    className: "bg-amber-50 text-amber-700 ring-amber-100",
  },
  COMPLETED: {
    label: "Selesai",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  },
  CANCELLED: {
    label: "Batal",
    className: "bg-gray-100 text-gray-500 ring-gray-200/70",
  },
};

function statusMeta(status: string) {
  return (
    STATUS_META[status.toUpperCase()] ?? {
      label: status,
      className: "bg-gray-100 text-gray-500 ring-gray-200/70",
    }
  );
}

/**
 * Ringkasan order WhatsApp terbaru.
 * Ditampilkan berdampingan dengan kartu stok menipis di beranda.
 */
export default function WhatsAppOrderCard({ storeId }: WhatsAppOrderCardProps) {
  const { data, isLoading, isFetching, isError, refetch } =
    useListWhatsAppOrdersQuery({
      store_id: storeId ?? undefined,
      page: 1,
      page_size: 5,
    });

  const orders = data?.data ?? [];
  const total = data?.pagination.total_items ?? 0;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-200/70 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-gray-800">
              Order WhatsApp
            </h2>
            <p className="text-sm text-gray-500">
              Pesanan terbaru yang masuk lewat chat WhatsApp.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isLoading && !isError && total > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 tabular-nums">
              {total} order
            </span>
          )}
          <button
            type="button"
            onClick={() => refetch()}
            aria-label="Muat ulang order WhatsApp"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="mt-5 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-gray-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-gray-100" />
                <div className="h-1.5 w-2/3 animate-pulse rounded-full bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>Gagal memuat order WhatsApp.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="font-semibold underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !isError && orders.length === 0 && (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Tidak ada order WhatsApp dari pelanggan.
        </div>
      )}

      {!isLoading && !isError && orders.length > 0 && (
        <ul
          className={`mt-3 divide-y divide-gray-100 ${
            isFetching ? "opacity-60 transition" : ""
          }`}
        >
          {orders.map((order) => {
            const meta = statusMeta(order.status);

            return (
              <li
                key={order.id}
                className="flex items-center gap-3 px-2 py-3.5 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-gray-50/80"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                  <MessageCircle className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-semibold text-gray-800">
                      {order.push_name || order.phone_number}
                    </p>
                    <p className="shrink-0 text-sm font-semibold text-gray-900 tabular-nums">
                      {formatRupiah(order.total ?? "0")}
                    </p>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-gray-400">
                    <span className="truncate">
                      {order.order_number} · {order.items.length} item ·{" "}
                      {formatOrderTime(order.created_at)}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
        <Link
          to="/whatsapp-messaging"
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
        >
          Buka Order WA
          <ArrowRight className="h-4 w-4" />
        </Link>
        {total > orders.length && (
          <span className="text-xs text-gray-400 tabular-nums">
            +{total - orders.length} lainnya
          </span>
        )}
      </div>
    </div>
  );
}
