// ===== Notification center SUPER_ADMIN (/super-admin/notifications) =====

export type NotificationKind =
  | "COMPLAINT"
  | "REGISTRANT"
  | "STORE"
  | "SUBSCRIPTION"
  | "BROADCAST"
  | "SYSTEM"
  | string;

export interface NotificationItem {
  id: number;
  /** COMPLAINT | REGISTRANT | STORE | SUBSCRIPTION | BROADCAST | SYSTEM */
  kind: NotificationKind;
  title: string;
  message: string;
  /** Tujuan saat diklik, mis. `/complaints`. */
  link: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface NotificationListParams {
  page?: number;
  page_size?: number;
  unread_only?: boolean;
}

export interface NotificationListResponse {
  status: string;
  data: NotificationItem[];
  pagination: NotificationPagination;
}

export interface UnreadCountResponse {
  status: string;
  unread_count: number;
}

export interface NotificationMessageResponse {
  status: string;
  message: string;
}

// ===== Broadcast notifikasi (SUPER_ADMIN) =====

export type BroadcastAudience =
  | "ALL"
  | "OWNER"
  | "MANAGER"
  | "CASHIER"
  | "EMPLOYEE"
  | "SUPER_ADMIN";

export const BROADCAST_AUDIENCE_OPTIONS: {
  value: BroadcastAudience;
  label: string;
}[] = [
  { value: "ALL", label: "Semua pengguna aktif" },
  { value: "OWNER", label: "Owner / Pemilik" },
  { value: "MANAGER", label: "Manager / Manajer" },
  { value: "CASHIER", label: "Kasir" },
  { value: "EMPLOYEE", label: "Karyawan" },
  { value: "SUPER_ADMIN", label: "Super Admin" },
];

export interface BroadcastNotificationPayload {
  title: string;
  message: string;
  /** Path internal, mis. `/dashboard`. */
  link?: string | null;
  audience?: BroadcastAudience;
}

export interface BroadcastNotificationResponse {
  status: string;
  message: string;
  /** Jumlah penerima yang mendapat notifikasi. */
  sent_count: number;
}
