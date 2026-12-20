import { LogOut } from "lucide-react";
import { useLogoutMutation } from "../../features/auth/authApi";
import { useSession } from "../../context/SessionContext";

export default function LogoutButton() {
  const [logout, { isLoading }] = useLogoutMutation();
  const { clearSession } = useSession();
 
  async function handleLogout() {
    try {
      await logout().unwrap();
    } catch (error) {
      console.error("Logout di server gagal:", error);
    } finally {
      // Selalu bersihkan data di browser, berhasil maupun gagal
      clearSession();
      try {
        localStorage.clear();
        sessionStorage.clear(); // termasuk "store_picked"
      } catch {
        /* abaikan */
      }
      // Muat ulang penuh supaya state Redux, cache API, dan context ikut kosong
      window.location.replace("/signin");
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoading}
      className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" />
      {isLoading ? "Keluar..." : "Keluar"}
    </button>
  );
}