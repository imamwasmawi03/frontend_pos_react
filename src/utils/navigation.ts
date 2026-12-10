import { canAccess, type NavPermission } from "./roles";

/** Halaman pertama yang boleh dibuka role tersebut. */
export function homePathFor(role: string | null | undefined): string {
  const order: { page: NavPermission; path: string }[] = [
    { page: "dashboard", path: "/dashboard" },
    { page: "pos", path: "/pos" },
    { page: "order", path: "/order" },
    { page: "attendance", path: "/attendance" },
    { page: "tasks", path: "/tasks" },
    { page: "setting", path: "/setting" },
    { page: "subscribe", path: "/subscribe" },
  ];

  return order.find((o) => canAccess(role, o.page))?.path ?? "/signin";
}

/** Peta path -> izin halaman (untuk redirect balik setelah login). */
const PATH_TO_PAGE: Record<string, NavPermission> = {
  "/dashboard": "dashboard",
  "/pos": "pos",
  "/order": "order",
  "/category": "category",
  "/product": "product",
  "/stock": "stock",
  "/stock-transfer": "stock_transfer",
  "/customer": "customer",
  "/employee": "employee",
  "/store": "store",
  "/report": "report",
  "/expense": "expense",
  "/attendance": "attendance",
  "/tasks": "tasks",
  "/complaints": "complaints",
  "/user": "user",
  "/setting": "setting",
  "/subscribe": "subscribe",
  "/subscription-plans": "plans",
  "/subscribers": "subscribers",
  "/transactions": "transactions",
  "/system-monitoring": "system_monitoring",
  "/registrants": "registrants",
  "/registered-stores": "registered_stores",
  "/database-backups": "database_backup",
};

/**
 * Tujuan setelah login: halaman asal bila role boleh membukanya,
 * selain itu halaman pertama yang diizinkan (mis. CASHIER -> /pos).
 */
export function resolveLandingPath(role: string | null | undefined, from?: string | null): string {
  if (from) {
    const page = PATH_TO_PAGE[from];
    if (page && canAccess(role, page)) return from;
  }
  return homePathFor(role);
}