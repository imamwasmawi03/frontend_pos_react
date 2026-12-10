import type { ReactNode } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import NotFound from "../pages/404/NotFound";
import Dashboard from "../pages/dashboard/dashboard";
import ForgotPassword from "../pages/forgot-password/fogot_password";
import ResetPassword from "../pages/reset-password/reset-password";
import SignIn from "../pages/signin/signin";
import SignUp from "../pages/signup/signup";
import UserList from "../pages/user/user";
import VerifyCode from "../pages/verifycode/verifycode";
import VerifyEmail from "../pages/verify-email/verify-email";
import Pos from "../pages/pos/pos";
import Order from "../pages/order/order";
import Category from "../pages/category/category";
import Product from "../pages/product/product";
import Supplier from "../pages/supplier/supplier";
import Point from "../pages/member/member";
import Discount from "../pages/discount/discount";
import Membership from "../pages/membership/membership";
import Customer from "../pages/customer/customer";
import Debt from "../pages/debt/debt";
import Employee from "../pages/employee/employee";
import StorePage from "../pages/store/store";
import Setting from "../pages/setting/setting";
import Subscribe from "../pages/subscribe/subscribe";
import SubscriptionPlans from "../pages/subscription-plans/SubscriptionPlans";
import Registrants from "../pages/registrants/Registrants";
import RegisteredStores from "../pages/registered-stores/RegisteredStores";
import Subscribers from "../pages/subscribers/Subscribers";
import TransactionOverview from "../pages/transactions/TransactionOverview";
import SystemMonitoring from "../pages/system-monitoring/SystemMonitoring";
import DatabaseBackup from "../pages/database-backup/DatabaseBackup";
import Notifications from "../pages/notifications/Notifications";
import Report from "../pages/report/report";
import OwnerReport from "../pages/report-owner/OwnerReport";
import Guard from "../Guard";
import Stock from "../pages/stock/stock";
import StockTransfer from "../pages/stock_transfer/stock_transfer";
import StoreExpense from "../pages/expense/expense";
import Cash from "../pages/cash/cash";
import SalesReturn from "../pages/return/return";
import Attendance from "../pages/attendance/attendance";
import DailyTasks from "../pages/task/task";
import Complaints from "../pages/complaints/Complaints";
import WhatsAppPage from "../pages/whatsapp/whatsapp";
import WhatsAppMessagingPage from "../pages/whatsapp-messaging/whatsapp_messaging";
import App from "../App";
import type { NavPermission } from "../utils/roles";

/** Halaman + izin role-nya (cerminan `role_guard` di backend). */
const pages: { path: string; element: ReactNode; page: NavPermission }[] = [
  { path: "dashboard", element: <Dashboard />, page: "dashboard" },
  { path: "pos", element: <Pos />, page: "pos" },
  { path: "order", element: <Order />, page: "order" },
  { path: "category", element: <Category />, page: "category" },
  { path: "product", element: <Product />, page: "product" },
  { path: "supplier", element: <Supplier />, page: "supplier" },
  { path: "point", element: <Point />, page: "point" },
  { path: "discount", element: <Discount />, page: "discount" },
  { path: "membership", element: <Membership />, page: "membership" },
  { path: "stock", element: <Stock />, page: "stock" },
  {
    path: "stock-transfer",
    element: <StockTransfer />,
    page: "stock_transfer",
  },
  { path: "customer", element: <Customer />, page: "customer" },
  { path: "debt", element: <Debt />, page: "debt" },
  { path: "employee", element: <Employee />, page: "employee" },
  { path: "store", element: <StorePage />, page: "store" },
  { path: "setting", element: <Setting />, page: "setting" },
  { path: "user", element: <UserList />, page: "user" },
  { path: "report", element: <Report />, page: "report" },
  { path: "owner-report", element: <OwnerReport />, page: "owner_report" },
  { path: "expense", element: <StoreExpense />, page: "expense" },
  { path: "cash", element: <Cash />, page: "cash" },
  { path: "return", element: <SalesReturn />, page: "return" },
  { path: "attendance", element: <Attendance />, page: "attendance" },
  { path: "tasks", element: <DailyTasks />, page: "tasks" },
  { path: "complaints", element: <Complaints />, page: "complaints" },
  { path: "subscribe", element: <Subscribe />, page: "subscribe" },
  {
    path: "subscription-plans",
    element: <SubscriptionPlans />,
    page: "plans",
  },
  { path: "subscribers", element: <Subscribers />, page: "subscribers" },
  {
    path: "transactions",
    element: <TransactionOverview />,
    page: "transactions",
  },
  {
    path: "system-monitoring",
    element: <SystemMonitoring />,
    page: "system_monitoring",
  },
  {
    path: "database-backups",
    element: <DatabaseBackup />,
    page: "database_backup",
  },
  { path: "notifications", element: <Notifications />, page: "notifications" },
  { path: "whatsapp", element: <WhatsAppPage />, page: "whatsapp" },
  {
    path: "whatsapp-messaging",
    element: <WhatsAppMessagingPage />,
    page: "whatsapp_messaging",
  },
  { path: "registrants", element: <Registrants />, page: "registrants" },
  {
    path: "registered-stores",
    element: <RegisteredStores />,
    page: "registered_stores",
  },
];

/**
 * Grup route per daftar role yang sama, supaya guard halaman hanya dibuat
 * sekali per grup. Beberapa halaman berbagi aturan role yang identik.
 */
const groupedByPage: { guard: NavPermission; pages: NavPermission[] }[] = [
  { guard: "pos", pages: ["pos", "customer", "debt", "cash", "return"] },
  // Master produk & kategori hanya untuk OWNER (SUPER_ADMIN otomatis).
  { guard: "product", pages: ["product", "category"] },
  // Laporan konsolidasi multi-toko: khusus OWNER.
  { guard: "owner_report", pages: ["owner_report"] },
  // Pengelolaan paket & data pelanggan berlangganan: khusus SUPER_ADMIN.
  { guard: "plans", pages: ["plans", "subscribers"] },
  // Data platform: khusus SUPER_ADMIN.
  {
    guard: "registrants",
    pages: [
      "registrants",
      "registered_stores",
      "transactions",
      "system_monitoring",
      "database_backup",
      "notifications",
    ],
  },
  // Beranda: SUPER_ADMIN punya beranda platform sendiri.
  { guard: "dashboard", pages: ["dashboard"] },
  { guard: "order", pages: ["order", "setting"] },
  { guard: "attendance", pages: ["attendance", "tasks"] },
  // Tiket pengaduan: OWNER, MANAGER, CASHIER, dan SUPER_ADMIN (menindaklanjuti).
  { guard: "complaints", pages: ["complaints"] },
  {
    // Fitur operasional toko: OWNER & MANAGER.
    guard: "store",
    pages: [
      "employee",
      "store",
      "report",
      "expense",
      "user",
      "subscribe",
      // Manajemen stok: OWNER & MANAGER (cerminan role_guard backend).
      "stock",
      "stock_transfer",
      // Master supplier: OWNER & MANAGER.
      "supplier",
      // Aturan diskon & tingkat keanggotaan: OWNER & MANAGER.
      "discount",
      "membership",
      // Point member: OWNER & MANAGER (baca saldo, riwayat, penyesuaian).
      "point",
      // Integrasi WhatsApp per toko: OWNER & MANAGER.
      "whatsapp",
      // Template, siaran, campaign, dan pengingat WhatsApp: OWNER & MANAGER.
      "whatsapp_messaging",
    ],
  },
];

export const router = createBrowserRouter([
  // ===== Publik =====
  { path: "/", element: <Navigate to="/welcome" replace /> },
  { path: "welcome", element: <App /> },
  { path: "signin", element: <SignIn /> },
  { path: "signup", element: <SignUp /> },
  { path: "forgot-password", element: <ForgotPassword /> },
  { path: "reset-password", element: <ResetPassword /> },
  { path: "verify-email", element: <VerifyEmail /> },
  { path: "verify-code", element: <VerifyCode /> },

  // ===== Wajib login =====
  {
    element: <Guard />,
    children: [
      ...groupedByPage.map(({ guard, pages: group }) => ({
        element: <Guard page={guard} />,
        children: group.map((page) => {
          const entry = pages.find((p) => p.page === page);
          if (!entry) throw new Error(`Route untuk halaman "${page}" belum terdaftar`);
          return { path: entry.path, element: entry.element };
        }),
      })),
      { path: "*", element: <NotFound /> },
    ],
  },
]);