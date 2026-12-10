import { NavLink } from "react-router";
import { Plus } from "lucide-react";
import LogoutButton from "../../components/auth/Logoutbutton";
import { useSession } from "../../context/SessionContext";
import { canAccess } from "../../utils/roles";
import { useVisibleMenuSections } from "./menu";

export default function Sidebar() {
  const { role } = useSession();
  const visibleSections = useVisibleMenuSections();
  const canSubscribe = canAccess(role, "subscribe");

  return (
    <aside className="hidden h-fit w-64 shrink-0 flex-col rounded-3xl bg-white shadow-xl shadow-blue-100/60 lg:sticky lg:top-24 lg:flex">
      <nav className="space-y-4 p-4">
        {visibleSections.map((section) => (
          <div key={section.title}>
            <p className="px-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map(({ label, icon: Icon, to }) => (
                <NavLink
                  key={label}
                  to={to}
                  className={({ isActive }) =>
                    isActive
                      ? "flex items-center gap-3 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200"
                      : "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Promo card */}
      {canSubscribe && (
        <div className="relative mx-4 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 p-5 text-white shadow-lg shadow-blue-200">
          <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-10 right-8 h-20 w-20 rounded-full bg-white/10" />
          <p className="relative text-sm font-semibold">Kembangkan bisnis</p>
          <p className="relative mt-1 text-xs text-blue-100">
            Tambah cabang baru dan kelola semuanya dari satu dasbor.
          </p>
          <NavLink to={'/subscribe'} className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50">
            <Plus className="h-4 w-4" />
            Langganan
          </NavLink>
        </div>
      )}

      <div className="p-4">
        <LogoutButton />
      </div>
    </aside>
  );
}