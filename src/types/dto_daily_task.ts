// ===== Tugas harian (GET /daily-task) =====

export type DailyTaskStatus = "PENDING" | "IN_PROGRESS" | "DONE";

export const DAILY_TASK_STATUS_LABEL: Record<string, string> = {
  PENDING: "Belum",
  IN_PROGRESS: "Proses",
  DONE: "Selesai",
};

export const DAILY_TASK_STATUS_OPTIONS: { value: DailyTaskStatus; label: string }[] = [
  { value: "PENDING", label: "Belum" },
  { value: "IN_PROGRESS", label: "Proses" },
  { value: "DONE", label: "Selesai" },
];

export interface DailyTask {
  id: number;
  store_id: number;
  store_name: string;
  employee_id: number | null;
  /** null = tugas untuk semua staf toko. */
  employee_name: string | null;
  title: string;
  description: string | null;
  /** "YYYY-MM-DD" */
  task_date: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface DailyTaskListParams {
  page?: number;
  page_size?: number;
  store_id?: number;
  employee_id?: number;
  status?: string;
  /** "YYYY-MM-DD" */
  task_date?: string;
  start_date?: string;
  end_date?: string;
}

export interface DailyTaskPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface DailyTaskListResponse {
  status: string;
  data: DailyTask[];
  pagination: DailyTaskPagination;
}

export interface CreateDailyTaskDto {
  store_id: number;
  employee_id?: number | null;
  title: string;
  description?: string | null;
  /** "YYYY-MM-DD" */
  task_date: string;
  status?: DailyTaskStatus | string;
}

export interface UpdateDailyTaskArgs {
  id: number;
  data: {
    employee_id?: number | null;
    title: string;
    description?: string | null;
    task_date: string;
    status: DailyTaskStatus | string;
  };
}

export interface DailyTaskResponse {
  status: string;
  message?: string;
  task?: DailyTask;
}
