import {
  Activity,
  AlertTriangle,
  Database,
  HardDrive,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  Timer,
  Zap,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useGetSystemMonitoringQuery } from "../../features/super_admin/superAdminApi";
import type { ComponentStatus } from "../../types/dto_super_admin";

const STATUS_STYLE: Record<
  string,
  { dot: string; badge: string; label: string }
> = {
  online: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    label: "Online",
  },
  degraded: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-100",
    label: "Degraded",
  },
  offline: {
    dot: "bg-red-500",
    badge: "bg-red-50 text-red-600 ring-red-100",
    label: "Offline",
  },
};

function uptimeLabel(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  parts.push(`${minutes} menit`);
  return parts.join(" ");
}

function dateTimeLabel(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function ComponentCard({
  title,
  icon: Icon,
  component,
}: {
  title: string;
  icon: typeof Server;
  component: ComponentStatus;
}) {
  const style = STATUS_STYLE[component.status] ?? STATUS_STYLE.offline;
  return (
    <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-gray-800">{title}</p>
            <span
              className={`mt-0.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
              {style.label}
            </span>
          </div>
        </div>
        {component.latency_ms !== null && (
          <span className="rounded-lg bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-500">
            {component.latency_ms} ms
          </span>
        )}
      </div>
      {component.detail && (
        <p className="mt-3 text-xs text-gray-500">{component.detail}</p>
      )}
    </div>
  );
}

/** Status server, API, database, dan error sistem — SUPER_ADMIN. */
export default function SystemMonitoring() {
  const { data, isLoading, isFetching, isError, refetch } =
    useGetSystemMonitoringQuery(undefined, {
      pollingInterval: 15000,
      refetchOnMountOrArgChange: true,
    });
  const monitor = data?.data ?? null;

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Monitoring Sistem
          </h1>
          <p className="text-sm text-gray-500">
            Status server, API, database, Redis, dan error sistem. Diperbarui
            otomatis tiap 15 detik.
          </p>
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
          Gagal memuat status sistem. Coba muat ulang.
        </div>
      )}

      {isLoading && !monitor ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Memeriksa status sistem...
        </div>
      ) : (
        monitor && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ComponentCard
                title="Server"
                icon={Server}
                component={monitor.server}
              />
              <ComponentCard title="API" icon={Activity} component={monitor.api} />
              <ComponentCard
                title="Database"
                icon={Database}
                component={monitor.database}
              />
              <ComponentCard title="Redis" icon={Zap} component={monitor.redis} />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500">
                  <Timer className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Uptime
                  </span>
                </div>
                <p className="mt-2 text-xl font-bold text-gray-900">
                  {uptimeLabel(monitor.uptime_seconds)}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Mulai: {dateTimeLabel(monitor.started_at)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500">
                  <HardDrive className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Versi & Environment
                  </span>
                </div>
                <p className="mt-2 text-xl font-bold text-gray-900">
                  v{monitor.version}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {monitor.environment}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Error Hari Ini
                  </span>
                </div>
                <p
                  className={`mt-2 text-xl font-bold tabular-nums ${
                    monitor.error_count_today > 0
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                >
                  {monitor.error_count_today.toLocaleString("id-ID")}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Waktu server: {dateTimeLabel(monitor.current_time)}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
                <h2 className="font-semibold text-gray-800">Error Terbaru</h2>
                <span className="text-xs text-gray-400">
                  Maks. 20 baris terakhir
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {monitor.recent_errors
                  .slice()
                  .reverse()
                  .map((error, index) => (
                    <div key={index} className="flex gap-3 px-5 py-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <div className="min-w-0">
                        <p className="whitespace-pre-wrap break-words text-sm text-gray-700">
                          {error.message}
                        </p>
                        {error.timestamp && (
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            {error.timestamp}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                {monitor.recent_errors.length === 0 && (
                  <div className="px-5 py-12 text-center">
                    <ShieldCheck className="mx-auto h-9 w-9 text-emerald-400" />
                    <p className="mt-2 text-sm font-medium text-gray-700">
                      Tidak ada error tercatat
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Log aplikasi bersih pada file yang dipantau.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}
    </DashboardLayout>
  );
}
