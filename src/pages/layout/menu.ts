import {
  LayoutDashboard,
  ShoppingCart,
  ReceiptText,
  CalendarCheck,
  ClipboardList,
  Tags,
  Package,
  Truck,
  HandCoins,
  Coins,
  Crown,
  BadgePercent,
  Boxes,
  ArrowRightLeft,
  Users,
  UserCog,
  Store,
  BarChart3,
  TrendingUp,
  Wallet,
  Banknote,
  RotateCcw,
  User,
  Layers,
  Settings,
  Activity,
  Database,
  LifeBuoy,
  Bell,
  MessageCircle,
  Megaphone,
  type LucideIcon,
} from "lucide-react";
import { useSession } from "../../context/SessionContext";
import { canAccess, isSuperAdmin, type NavPermission } from "../../utils/roles";

export interface MenuItem {
  /** Label pendek & spesifik supaya mudah diingat. */
  label: string;
  icon: LucideIcon;
  to: string;
  page: NavPermission;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

/**
 * Menu operasional toko (OWNER / MANAGER / CASHIER / EMPLOYEE).
 *
 * Urutan mengikuti alur kerja harian:
 * ringkasan -> transaksi -> pengelolaan barang -> orang -> administrasi.
 *
 * Label sengaja dibuat pendek dan saling berbeda agar tidak tertukar
 * (mis. "Kelola Stok" vs "Transfer Stok", "Karyawan" vs "Pengguna").
 */
export const MENU_SECTIONS: MenuSection[] = [
  {
    title: "Utama",
    items: [
      { label: "Beranda", icon: LayoutDashboard, to: "/dashboard", page: "dashboard" },
      { label: "Kasir", icon: ShoppingCart, to: "/pos", page: "pos" },
      { label: "Pesanan", icon: ReceiptText, to: "/order", page: "order" },
    ],
  },
  {
    title: "Barang",
    items: [
      { label: "Kategori", icon: Tags, to: "/category", page: "category" },
      { label: "Produk", icon: Package, to: "/product", page: "product" },
      { label: "Diskon", icon: BadgePercent, to: "/discount", page: "discount" },
      { label: "Supplier", icon: Truck, to: "/supplier", page: "supplier" },
      { label: "Kelola Stok", icon: Boxes, to: "/stock", page: "stock" },
      {
        label: "Transfer Stok",
        icon: ArrowRightLeft,
        to: "/stock-transfer",
        page: "stock_transfer",
      },
    ],
  },
  {
    title: "Orang",
    items: [
      { label: "Pelanggan", icon: Users, to: "/customer", page: "customer" },
      { label: "Hutang", icon: HandCoins, to: "/debt", page: "debt" },
      { label: "Keanggotaan", icon: Crown, to: "/membership", page: "membership" },
      { label: "Point", icon: Coins, to: "/point", page: "point" },
      { label: "Karyawan", icon: UserCog, to: "/employee", page: "employee" },
      { label: "Presensi", icon: CalendarCheck, to: "/attendance", page: "attendance" },
      { label: "Tugas", icon: ClipboardList, to: "/tasks", page: "tasks" },
    ],
  },
  {
    title: "Administrasi",
    items: [
      { label: "Toko", icon: Store, to: "/store", page: "store" },
      { label: "Laporan", icon: BarChart3, to: "/report", page: "report" },
      {
        label: "Laporan Owner",
        icon: TrendingUp,
        to: "/owner-report",
        page: "owner_report",
      },
      { label: "Pengeluaran", icon: Wallet, to: "/expense", page: "expense" },
      { label: "Kas & Sesi", icon: Banknote, to: "/cash", page: "cash" },
      { label: "Retur", icon: RotateCcw, to: "/return", page: "return" },
      { label: "Pengguna", icon: User, to: "/user", page: "user" },
      { label: "Pengaduan", icon: LifeBuoy, to: "/complaints", page: "complaints" },
      { label: "WhatsApp", icon: MessageCircle, to: "/whatsapp", page: "whatsapp" },
      {
        label: "Pesan & Siaran",
        icon: Megaphone,
        to: "/whatsapp-messaging",
        page: "whatsapp_messaging",
      },
      { label: "Pengaturan", icon: Settings, to: "/setting", page: "setting" },
    ],
  },
];

/**
 * Menu platform khusus SUPER_ADMIN.
 *
 * SUPER_ADMIN tidak memakai fitur operasional toko (POS, produk, stok, dll.).
 */
export const SUPER_ADMIN_MENU_SECTIONS: MenuSection[] = [
  {
    title: "Platform",
    items: [
      { label: "Beranda", icon: LayoutDashboard, to: "/dashboard", page: "dashboard" },
      { label: "Notifikasi", icon: Bell, to: "/notifications", page: "notifications" },
      { label: "Pendaftar", icon: Users, to: "/registrants", page: "registrants" },
      {
        label: "Toko Terdaftar",
        icon: Store,
        to: "/registered-stores",
        page: "registered_stores",
      },
      {
        label: "Ringkasan Transaksi",
        icon: ReceiptText,
        to: "/transactions",
        page: "transactions",
      },
      {
        label: "Monitoring Sistem",
        icon: Activity,
        to: "/system-monitoring",
        page: "system_monitoring",
      },
      {
        label: "Backup Database",
        icon: Database,
        to: "/database-backups",
        page: "database_backup",
      },
      {
        label: "Pengaduan",
        icon: LifeBuoy,
        to: "/complaints",
        page: "complaints",
      },
    ],
  },
  {
    title: "Langganan",
    items: [
      {
        label: "Pelanggan Berlangganan",
        icon: Crown,
        to: "/subscribers",
        page: "subscribers",
      },
      {
        label: "Paket Langganan",
        icon: Layers,
        to: "/subscription-plans",
        page: "plans",
      },
    ],
  },
];

/** Menu yang boleh dilihat role saat ini (cerminan role_guard backend). */
export function useVisibleMenuSections(): MenuSection[] {
  const { role } = useSession();

  // SUPER_ADMIN memakai menu platform, bukan menu operasional toko.
  const source = isSuperAdmin(role) ? SUPER_ADMIN_MENU_SECTIONS : MENU_SECTIONS;

  return source
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canAccess(role, item.page)),
    }))
    .filter((section) => section.items.length > 0);
}
