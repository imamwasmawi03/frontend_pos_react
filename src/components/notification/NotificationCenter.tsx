import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronRight,
  Crown,
  Inbox,
  LifeBuoy,
  Loader2,
  Megaphone,
  Store,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "../../features/notification/notificationApi";
import type { NotificationItem } from "../../types/dto_notification";
import { formatRelativeTime } from "../../utils/formatDate";
import { notify } from "../../utils/notification";
import { useSession } from "../../context/SessionContext";

const KIND_META: Record<string, { icon: LucideIcon; className: string }> = {
  COMPLAINT: { icon: LifeBuoy, className: "bg-amber-50 text-amber-600" },
  REGISTRANT: { icon: UserPlus, className: "bg-blue-50 text-blue-600" },
  STORE: { icon: Store, className: "bg-indigo-50 text-indigo-600" },
  SUBSCRIPTION: { icon: Crown, className: "bg-emerald-50 text-emerald-600" },
  BROADCAST: { icon: Megaphone, className: "bg-violet-50 text-violet-600" },
  SYSTEM: { icon: Bell, className: "bg-gray-100 text-gray-600" },
};

const DEFAULT_META = { icon: Bell, className: "bg-gray-100 text-gray-600" };

/** Notification center SUPER_ADMIN: lonceng + dropdown notifikasi platform. */
export default function NotificationCenter() {
  const navigate = useNavigate();
  const { isSuperAdmin } = useSession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data: unreadData } = useGetUnreadCountQuery(undefined, {
    pollingInterval: 30_000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const unread = unreadData?.unread_count ?? 0;

  const { data, isLoading, isFetching, isError, refetch } =
    useGetNotificationsQuery(
      { page: 1, page_size: 10 },
      { skip: !open, pollingInterval: open ? 30_000 : 0 },
    );
  const items = data?.data ?? [];

  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  useEffect(() => {
    if (!open) return;

    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleItem = async (item: NotificationItem) => {
    if (!item.is_read) {
      try {
        await markRead(item.id).unwrap();
      } catch {
        /* tetap navigasi walau gagal menandai */
      }
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const handleMarkAll = async () => {
    try {
      await markAll().unwrap();
      notify.success("Semua notifikasi ditandai dibaca.");
    } catch {
      notify.error("Gagal menandai notifikasi.");
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-label={`Notifikasi${unread > 0 ? `, ${unread} belum dibaca` : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white transition hover:bg-blue-500"
      >
        {unread > 0 ? (
          <BellRing className="h-6 w-6" />
        ) : (
          <Bell className="h-6 w-6" />
        )}
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-blue-600">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-1/2 top-16 z-50 w-[calc(100vw-2rem)] max-w-[360px] -translate-x-1/2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[360px] sm:translate-x-0">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-gray-800">Notifikasi</p>
              <p className="text-xs text-gray-400">
                {unread > 0
                  ? `${unread} belum dibaca`
                  : "Semua notifikasi sudah dibaca"}
              </p>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={markingAll}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
              >
                {markingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}
                Tandai semua
              </button>
            )}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat notifikasi...
              </div>
            )}

            {!isLoading && isError && (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                Gagal memuat notifikasi.{" "}
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {!isLoading && !isError && items.length === 0 && (
              <div className="px-4 py-10 text-center">
                <Inbox className="mx-auto h-9 w-9 text-gray-300" />
                <p className="mt-2 text-sm font-medium text-gray-700">
                  Belum ada notifikasi
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Aktivitas platform akan muncul di sini.
                </p>
              </div>
            )}

            {items.map((item) => {
              const meta = KIND_META[item.kind] ?? DEFAULT_META;
              const Icon = meta.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItem(item)}
                  className={`flex w-full items-start gap-3 border-b border-gray-50 px-4 py-3 text-left transition last:border-0 hover:bg-gray-50 ${
                    item.is_read ? "bg-white" : "bg-blue-50/40"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.className}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span
                        className={`truncate text-sm ${
                          item.is_read
                            ? "font-medium text-gray-700"
                            : "font-semibold text-gray-900"
                        }`}
                      >
                        {item.title}
                      </span>
                      {!item.is_read && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      )}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-gray-500">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[11px] text-gray-400">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-gray-100 p-2">
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/notifications");
                }}
                className="flex w-full items-center justify-center gap-1 rounded-xl py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
              >
                Lihat semua notifikasi
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <p className="py-1.5 text-center text-[11px] text-gray-400">
                Menampilkan notifikasi terbaru
              </p>
            )}
            {isFetching && !isLoading && (
              <p className="flex items-center justify-center gap-1 pb-1 text-[10px] text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Memperbarui...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
