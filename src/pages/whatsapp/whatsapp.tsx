import { useEffect, useMemo, useRef, useState } from "react";
import { toDataURL } from "qrcode";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
  MessageCircle,
  Power,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Star,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import Pager from "../../components/stock/Pager";
import { useSession } from "../../context/SessionContext";
import { useStoreId } from "../../context/StoreContext";
import { useGetStoresQuery } from "../../features/store/storeApi";
import {
  useConnectSessionMutation,
  useCreateSessionMutation,
  useDeleteSessionMutation,
  useDisconnectSessionMutation,
  useListLogsQuery,
  useListSessionsQuery,
  useLogoutSessionMutation,
  useRestartSessionMutation,
  useUpdateSessionMutation,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
} from "../../features/whatsapp/whatsappApi";
import type {
  WhatsAppSession,
  WhatsAppStoreSetting,
  WhatsAppWsMessage,
} from "../../types/dto_whatsapp";
import { parseRole } from "../../utils/roles";
import { useDebounce } from "../../utils/useDebounce";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const PAGE_SIZE = 9;

// ==================== STATUS ====================

const STATUS_META: Record<
  string,
  { label: string; className: string; icon: typeof Wifi }
> = {
  CREATED: {
    label: "Belum terhubung",
    className: "bg-gray-100 text-gray-600 ring-gray-200",
    icon: WifiOff,
  },
  INITIALIZING: {
    label: "Menyiapkan",
    className: "bg-blue-50 text-blue-600 ring-blue-100",
    icon: Loader2,
  },
  WAITING_FOR_QR: {
    label: "Menunggu QR",
    className: "bg-amber-50 text-amber-600 ring-amber-100",
    icon: QrCode,
  },
  CONNECTING: {
    label: "Menghubungkan",
    className: "bg-blue-50 text-blue-600 ring-blue-100",
    icon: Loader2,
  },
  CONNECTED: {
    label: "Terhubung",
    className: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    icon: Wifi,
  },
  DISCONNECTED: {
    label: "Terputus",
    className: "bg-orange-50 text-orange-600 ring-orange-100",
    icon: WifiOff,
  },
  RECONNECTING: {
    label: "Menyambung ulang",
    className: "bg-amber-50 text-amber-600 ring-amber-100",
    icon: RefreshCw,
  },
  LOGGED_OUT: {
    label: "Keluar",
    className: "bg-red-50 text-red-600 ring-red-100",
    icon: LogOut,
  },
  ERROR: {
    label: "Bermasalah",
    className: "bg-red-50 text-red-600 ring-red-100",
    icon: AlertTriangle,
  },
};

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.CREATED;
  const Icon = meta.icon;
  const spinning = status === "INITIALIZING" || status === "CONNECTING" || status === "RECONNECTING";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${meta.className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${spinning ? "animate-spin" : ""}`} />
      {meta.label}
    </span>
  );
}

// ==================== WEBSOCKET ====================

function sessionWsUrl(sessionId: number): string {
  const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api/web";
  const base = new URL(raw, window.location.origin);
  base.protocol = base.protocol === "https:" ? "wss:" : "ws:";
  const path = base.pathname.replace(/\/+$/, "");
  return `${base.origin}${path}/whatsapp/sessions/${sessionId}/ws`;
}

function QrImage({ code }: { code: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let cancelled = false;
    setSrc("");
    toDataURL(code, { width: 280, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc("");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!src) {
    return (
      <div className="flex h-64 w-64 items-center justify-center rounded-2xl bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="QR WhatsApp"
      className="h-64 w-64 rounded-2xl border border-gray-200 bg-white p-2"
    />
  );
}

function QrDialog({
  session,
  onClose,
  onConnected,
}: {
  session: WhatsAppSession;
  onClose: () => void;
  onConnected: () => void;
}) {
  const [connect] = useConnectSessionMutation();
  const [qr, setQr] = useState<{ code: string; timeout: number } | null>(null);
  const [status, setStatus] = useState(session.status);
  const [error, setError] = useState("");
  const connectedRef = useRef(false);
  const doneRef = useRef<() => void>(() => {});
  doneRef.current = () => {
    if (connectedRef.current) return;
    connectedRef.current = true;
    notify.success("WhatsApp berhasil terhubung.");
    onConnected();
    onClose();
  };

  useEffect(() => {
    let socket: WebSocket | null = null;
    let disposed = false;

    const run = async () => {
      try {
        await connect(session.id).unwrap();
      } catch (err) {
        const message =
          (err as { data?: { message?: string } })?.data?.message ??
          "Gagal memulai koneksi WhatsApp.";
        setError(message);
      }
      if (disposed) return;

      socket = new WebSocket(sessionWsUrl(session.id));
      socket.onmessage = (event) => {
        let payload: WhatsAppWsMessage;
        try {
          payload = JSON.parse(String(event.data)) as WhatsAppWsMessage;
        } catch {
          return;
        }
        if (payload.type === "qr") {
          setQr({ code: payload.code, timeout: payload.timeout_secs });
          setStatus("WAITING_FOR_QR");
        } else if (payload.type === "status") {
          setStatus(payload.status);
          if (payload.status === "CONNECTED") doneRef.current();
        } else if (payload.type === "ready") {
          setStatus(payload.status);
        } else if (payload.type === "error") {
          setError(payload.message);
        }
      };
      socket.onerror = () => {
        if (!disposed) {
          setError("Koneksi realtime terputus. Muat ulang untuk mencoba lagi.");
        }
      };
    };

    void run();

    return () => {
      disposed = true;
      socket?.close();
    };
  }, [connect, session.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Hubungkan WhatsApp</h3>
            <p className="text-sm text-gray-500">{session.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <StatusBadge status={status} />

          <div className="mt-4">
            {qr ? (
              <QrImage code={qr.code} />
            ) : (
              <div className="flex h-64 w-64 flex-col items-center justify-center gap-3 rounded-2xl bg-gray-50 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                <p className="px-6 text-sm text-gray-500">
                  Menunggu QR dari WhatsApp. Jangan tutup jendela ini.
                </p>
              </div>
            )}
          </div>

          <ol className="mt-4 space-y-1.5 text-sm text-gray-500">
            <li>1. Buka WhatsApp di HP Anda.</li>
            <li>2. Menu → Perangkat tertaut → Tautkan perangkat.</li>
            <li>3. Pindai QR di atas.</li>
          </ol>

          {qr && (
            <p className="mt-3 text-xs text-gray-400">
              QR berlaku sekitar {qr.timeout} detik. QR baru muncul otomatis.
            </p>
          )}

          {error && (
            <p className="mt-4 w-full rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== FORM BUAT AKUN ====================

function CreateDialog({
  defaultStoreId,
  onClose,
  onCreated,
}: {
  defaultStoreId: number | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { data: storesData } = useGetStoresQuery({ page: 1, page_size: 100 });
  const [create, createState] = useCreateSessionMutation();
  const [storeId, setStoreId] = useState<string>(defaultStoreId ? String(defaultStoreId) : "");
  const [name, setName] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [error, setError] = useState("");

  const stores = storesData?.data ?? [];

  const handleSubmit = async () => {
    setError("");
    const store = Number(storeId);
    if (!store) {
      setError("Pilih toko terlebih dahulu.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Nama akun minimal 2 karakter.");
      return;
    }
    try {
      await create({ store_id: store, name: name.trim(), is_default: isDefault }).unwrap();
      notify.success("Akun WhatsApp dibuat. Hubungkan untuk memindai QR.");
      onCreated();
      onClose();
    } catch (err) {
      setError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal membuat akun WhatsApp.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Tambah Akun WhatsApp</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Toko</label>
            <select
              value={storeId}
              onChange={(event) => setStoreId(event.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Pilih toko</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name_store}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Nama Akun</label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              placeholder="Contoh: WhatsApp Kasir"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <label className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(event) => setIsDefault(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">
              Jadikan akun default untuk pengiriman struk
            </span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={createState.isLoading}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
          >
            {createState.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4 w-4" />
            )}
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== PENGATURAN ====================

function SettingsTab({
  storeId,
  canManage,
}: {
  storeId: number | null;
  canManage: boolean;
}) {
  const { data, isLoading, isError, refetch } = useGetSettingsQuery(storeId ?? 0, {
    skip: storeId === null,
  });
  const { data: sessionsData } = useListSessionsQuery({ page: 1, page_size: 100 });
  const [update, updateState] = useUpdateSettingsMutation();
  const [draft, setDraft] = useState<WhatsAppStoreSetting | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.data) setDraft(data.data);
  }, [data]);

  if (storeId === null) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Pilih toko di header terlebih dahulu untuk mengatur notifikasi WhatsApp.
      </div>
    );
  }

  if (isLoading && !draft) {
    return <p className="text-sm text-gray-400">Memuat pengaturan WhatsApp...</p>;
  }

  if (isError || !draft) {
    return (
      <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
        Gagal memuat pengaturan WhatsApp.{" "}
        <button type="button" onClick={() => refetch()} className="underline">
          Coba lagi
        </button>
      </p>
    );
  }

  const storeSessions = (sessionsData?.data ?? []).filter(
    (session) => session.store_id === storeId,
  );

  const setField = <K extends keyof WhatsAppStoreSetting>(
    key: K,
    value: WhatsAppStoreSetting[K],
  ) => setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  const handleSave = async () => {
    if (!draft) return;
    setError("");
    setSaved(false);
    try {
      await update({
        storeId,
        body: {
          store_id: storeId,
          receipt_enabled: draft.receipt_enabled,
          sale_notification_enabled: draft.sale_notification_enabled,
          refund_notification_enabled: draft.refund_notification_enabled,
          default_session_id: draft.default_session_id,
        },
      }).unwrap();
      setSaved(true);
      notify.success("Pengaturan WhatsApp tersimpan.");
    } catch (err) {
      setError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal menyimpan pengaturan WhatsApp.",
      );
    }
  };

  const rows: {
    key: "receipt_enabled" | "sale_notification_enabled" | "refund_notification_enabled";
    title: string;
    desc: string;
  }[] = [
    {
      key: "receipt_enabled",
      title: "Struk Digital",
      desc: "Kirim struk otomatis ke pelanggan setelah pembayaran.",
    },
    {
      key: "sale_notification_enabled",
      title: "Notifikasi Penjualan",
      desc: "Beri tahu pemilik toko setiap ada transaksi baru.",
    },
    {
      key: "refund_notification_enabled",
      title: "Notifikasi Refund",
      desc: "Beri tahu pemilik toko saat ada pengembalian dana.",
    },
  ];

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border border-gray-100 p-4">
        <span className="text-sm font-semibold text-gray-800">Akun Pengirim Default</span>
        <span className="mt-1 block text-sm text-gray-500">
          Akun yang dipakai bila kasir tidak memilih akun secara eksplisit.
        </span>
        <select
          value={draft.default_session_id ?? ""}
          onChange={(event) =>
            setField(
              "default_session_id",
              event.target.value ? Number(event.target.value) : null,
            )
          }
          disabled={!canManage}
          className="mt-3 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50"
        >
          <option value="">Otomatis (akun default / satu-satunya akun aktif)</option>
          {storeSessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.name}
              {session.phone_number ? ` (${session.phone_number})` : ""}
            </option>
          ))}
        </select>
      </label>

      {rows.map((row) => (
        <div
          key={row.key}
          className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 p-4"
        >
          <div className="min-w-0">
            <p className="font-semibold text-gray-800">{row.title}</p>
            <p className="text-sm text-gray-500">{row.desc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft[row.key]}
            aria-label={row.title}
            disabled={!canManage}
            onClick={() => setField(row.key, !draft[row.key])}
            className={
              draft[row.key]
                ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition disabled:opacity-60"
                : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition disabled:opacity-60"
            }
          >
            <span
              className={
                draft[row.key]
                  ? "absolute left-0.5 top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white shadow transition"
                  : "absolute left-0.5 top-0.5 h-5 w-5 translate-x-0 rounded-full bg-white shadow transition"
              }
            />
          </button>
        </div>
      ))}

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>
      )}

      {canManage ? (
        <div className="flex items-center justify-end gap-3">
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              Tersimpan
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={updateState.isLoading}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {updateState.isLoading ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      ) : (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
          Hanya pemilik atau manajer yang dapat mengubah pengaturan ini.
        </p>
      )}
    </div>
  );
}

// ==================== RIWAYAT ====================

function HistoryTab({ storeId }: { storeId: number | null }) {
  const [page, setPage] = useState(1);
  const [messageType, setMessageType] = useState("");
  const [status, setStatus] = useState("");

  const { data, isLoading, isError, refetch } = useListLogsQuery({
    page,
    page_size: 10,
    store_id: storeId ?? undefined,
    message_type: messageType || undefined,
    status: status || undefined,
  });

  const rows = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={messageType}
            onChange={(event) => {
              setMessageType(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Semua jenis</option>
            <option value="RECEIPT">Struk</option>
            <option value="NOTIFICATION">Notifikasi</option>
            <option value="MANUAL">Pesan manual</option>
          </select>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Semua status</option>
            <option value="SENT">Terkirim</option>
            <option value="FAILED">Gagal</option>
            <option value="PENDING">Menunggu</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
        >
          <RefreshCw className="h-4 w-4" />
          Muat ulang
        </button>
      </div>

      {isError && (
        <p className="m-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
          Gagal memuat riwayat pesan.
        </p>
      )}

      <div className="divide-y divide-gray-100">
        {rows.map((log) => (
          <div key={log.id} className="flex flex-wrap items-start gap-3 px-4 py-4 sm:px-6">
            <span
              className={
                log.status === "SENT"
                  ? "flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
                  : log.status === "FAILED"
                    ? "flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600"
                    : "flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"
              }
            >
              <MessageCircle className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-gray-800">
                  {log.recipient_phone}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {log.message_type}
                </span>
                <span
                  className={
                    log.status === "SENT"
                      ? "rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600"
                      : log.status === "FAILED"
                        ? "rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600"
                        : "rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600"
                  }
                >
                  {log.status}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-gray-500">
                {log.message_content}
              </p>
              {log.error_message && (
                <p className="mt-1 text-xs text-red-500">{log.error_message}</p>
              )}
              <p className="mt-1 text-xs text-gray-400">
                {new Date(log.created_at).toLocaleString("id-ID")}
              </p>
            </div>
          </div>
        ))}

        {isLoading && rows.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-gray-400">
            Memuat riwayat...
          </div>
        )}

        {!isLoading && rows.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-gray-400">
            Belum ada pesan WhatsApp.
          </div>
        )}
      </div>

      {total > 0 && (
        <Pager
          from={(page - 1) * 10 + 1}
          to={Math.min(page * 10, total)}
          total={total}
          page={page}
          totalPages={totalPages}
          onPage={setPage}
          label="pesan"
        />
      )}
    </div>
  );
}

// ==================== HALAMAN ====================

type TabKey = "accounts" | "history" | "settings";

const TABS: { key: TabKey; label: string }[] = [
  { key: "accounts", label: "Akun WhatsApp" },
  { key: "history", label: "Riwayat Pesan" },
  { key: "settings", label: "Pengaturan" },
];

export default function WhatsAppPage() {
  const { role } = useSession();
  const { storeId } = useStoreId();
  const parsed = parseRole(role);
  const canManage =
    parsed === "OWNER" || parsed === "MANAGER" || parsed === "SUPER_ADMIN";

  const [tab, setTab] = useState<TabKey>("accounts");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [showCreate, setShowCreate] = useState(false);
  const [qrSession, setQrSession] = useState<WhatsAppSession | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, isLoading, isFetching, isError, refetch } = useListSessionsQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedSearch || undefined,
  });

  const [updateSession] = useUpdateSessionMutation();
  const [deleteSession] = useDeleteSessionMutation();
  const [disconnectSession] = useDisconnectSessionMutation();
  const [logoutSession] = useLogoutSessionMutation();
  const [restartSession] = useRestartSessionMutation();

  const { data: storesData } = useGetStoresQuery({ page: 1, page_size: 100 });
  const storeNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const store of storesData?.data ?? []) map.set(store.id, store.name_store);
    return map;
  }, [storesData]);

  const sessions = data?.data ?? [];
  const meta = data?.pagination;
  const total = meta?.total_items ?? 0;
  const totalPages = Math.max(1, meta?.total_pages ?? 1);

  const runAction = async (id: number, action: () => Promise<unknown>, success: string) => {
    setBusyId(id);
    try {
      await action();
      notify.success(success);
    } catch (err) {
      notify.error(
        (err as { data?: { message?: string } })?.data?.message ??
          "Aksi WhatsApp gagal.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (session: WhatsAppSession) => {
    const ok = await confirmDialog({
      title: "Hapus Akun WhatsApp",
      message: `Hapus akun "${session.name}"? Sesi dan kredensialnya akan dihapus permanen.`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!ok) return;
    await runAction(
      session.id,
      () => deleteSession(session.id).unwrap(),
      "Akun WhatsApp dihapus.",
    );
  };

  const handleLogout = async (session: WhatsAppSession) => {
    const ok = await confirmDialog({
      title: "Logout WhatsApp",
      message: `Putuskan tautan akun "${session.name}" dari perangkat? Anda perlu memindai QR lagi.`,
      confirmText: "Logout",
      variant: "warning",
    });
    if (!ok) return;
    await runAction(
      session.id,
      () => logoutSession(session.id).unwrap(),
      "Akun WhatsApp di-logout.",
    );
  };

  const handleRestart = async (session: WhatsAppSession) => {
    await runAction(
      session.id,
      () => restartSession(session.id).unwrap(),
      "Sesi di-restart. Pindai QR baru.",
    );
    setQrSession({ ...session, status: "INITIALIZING" });
  };

  const handleToggleEnabled = async (session: WhatsAppSession, enabled: boolean) => {
    await runAction(
      session.id,
      () => updateSession({ id: session.id, enabled }).unwrap(),
      enabled ? "Akun diaktifkan." : "Akun dinonaktifkan.",
    );
  };

  const handleSetDefault = async (session: WhatsAppSession) => {
    await runAction(
      session.id,
      () => updateSession({ id: session.id, is_default: true }).unwrap(),
      "Akun default diperbarui.",
    );
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900">
            <MessageCircle className="h-6 w-6 text-emerald-600" />
            WhatsApp
          </h1>
          <p className="text-sm text-gray-500">
            Kelola akun WhatsApp toko, kirim struk, dan atur notifikasi.
          </p>
        </div>

        {tab === "accounts" && canManage && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600"
          >
            <Smartphone className="h-4 w-4" />
            Tambah Akun
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1 rounded-xl bg-gray-100/80 p-1 ring-1 ring-inset ring-gray-200/60">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={
              tab === item.key
                ? "rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-600 shadow-sm ring-1 ring-inset ring-gray-200/60"
                : "rounded-lg px-3.5 py-1.5 text-xs font-medium text-gray-500 transition hover:text-gray-800"
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "accounts" && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama / nomor akun..."
                className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
          </div>

          {isError && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              Gagal memuat akun WhatsApp. Coba muat ulang.
            </div>
          )}

          {isLoading && sessions.length === 0 && (
            <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-10 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              Memuat akun WhatsApp...
            </div>
          )}

          {!isLoading && sessions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-14 text-center">
              <MessageCircle className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-700">
                Belum ada akun WhatsApp
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Tambahkan akun lalu pindai QR untuk menghubungkannya.
              </p>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => {
              const busy = busyId === session.id;
              return (
                <div
                  key={session.id}
                  className="flex flex-col rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600">
                        <MessageCircle className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">
                          {session.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {session.phone_number
                            ? `+${session.phone_number}`
                            : "Belum ada nomor"}
                        </p>
                      </div>
                    </div>
                    {session.is_default && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-100">
                        <Star className="h-3 w-3 fill-current" />
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusBadge status={session.status} />
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                      {storeNames.get(session.store_id) ?? `Toko #${session.store_id}`}
                    </span>
                    {!session.enabled && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                        Nonaktif
                      </span>
                    )}
                  </div>

                  {session.last_error && (
                    <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-600">
                      {session.last_error}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    {session.status === "CONNECTED" ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              session.id,
                              () => disconnectSession(session.id).unwrap(),
                              "Koneksi dihentikan.",
                            )
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition hover:border-orange-300 hover:text-orange-600 disabled:opacity-50"
                        >
                          <Power className="h-3.5 w-3.5" />
                          Putuskan
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleLogout(session)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Logout
                        </button>
                      </>
                    ) : session.status === "LOGGED_OUT" ? (
                      <button
                        type="button"
                        disabled={busy || !canManage}
                        onClick={() => handleRestart(session)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Pasangkan Ulang
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !canManage}
                        onClick={() => setQrSession(session)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Hubungkan
                      </button>
                    )}

                    {canManage && !session.is_default && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSetDefault(session)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Default
                      </button>
                    )}

                    {canManage && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleEnabled(session, !session.enabled)
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {session.enabled ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(session)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {total > 0 && (
            <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
              <Pager
                from={(page - 1) * PAGE_SIZE + 1}
                to={Math.min(page * PAGE_SIZE, total)}
                total={total}
                page={page}
                totalPages={totalPages}
                onPage={setPage}
                label="akun"
              />
            </div>
          )}
        </div>
      )}

      {tab === "history" && <HistoryTab storeId={storeId} />}

      {tab === "settings" && (
        <div className="mt-4">
          <div className="mb-4 flex items-center gap-2 text-sm text-gray-500">
            <SettingsIcon className="h-4 w-4" />
            Pengaturan berlaku untuk toko yang dipilih di header.
          </div>
          <SettingsTab storeId={storeId} canManage={canManage} />
        </div>
      )}

      {showCreate && (
        <CreateDialog
          defaultStoreId={storeId}
          onClose={() => setShowCreate(false)}
          onCreated={() => refetch()}
        />
      )}

      {qrSession && (
        <QrDialog
          session={qrSession}
          onClose={() => setQrSession(null)}
          onConnected={() => refetch()}
        />
      )}
    </DashboardLayout>
  );
}
