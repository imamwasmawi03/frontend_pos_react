// ===== Presensi (GET /attendance) =====

export type AttendanceStatus = "PRESENT" | "LATE" | "PERMISSION" | "SICK" | "ABSENT";

export const ATTENDANCE_STATUS_LABEL: Record<string, string> = {
  PRESENT: "Hadir",
  LATE: "Terlambat",
  PERMISSION: "Izin",
  SICK: "Sakit",
  ABSENT: "Alpha",
};

export const ATTENDANCE_STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "PRESENT", label: "Hadir" },
  { value: "LATE", label: "Terlambat" },
  { value: "PERMISSION", label: "Izin" },
  { value: "SICK", label: "Sakit" },
  { value: "ABSENT", label: "Alpha" },
];

export interface Attendance {
  id: number;
  store_id: number;
  store_name: string;
  employee_id: number;
  employee_name: string;
  /** "YYYY-MM-DD" */
  attendance_date: string;
  check_in_at: string | null;
  check_out_at: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListParams {
  page?: number;
  page_size?: number;
  store_id?: number;
  employee_id?: number;
  status?: string;
  /** "YYYY-MM-DD" */
  start_date?: string;
  end_date?: string;
}

export interface AttendancePagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface AttendanceListResponse {
  status: string;
  data: Attendance[];
  pagination: AttendancePagination;
}

export interface CreateAttendanceDto {
  store_id: number;
  employee_id: number;
  /** "YYYY-MM-DD" */
  attendance_date: string;
  status: AttendanceStatus | string;
  notes?: string | null;
}

export interface UpdateAttendanceArgs {
  id: number;
  data: {
    attendance_date: string;
    status: AttendanceStatus | string;
    notes?: string | null;
  };
}

export interface AttendanceResponse {
  status: string;
  message?: string;
  attendance?: Attendance;
}

export interface AttendanceActionDto {
  store_id: number;
}
