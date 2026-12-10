import { useEffect } from "react";
import { NavLink } from "react-router";
import { ArrowUpRight, X } from "lucide-react";
import LogoutButton from "../../components/auth/Logoutbutton";
import { useSession } from "../../context/SessionContext";
import { canAccess } from "../../utils/roles";
import { useVisibleMenuSections } from "./menu";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Menu navigasi popup.
 *
 * Di halaman biasa hanya dipakai pada mobile. Di halaman POS tombol menu tetap
 * ditampilkan di desktop (tanpa sidebar), sehingga popup ini juga dipakai di
 * layar lebar.
 */
export default function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { role } = useSession();
  const visibleSections = useVisibleMenuSections();
  const canSubscribe = canAccess(role, "subscribe");

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi"
    >
      {/* Latar gelap; klik untuk menutup */}
      <button
        type="button"
        aria-label="Tutup menu"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-gray-900/50 backdrop-blur-sm"
      />

      {/* Panel menu */}
      <div
        id="mobile-menu"
        className="mobile-menu-panel absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[26rem] sm:rounded-3xl"
      >
        <div className="flex items-start justify-between border-b border-gray-100 px-5 pb-4 pt-3">
          <div>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-200" />
            <h2 className="text-lg font-semibold text-gray-800">Menu</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Pilih halaman yang ingin dibuka
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {visibleSections.map((section) => (
            <div key={section.title} className="mb-5 last:mb-1">
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                {section.title}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {section.items.map(({ label, icon: Icon, to }) => (
                  <NavLink
                    key={label}
                    to={to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      isActive
                        ? "flex items-center gap-2.5 rounded-2xl bg-blue-600 px-3 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200"
                        : "flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-gray-50 px-3 py-3 text-sm font-medium text-gray-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3 border-t border-gray-100 bg-gray-50/70 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          {canSubscribe && (
            <NavLink
              to="/subscribe"
              onClick={onClose}
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200"
            >
              <span>Kembangkan bisnis & tambah cabang</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </NavLink>
          )}
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}
