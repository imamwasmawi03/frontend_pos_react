import { useState } from "react";
import { useNavigate } from "react-router";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  Crown,
  Inbox,
  LifeBuoy,
  Loader2,
  Megaphone,
  RefreshCw,
  Store,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import BroadcastNotificationModal from "../../components/notification/BroadcastNotificationModal";
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "../../features/notification/notificationApi";
import type { NotificationItem } from "../../types/dto_notification";
import { formatRelativeTime } from "../../utils/formatDate";
import { notify } from "../../utils/notification";

const PAGE_SIZE = 10;

const KIND_META: Record<
  string,
  { icon: LucideIcon; className: string; label: string }
> = {
  COMPLAINT: {
    icon: LifeBuoy,
    className: "bg-amber-50 text-amber-600",
    label: "Pengaduan",
  },
  REGISTRANT: {
    icon: UserPlus,
    className: "bg-blue-50 text-blue-600",
    label: "Pendaftar",
  },
  STORE: {
    icon: Store,
    className: "bg-indigo-50 text-indigo-600",
    label: "Toko",
  },
  SUBSCRIPTION: {
    icon: Crown,
    className: "bg-emerald-50 text-emerald-600",
    label: "Langganan",
  },
  BROADCAST: {
    icon: Megaphone,
    className: "bg-violet-50 text-violet-600",
    label: "Broadcast",
  },
  SYSTEM: {
    icon: Bell,
    className: "bg-gray-100 text-gray-600",
    label: "Sistem",
  },
};

const DEFAULT_META = {
  icon: Bell,
  className: "bg-gray-100 text-gray-600",
  label: "Notifikasi",
};

const FILTERS = [
  { key: "all", label: "Semua" },
  { key: "unread", label: "Belum dibaca" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

/** Notification center platform — khusus SUPER_ADMIN. */
export default function Notifications() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [showBroadcast, setShowBroadcast] = useState(false);

  const { data: unreadData } = useGetUnreadCountQuery(undefined, {
    pollingInterval: 30_000,
  });
  const unread = unreadData?.unread_count ?? 0;

  const { data, isLoading, isFetching, isError, refetch } =
    useGetNotificationsQuery({
      page,
      page_size: PAGE_SIZE,
      unread_only: filter === "unread",
    });

  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  const rows = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  function changeFilter(next: FilterKey) {
    setFilter(next);
    setPage(1);
  }

  async function handleItem(item: NotificationItem) {
    if (!item.is_read) {
      try {
        await markRead(item.id).unwrap();
      } catch {
        /* tetap navigasi walau gagal menandai */
      }
    }
    if (item.link) navigate(item.link);
  }

  async function handleMarkAll() {
    try {
      await markAll().unwrap();
      notify.success("Semua notifikasi ditandai dibaca.");
    } catch {
      notify.error("Gagal menandai notifikasi.");
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Manajemen Notifikasi
          </h1>
          <p className="text-sm text-gray-500">
            Kelola notifikasi platform dan kirim broadcast ke pengguna.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBroadcast(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Megaphone className="h-4 w-4" />
            Broadcast
          </button>

          {unread > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={markingAll}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600 disabled:opacity-50"
            >
              {markingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Tandai semua dibaca
            </button>
          )}

          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Muat ulang
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {unread > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-100">
                <BellRing className="h-3.5 w-3.5" />
                {unread} belum dibaca
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600 ring-1 ring-inset ring-emerald-100">
                <CheckCheck className="h-3.5 w-3.5" />
                Semua sudah dibaca
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-gray-100/80 p-1 ring-1 ring-inset ring-gray-200/60">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => changeFilter(item.key)}
                className={
                  filter === item.key
                    ? "rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-600 shadow-sm ring-1 ring-inset ring-gray-200/60"
                    : "rounded-lg px-3.5 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {isError && (
          <div className="m-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            Gagal memuat notifikasi. Coba muat ulang.
          </div>
        )}

        <div className="divide-y divide-gray-100">
          {rows.map((item) => {
            const metaItem = KIND_META[item.kind] ?? DEFAULT_META;
            const Icon = metaItem.icon;
            const content = (
              <>
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${metaItem.className}`}
                >
                  <Icon className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span
                      className={`truncate text-sm ${
                        item.is_read
                          ? "font-semibold text-gray-700"
                          : "font-bold text-gray-900"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                      {metaItem.label}
                    </span>
                    {!item.is_read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-gray-500">
                    {item.message}
                  </span>
                  <span className="mt-1.5 block text-xs text-gray-400">
                    {formatRelativeTime(item.created_at)}
                  </span>
                </span>
              </>
            );

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItem(item)}
                className={`flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-blue-50/40 sm:px-6 ${
                  item.is_read ? "bg-white" : "bg-blue-50/30"
                }`}
              >
                {content}
              </button>
            );
          })}

          {isLoading && rows.length === 0 && (
            <div className="px-6 py-14 text-center">
              <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Memuat notifikasi...
              </span>
            </div>
          )}

          {!isLoading && !isError && rows.length === 0 && (
            <div className="px-6 py-14 text-center">
              <Inbox className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-700">
                {filter === "unread"
                  ? "Tidak ada notifikasi yang belum dibaca"
                  : "Belum ada notifikasi"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Aktivitas platform akan muncul di sini.
              </p>
            </div>
          )}
        </div>

        {!isError && total > 0 && (
          <Pager
            from={from}
            to={to}
            total={total}
            page={page}
            totalPages={totalPages}
            onPage={setPage}
            label="notifikasi"
          />
        )}
      </div>

      {showBroadcast && (
        <BroadcastNotificationModal onClose={() => setShowBroadcast(false)} />
      )}
    </DashboardLayout>
  );
}
