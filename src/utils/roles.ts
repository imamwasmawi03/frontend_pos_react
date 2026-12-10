// Sumber tunggal definisi role (harus sama dengan `Role` di backend).
//
// Role nyata: SUPER_ADMIN, OWNER, MANAGER, CASHIER, EMPLOYEE.

export const ROLES = [
  "SUPER_ADMIN",
  "OWNER",
  "MANAGER",
  "CASHIER",
  "EMPLOYEE",
] as const;

export type Role = (typeof ROLES)[number];

/** Role yang boleh di-assign lewat halaman User (backend menolak OWNER/SUPER_ADMIN). */
export const ASSIGNABLE_ROLES: Role[] = ["MANAGER", "CASHIER", "EMPLOYEE"];

/** Label tampilan per role. */
export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  OWNER: "Pemilik",
  MANAGER: "Manajer",
  CASHIER: "Kasir",
  EMPLOYEE: "Karyawan",
};

/** Normalisasi role dari DB/token lama (case-insensitive + alias). */
export function parseRole(raw?: string | null): Role | null {
  if (!raw) return null;
  const value = raw.trim().toUpperCase();
  if (value === "CHASIER" || value === "KASIR") return "CASHIER";
  return (ROLES as readonly string[]).includes(value) ? (value as Role) : null;
}

export function roleLabel(raw?: string | null): string {
  const role = parseRole(raw);
  return role ? ROLE_LABEL[role] : (raw ?? "");
}

/** SUPER_ADMIN: akses lintas tenant. */
export function isSuperAdmin(raw?: string | null) {
  return parseRole(raw) === "SUPER_ADMIN";
}

/** OWNER: pemilik toko. */
export function isOwner(raw?: string | null) {
  return parseRole(raw) === "OWNER";
}

/** OWNER / MANAGER / SUPER_ADMIN: boleh melihat seluruh data dalam lingkupnya. */
export function canViewAllStoreData(raw?: string | null) {
  const role = parseRole(raw);
  return role === "SUPER_ADMIN" || role === "OWNER" || role === "MANAGER";
}

/** Role yang bekerja di POS (transaksi, cart, katalog toko). */
export function canAccessPos(raw?: string | null) {
  const role = parseRole(raw);
  return role === "OWNER" || role === "MANAGER" || role === "CASHIER";
}

export type NavPermission =
  | "dashboard"
  | "pos"
  | "order"
  | "category"
  | "product"
  | "supplier"
  | "point"
  | "discount"
  | "membership"
  | "stock"
  | "stock_transfer"
  | "customer"
  | "debt"
  | "employee"
  | "store"
  | "report"
  | "owner_report"
  | "expense"
  | "cash"
  | "return"
  | "user"
  | "attendance"
  | "tasks"
  | "complaints"
  | "notifications"
  | "setting"
  | "whatsapp"
  | "whatsapp_messaging"
  | "subscribe"
  | "plans"
  | "subscribers"
  | "transactions"
  | "system_monitoring"
  | "registrants"
  | "registered_stores"
  | "database_backup";

/**
 * Halaman yang boleh dibuka SUPER_ADMIN.
 *
 * SUPER_ADMIN mengelola platform (pendaftar, toko terdaftar, paket langganan),
 * bukan operasional toko. Fitur milik OWNER/MANAGER (POS, produk, stok, dll.)
 * sengaja tidak termasuk.
 */
export const SUPER_ADMIN_PAGES: NavPermission[] = [
  "dashboard",
  "registrants",
  "registered_stores",
  "subscribers",
  "transactions",
  "system_monitoring",
  "database_backup",
  "plans",
  "complaints",
  "notifications",
];

/**
 * Apakah role boleh membuka halaman tertentu.
 * Cerminan `role_guard` di backend (`src/routes/*.rs`).
 */
export function canAccess(raw: string | null | undefined, page: NavPermission): boolean {
  const role = parseRole(raw);
  if (!role) return false;
  // SUPER_ADMIN hanya membuka halaman platform, bukan fitur toko.
  if (role === "SUPER_ADMIN") return SUPER_ADMIN_PAGES.includes(page);

  switch (page) {
    case "product":
      // Katalog master: OWNER mengelola penuh, MANAGER boleh membuka halaman
      // untuk meng-assign produk ke tokonya (create/update/delete master tetap
      // ditolak backend untuk MANAGER).
      return role === "OWNER" || role === "MANAGER";
    case "category":
      // Master kategori hanya dikelola OWNER.
      return role === "OWNER";
    case "supplier":
      // Master supplier: OWNER & MANAGER (cerminan role_guard backend).
      return role === "OWNER" || role === "MANAGER";
    case "owner_report":
      // Laporan konsolidasi seluruh toko: khusus OWNER (backend role_guard).
      return role === "OWNER";
    case "discount":
    case "membership":
      // Aturan diskon & tingkat keanggotaan: OWNER & MANAGER (sama dengan
      // role_guard untuk create/update/delete di backend).
      return role === "OWNER" || role === "MANAGER";
    case "point":
      // Point member: OWNER & MANAGER melihat saldo & menyesuaikan point.
      // Data pelanggan dikelola di halaman Pelanggan; kasir memakai point di POS.
      return role === "OWNER" || role === "MANAGER";
    case "pos":
    case "customer":
    case "debt":
    case "cash":
    case "return":
      return role === "OWNER" || role === "MANAGER" || role === "CASHIER";
    case "order":
    case "setting":
      return role === "OWNER" || role === "MANAGER" || role === "CASHIER";
    case "attendance":
    case "tasks":
      // Semua role toko boleh melihat presensi & tugas harian; karyawan
      // dibatasi ke datanya sendiri di backend.
      return (
        role === "OWNER" ||
        role === "MANAGER" ||
        role === "CASHIER" ||
        role === "EMPLOYEE"
      );
    case "complaints":
      // Tiket pengaduan hanya untuk OWNER, MANAGER, dan CASHIER.
      return (
        role === "OWNER" || role === "MANAGER" || role === "CASHIER"
      );
    case "dashboard":
    case "employee":
    case "store":
    case "report":
    case "expense":
    case "user":
    case "subscribe":
    case "stock":
    case "stock_transfer":
    case "whatsapp":
    case "whatsapp_messaging":
      // Manajemen stok & transfer stok hanya untuk pengelola toko
      // (cerminan `role_guard` backend: OWNER & MANAGER).
      return role === "OWNER" || role === "MANAGER";
    case "plans":
    case "subscribers":
    case "transactions":
    case "system_monitoring":
    case "registrants":
    case "registered_stores":
    case "database_backup":
    case "notifications":
      // Halaman platform: hanya SUPER_ADMIN (sudah ditangani di atas).
      return false;
    default:
      return false;
  }
}