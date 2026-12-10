export type UserRole =
  | "SUPER_ADMIN"
  | "OWNER"
  | "MANAGER"
  | "CASHIER"
  | "EMPLOYEE"
  | string;


export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active?: boolean;
  last_login?: string | null;
  created_at: string;
  updated_at: string;
  /** Penempatan toko dari `store_employees` (bila user adalah karyawan). */
  store_id?: number | null;
  store_name?: string | null;
  /** Role di toko (`store_employees.role`), bisa beda dari role akun. */
  store_role?: string | null;
  employee_id?: number | null;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  is_active?: boolean;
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

export interface UserListParams {
  page?: number;
  page_size?: number;
  search?: string;
  store_id?: number;
  order_by?: string; // contoh: "id", "name", "email", "created_at"
  order_direction?: OrderDirection;
}

// password opsional saat update
export type UpdateUserDto = Partial<CreateUserDto>;

export interface UpdateUserArgs {
  id: number;
  data: UpdateUserDto;
}

// ===== Response =====
export interface UserListResponse {
  status: string;
  data: User[];
  pagination: Pagination;
}

export interface UserResponse {
  status: string;
  data: User;
}

export interface DeleteUserResponse {
  status: string;
  message?: string;
}