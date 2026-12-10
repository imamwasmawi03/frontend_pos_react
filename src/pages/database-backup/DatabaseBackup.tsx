import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import DashboardLayout from "../layout/layout";
import {
  useCreateDatabaseBackupMutation,
  useDeleteDatabaseBackupMutation,
  useDownloadDatabaseBackupMutation,
  useGetDatabaseBackupsQuery,
} from "../../features/super_admin/superAdminApi";
import type { BackupFileItem } from "../../types/dto_database_backup";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function dateTimeLabel(value: string) {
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

function apiErrorMessage(error: unknown, fallback: string) {
  return (
    (error as { data?: { message?: string } })?.data?.message ?? fallback
  );
}

function formatBadge(format: string) {
  return format === "plain"
    ? "bg-amber-50 text-amber-700 ring-amber-100"
    : "bg-blue-50 text-blue-700 ring-blue-100";
}

/** Halaman backup database PostgreSQL — khusus SUPER_ADMIN. */
export default function DatabaseBackup() {
  const { data, isLoading, isFetching, isError, refetch } =
    useGetDatabaseBackupsQuery();
  const [createBackup, { isLoading: creating }] =
    useCreateDatabaseBackupMutation();
  const [downloadBackup] = useDownloadDatabaseBackupMutation();
  const [deleteBackup] = useDeleteDatabaseBackupMutation();

  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);

  const backups = data?.data ?? [];
  const totalSize = backups.reduce(
    (total, item) => total + item.size_bytes,
    0,
  );
  const latest = backups[0]?.created_at;

  async function handleCreate() {
    const confirmed = await confirmDialog({
      title: "Buat backup database?",
      message:
        "Proses backup berjalan di server dan dapat memakan waktu beberapa saat. " +
        "Hindari menutup halaman sampai proses selesai.",
      confirmText: "Buat Backup",
      variant: "info",
    });
    if (!confirmed) return;

    try {
      await createBackup().unwrap();
      notify.success("Backup database berhasil dibuat.");
    } catch (error) {
      notify.error(
        apiErrorMessage(error, "Gagal membuat backup database."),
      );
    }
  }

  async function handleDownload(item: BackupFileItem) {
    setDownloadingFile(item.file_name);
    try {
      const blob = await downloadBackup(item.file_name).unwrap();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = item.file_name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify.success("Berkas backup berhasil diunduh.");
    } catch (error) {
      notify.error(
        apiErrorMessage(error, "Gagal mengunduh berkas backup."),
      );
    } finally {
      setDownloadingFile(null);
    }
  }

  async function handleDelete(item: BackupFileItem) {
    const confirmed = await confirmDialog({
      title: "Hapus berkas backup?",
      message:
        `Berkas "${item.file_name}" akan dihapus permanen dan tidak dapat ` +
        "dipulihkan. Pastikan Anda sudah mengunduh salinannya.",
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;

    setDeletingFile(item.file_name);
    try {
      await deleteBackup(item.file_name).unwrap();
      notify.success("Berkas backup berhasil dihapus.");
    } catch (error) {
      notify.error(
        apiErrorMessage(error, "Gagal menghapus berkas backup."),
      );
    } finally {
      setDeletingFile(null);
    }
  }

  const stats = [
    {
      label: "Total Backup",
      value: backups.length.toLocaleString("id-ID"),
      hint: "berkas tersimpan di server",
      icon: Database,
    },
    {
      label: "Total Ukuran",
      value: formatBytes(totalSize),
      hint: "akumulasi seluruh berkas",
      icon: HardDrive,
    },
    {
      label: "Backup Terbaru",
      value: latest ? dateTimeLabel(latest) : "-",
      hint: latest ? "waktu pembuatan terakhir" : "belum ada backup",
      icon: CheckCircle2,
    },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Backup Database
          </h1>
          <p className="text-sm text-gray-500">
            Buat, unduh, dan kelola cadangan seluruh database platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-blue-400 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Muat ulang
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={creating}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            {creating ? "Membuat backup..." : "Buat Backup"}
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">Backup format custom (pg_dump)</p>
          <p className="mt-0.5 text-blue-600">
            Seluruh database platform ikut dicadangkan. Unduh berkas dan
            simpan di tempat aman; pemulihan dilakukan dengan{" "}
            <code className="rounded bg-white/70 px-1 py-0.5 text-xs">
              pg_restore
            </code>{" "}
            di server.
          </p>
        </div>
      </div>

      {isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Gagal memuat daftar backup. Coba muat ulang halaman.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                {label}
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-xl font-bold text-gray-900">{value}</p>
            <p className="mt-1 text-xs text-gray-400">{hint}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Berkas Backup
            </h2>
            <p className="text-sm text-gray-500">
              Daftar cadangan yang tersimpan di server, terbaru lebih dulu.
            </p>
          </div>
          {!isLoading && (
            <span className="w-fit rounded-full bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-500 ring-1 ring-inset ring-gray-200/70 tabular-nums">
              {backups.length.toLocaleString("id-ID")} berkas
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Berkas</th>
                <th className="px-6 py-3 font-semibold">Format</th>
                <th className="px-6 py-3 font-semibold">Ukuran</th>
                <th className="px-6 py-3 font-semibold">Dibuat</th>
                <th className="px-6 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {backups.map((item) => (
                <tr
                  key={item.file_name}
                  className="group transition hover:bg-blue-50/40"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                        <Database className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-800">
                          {item.file_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          Backup database platform
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${formatBadge(item.format)}`}
                    >
                      {item.format}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-gray-600 tabular-nums">
                    {formatBytes(item.size_bytes)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                    {dateTimeLabel(item.created_at)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        disabled={downloadingFile === item.file_name}
                        title="Unduh berkas"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 px-3 text-xs font-semibold text-gray-600 transition hover:border-blue-300 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {downloadingFile === item.file_name ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        Unduh
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        disabled={deletingFile === item.file_name}
                        title="Hapus berkas"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingFile === item.file_name ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {isLoading && backups.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <span className="inline-flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Memuat daftar backup...
                    </span>
                  </td>
                </tr>
              )}

              {!isLoading && backups.length === 0 && !isError && (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-sm text-gray-500">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                        <Database className="h-6 w-6" />
                      </span>
                      <p className="font-semibold text-gray-700">
                        Belum ada backup database
                      </p>
                      <p className="text-xs text-gray-400">
                        Klik tombol "Buat Backup" untuk membuat cadangan
                        pertama.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
