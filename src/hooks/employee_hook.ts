import { useEffect, 
  // useMemo, 
  useState, type FormEvent } from "react";
import {
  useGetEmployeesQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
} from "../features/employee/employeeApi";
import type { CreateEmployeeDto, Employee, UpdateEmployeeDto } from "../types/dto_employee";
import { useDebounce } from "../utils/useDebounce";
import { useStoreId } from "../context/StoreContext";
import { confirmDialog } from "../utils/confirm";
import { notify } from "../utils/notification";
// import { useSession } from "../context/SessionContext";
// import { getUserIdFromToken } from "../utils/auth";

export const PAGE_SIZE = 8;

// Form memakai string semua (user_id, store_id diubah ke number saat submit)
export interface EmployeeForm {
  user_id: string;
  store_id: string;
  employee_code: string;
  full_name: string;
  email: string;
  /** Kosong saat edit = password tidak diubah. */
  password: string;
  phone: string;
  address: string;
  position: string;
  role: string;
  salary: string;
  hire_date: string; // "YYYY-MM-DD"
  is_active: boolean;
}

// Tanggal hari ini dalam format YYYY-MM-DD (waktu lokal)
const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const emptyForm: EmployeeForm = {
  user_id: "",
  store_id: "",
  employee_code: "",
  full_name: "",
  email: "",
  password: "",
  phone: "",
  address: "",
  position: "",
  role: "",
  salary: "",
  hire_date: today(),
  is_active: true,
};

export function useEmployee() {
  // ===== UI state =====
  const [view, setView] = useState<"card" | "table">("card");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<EmployeeForm>({ ...emptyForm });
  const [formError, setFormError] = useState("");
  // const { userId } = useSession();
  const debouncedQuery = useDebounce(query.trim());

  // Toko yang dipilih di header (null = Semua Toko)
  const { storeId } = useStoreId();

  // const userId = useMemo(() => getUserIdFromToken(), []);

  // Kembali ke halaman 1 saat toko berganti
  useEffect(() => {
    setPage(1);
  }, [storeId]);

  // ===== API =====
  const { data, isLoading, isFetching, isError, refetch } = useGetEmployeesQuery({
    page,
    page_size: PAGE_SIZE,
    search: debouncedQuery,
    order_by: "id",
    order_direction: "desc",
    ...(storeId !== null ? { store_id: storeId } : {}),
  });
  const [createEmployee, { isLoading: creating }] = useCreateEmployeeMutation();
  const [updateEmployee, { isLoading: updating }] = useUpdateEmployeeMutation();
  const [deleteEmployee, { isLoading: deleting }] = useDeleteEmployeeMutation();

  // Pencarian dilakukan server, tidak perlu filter client-side
  const employees = data?.data ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;

  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const isSaving = creating || updating;


  // ===== Handlers =====
  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1); // kembali ke halaman 1 saat kata kunci berubah
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  const updateForm = (patch: Partial<EmployeeForm>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const openAdd = () => {
    setEditingId(null);
    // Store ID terisi otomatis dari toko yang dipilih di header
    setForm({
      ...emptyForm,
      hire_date: today(),
      store_id: storeId !== null ? String(storeId) : "",
    });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (e: Employee) => {
    setEditingId(e.id);
    setForm({
      user_id: e.user_id !== null && e.user_id !== undefined ? String(e.user_id) : "",
      store_id: String(e.store_id),
      employee_code: e.employee_code,
      full_name: e.full_name,
      email: e.email,
      // Kosong = password tidak diubah.
      password: "",
      phone: e.phone,
      address: e.address,
      position: e.position,
      role: e.role,
      salary: e.salary !== null && e.salary !== undefined ? String(e.salary) : "",
      hire_date: e.hire_date?.slice(0, 10) ?? today(), // jaga-jaga jika ada bagian waktu
      is_active: e.is_active,
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm, hire_date: today() });
    setFormError("");
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    const formStoreId = Number(form.store_id);
    if (!Number.isInteger(formStoreId) || formStoreId < 1) {
      setFormError("Pilih toko terlebih dahulu di header.");
      return;
    }

    // Password wajib saat membuat akun baru; opsional saat mengubah.
    if (editingId === null && form.password.length < 6) {
      setFormError("Password minimal 6 karakter untuk akun login karyawan.");
      return;
    }
    if (form.password.length > 0 && form.password.length < 6) {
      setFormError("Password minimal 6 karakter.");
      return;
    }

    const body: CreateEmployeeDto = {
      store_id: formStoreId,
      employee_code: form.employee_code.trim(),
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      phone: form.phone.trim(),
      address: form.address.trim(),
      position: form.position.trim(),
      role: form.role.trim(),
      salary: form.salary.trim(),
      hire_date: form.hire_date,
      is_active: form.is_active,
    };

    try {
      if (editingId !== null) {
        // Password kosong = jangan kirim, agar backend tidak mengubahnya.
        const data: UpdateEmployeeDto = { ...body };
        if (!form.password) delete data.password;
        await updateEmployee({ id: editingId, data }).unwrap();
        notify.success("Karyawan diperbarui.");
      } else {
        await createEmployee(body).unwrap();
        setQuery("");
        setPage(1);
        notify.success("Karyawan ditambahkan.");
      }
      closeModal();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ??
        "Gagal menyimpan karyawan. Periksa data lalu coba lagi.";
      setFormError(message);
    }
  };

  const handleDelete = async (e: Employee) => {
    const confirmed = await confirmDialog({
      title: "Hapus karyawan",
      message: `Hapus karyawan "${e.full_name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      await deleteEmployee(e.id).unwrap();
      // Jika itu item terakhir di halaman, mundur satu halaman
      if (employees.length === 1 && page > 1) setPage(page - 1);
      notify.success("Karyawan dihapus.");
    } catch {
      notify.error("Gagal menghapus karyawan.");
    }
  };

  return {
    // data
    employees,
    pagination,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    // status
    isLoading,
    isFetching,
    isError,
    isSaving,
    deleting,
    refetch,
    // ui state
    view,
    setView,
    query,
    showModal,
    editingId,
    form,
    formError,
    // handlers
    handleSearch,
    goToPage,
    updateForm,
    openAdd,
    openEdit,
    closeModal,
    handleSubmit,
    handleDelete,
  };
}