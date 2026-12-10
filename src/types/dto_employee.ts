// ===== Entity =====
export interface Employee {
  id: number;
  /** ID akun login (`users.id`) yang dibuat otomatis oleh backend. */
  user_id: number | null;
  store_id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  position: string;
  /** Peran di toko: MANAGER, CASHIER, atau EMPLOYEE. */
  role: string;
  salary: string | null; // string sesuai API (hindari masalah presisi desimal)
  hire_date: string | null; // format "YYYY-MM-DD"
  is_active: boolean;
  store_is_active?: boolean;
  created_at: string;
  updated_at: string;
}

// ===== Pagination =====
export interface Pagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ===== Params =====
export type OrderDirection = "asc" | "desc";

export interface EmployeeListParams {
  page?: number;
  page_size?: number;
  search?: string;
  order_by?: string; // contoh: "id", "full_name", "hire_date", "created_at"
  order_direction?: OrderDirection;
  store_id?: number; // opsional, jika backend mendukung filter per toko
}

// ===== Request Body =====
export interface CreateEmployeeDto {
  store_id: number;
  employee_code: string;
  full_name: string;
  email: string;
  /** Password akun login karyawan (wajib saat membuat). */
  password: string;
  phone: string;
  address: string;
  position: string;
  /** MANAGER | CASHIER | EMPLOYEE */
  role: string;
  salary: string;
  hire_date: string; // "YYYY-MM-DD"
  is_active: boolean;
}

export type UpdateEmployeeDto = Partial<CreateEmployeeDto>;

export interface UpdateEmployeeArgs {
  id: number;
  data: UpdateEmployeeDto;
}

// ===== Response =====
export interface EmployeeListResponse {
  status: string;
  data: Employee[];
  pagination: Pagination;
}

export interface EmployeeResponse {
  status: string;
  data: Employee;
}

export interface DeleteEmployeeResponse {
  status: string;
  message?: string;
}
