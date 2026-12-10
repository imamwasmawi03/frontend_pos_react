import {
  Menu,
  Store,
  MapPin,
  ChevronDown,
  Check,
  Loader2,
  // Search,
  UserCircle2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router";
import type { Store as StoreData } from "../../types/dto_store";
import { useHeader } from "../../hooks/header_hook";
import { useSession } from "../../context/SessionContext";
import MobileMenu from "./mobile_menu";
import NotificationCenter from "../../components/notification/NotificationCenter";

const STORE_PICKED_KEY = "store_picked";

const hasPickedStore = () => {
  try {
    return sessionStorage.getItem(STORE_PICKED_KEY) === "1";
  } catch {
    return false;
  }
};

const markStorePicked = () => {
  try {
    sessionStorage.setItem(STORE_PICKED_KEY, "1");
  } catch {
    /* abaikan */
  }
};

export default function Header() {
  // Modal hanya terbuka otomatis kalau belum pernah memilih di sesi login ini
  const [showStore, setShowStore] = useState(() => !hasPickedStore());
  const { isSuperAdmin } = useSession();
  const [showMenu, setShowMenu] = useState(false);
  const closeMenu = useCallback(() => setShowMenu(false), []);
  const { pathname } = useLocation();
  // POS punya layout sendiri tanpa sidebar, jadi tombol menu tetap ditampilkan
  // di desktop dan diletakkan di sebelah tombol toko.
  const isPos = pathname.startsWith("/pos");
  const {
    stores,
    storeId,
    label,
    userName,
    userRole,
    isLoading,
    isError,
    refetch,
    choose,
  } = useHeader();

  const closeStore = () => {
    markStorePicked();
    setShowStore(false);
  };

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!showStore) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeStore();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showStore]);

  const handleChoose = (id: StoreData["id"]) => {
    choose(id);
    closeStore();
  };

  const optionClass = (active: boolean) =>
    active
      ? "flex w-full items-center gap-3 rounded-2xl border-2 border-blue-600 bg-blue-50 p-3 text-left"
      : "flex w-full items-center gap-3 rounded-2xl border-2 border-gray-200 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40";

  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 bg-blue-600 px-4 py-3 shadow-md sm:gap-4 sm:px-6">
      <button
        type="button"
        aria-label={showMenu ? "Tutup menu" : "Buka menu"}
        aria-expanded={showMenu}
        aria-controls="mobile-menu"
        onClick={() => setShowMenu((value) => !value)}
        className={
          isPos
            ? "hidden"
            : "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white transition hover:bg-blue-500 lg:hidden"
        }
      >
        {showMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-blue-600">
          <Store className="h-5 w-5" />
        </div>
        <span className="hidden text-lg font-semibold text-white sm:block">Kasirin POS</span>
      </div>

      {/* Tombol pembuka modal pilih toko — tidak relevan untuk SUPER_ADMIN */}
      {!isSuperAdmin && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={showStore}
          onClick={() => setShowStore(true)}
          className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-blue-500 px-3 text-sm font-medium text-white transition hover:bg-blue-400"
        >
          <MapPin className="h-4 w-4" />
          <span className="hidden max-w-[140px] truncate sm:block">{label}</span>
          <ChevronDown className="h-4 w-4" />
        </button>
      )}

      {/* Menu khusus POS: tetap tampil di desktop, di sebelah tombol toko. */}
      {isPos && (
        <button
          type="button"
          aria-label={showMenu ? "Tutup menu" : "Buka menu"}
          aria-expanded={showMenu}
          aria-controls="mobile-menu"
          onClick={() => setShowMenu((value) => !value)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white transition hover:bg-blue-500"
        >
          {showMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      )}

      {/* <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-600" />
        <input
          type="text"
          placeholder="Cari toko, order, atau produk..."
          className="w-full rounded-lg bg-white py-2.5 pl-12 pr-4 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
      </div> */}

      {/* Printer Bluetooth dipindah ke Pengaturan > Printer */}

      <div className="ml-auto">
        <NotificationCenter />
      </div>

      <div className="hidden items-center gap-3 sm:flex">
        <div className="text-right leading-tight text-white">
          <p className="max-w-[160px] truncate text-sm font-semibold">{userName}</p>
          <p className="text-xs text-blue-100">{userRole}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-blue-600">
          <UserCircle2 className="h-7 w-7" />
        </div>
      </div>

      <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-blue-600">
        <span className="text-[9px] font-semibold uppercase leading-none">
          {new Date().toLocaleDateString("id-ID", { month: "short" })}
        </span>
        <span className="text-base font-bold leading-none">{new Date().getDate()}</span>
      </div>

      {/* Modal Pilih Toko (hanya untuk role toko) */}
      {!isSuperAdmin && showStore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
          onClick={() => setShowStore(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-modal-title"
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="flex items-start justify-between px-6 pb-4 pt-6">
              <div>
                <h3 id="store-modal-title" className="text-xl font-semibold text-gray-800">
                  Pilih Toko
                </h3>
                <p className="mt-0.5 text-sm text-gray-500">
                  Transaksi akan dicatat di toko yang dipilih
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setShowStore(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Daftar toko */}
            <ul className="space-y-2.5 px-6 pb-6">
              {isLoading && (
                <li className="flex items-center justify-center gap-2 py-4 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  Memuat toko...
                </li>
              )}

              {isError && !isLoading && (
                <li className="py-4 text-center text-sm text-gray-500">
                  Gagal memuat toko.{" "}
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Coba lagi
                  </button>
                </li>
              )}

              {!isLoading && !isError && stores.length === 0 && (
                <li className="py-4 text-center text-sm text-gray-500">Belum ada toko.</li>
              )}

              {stores.map((s: StoreData) => {
                const active = s.id === storeId;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => handleChoose(s.id)}
                      className={optionClass(active)}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                        <Store className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-semibold text-gray-800">
                          {s.name_store}
                        </p>
                        {s.addres_store && (
                          <p className="flex items-center gap-1 text-xs text-gray-400">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{s.addres_store}</span>
                          </p>
                        )}
                      </div>

                      {active && (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <MobileMenu open={showMenu} onClose={closeMenu} />
    </header>
  );
}