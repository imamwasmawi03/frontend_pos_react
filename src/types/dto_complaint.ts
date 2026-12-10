// ===== Tiket pengaduan (GET/POST /complaints, SUPER_ADMIN /super-admin/complaints) =====

export type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type ComplaintCategory = "TECHNICAL" | "BILLING" | "FEATURE" | "OTHER";
export type ComplaintPriority = "LOW" | "MEDIUM" | "HIGH";

export const COMPLAINT_STATUS_LABEL: Record<string, string> = {
  OPEN: "Baru",
  IN_PROGRESS: "Diproses",
  RESOLVED: "Selesai",
  CLOSED: "Ditutup",
};

export const COMPLAINT_STATUS_OPTIONS: {
  value: ComplaintStatus;
  label: string;
}[] = [
  { value: "OPEN", label: "Baru" },
  { value: "IN_PROGRESS", label: "Diproses" },
  { value: "RESOLVED", label: "Selesai" },
  { value: "CLOSED", label: "Ditutup" },
];

export const COMPLAINT_CATEGORY_LABEL: Record<string, string> = {
  TECHNICAL: "Teknis",
  BILLING: "Tagihan",
  FEATURE: "Fitur",
  OTHER: "Lainnya",
};

export const COMPLAINT_CATEGORY_OPTIONS: {
  value: ComplaintCategory;
  label: string;
}[] = [
  { value: "TECHNICAL", label: "Teknis" },
  { value: "BILLING", label: "Tagihan" },
  { value: "FEATURE", label: "Fitur" },
  { value: "OTHER", label: "Lainnya" },
];

export const COMPLAINT_PRIORITY_LABEL: Record<string, string> = {
  LOW: "Rendah",
  MEDIUM: "Sedang",
  HIGH: "Tinggi",
};

export const COMPLAINT_PRIORITY_OPTIONS: {
  value: ComplaintPriority;
  label: string;
}[] = [
  { value: "LOW", label: "Rendah" },
  { value: "MEDIUM", label: "Sedang" },
  { value: "HIGH", label: "Tinggi" },
];

export interface ComplaintItem {
  id: number;
  ticket_number: string;
  user_id: number;
  user_name: string;
  user_email: string;
  /** OWNER | MANAGER | CASHIER */
  user_role: string;
  store_id: number | null;
  store_name: string | null;
  subject: string;
  category: string;
  priority: string;
  description: string;
  status: string;
  admin_response: string | null;
  handled_by: number | null;
  handled_by_name: string | null;
  handled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComplaintPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ComplaintListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  category?: string;
  priority?: string;
  store_id?: number;
}

export interface ComplaintListResponse {
  status: string;
  data: ComplaintItem[];
  pagination: ComplaintPagination;
}

export interface CreateComplaintDto {
  /** Kosongkan untuk pengaduan umum (tanpa toko). */
  store_id?: number | null;
  subject: string;
  category: ComplaintCategory | string;
  priority?: ComplaintPriority | string;
  description: string;
}

export interface UpdateComplaintDto {
  status: ComplaintStatus | string;
  admin_response?: string | null;
  priority?: ComplaintPriority | string | null;
}

export interface UpdateComplaintArgs {
  id: number;
  data: UpdateComplaintDto;
}

export interface ComplaintResponse {
  status: string;
  message: string;
  ticket?: ComplaintItem;
}
