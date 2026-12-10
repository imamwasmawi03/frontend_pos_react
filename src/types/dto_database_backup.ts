// Tipe data fitur backup database SUPER_ADMIN.
//
// Endpoint berada di `/api/web/super-admin/database-backups` dan hanya
// dapat diakses oleh role SUPER_ADMIN.

export interface BackupFileItem {
  /** Nama berkas backup (tanpa path). */
  file_name: string;
  /** Ukuran berkas dalam byte. */
  size_bytes: number;
  /** Waktu berkas dibuat (RFC 3339). */
  created_at: string;
  /** `custom` (pg_dump -Fc) atau `plain` (SQL). */
  format: string;
}

export interface DatabaseBackupListResponse {
  status: string;
  message: string;
  data: BackupFileItem[];
}

export interface DatabaseBackupResponse {
  status: string;
  message: string;
  data: BackupFileItem;
}

export interface DatabaseBackupDeletedResponse {
  status: string;
  message: string;
  file_name: string;
}
