import { Link } from "react-router";
import { ArrowLeft, LayoutDashboard, SearchX } from "lucide-react";
import DashboardLayout from "../layout/layout";

export default function NotFound() {
  return (
    <DashboardLayout>
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
        <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-xl shadow-blue-100/60">
          {/* Banner */}
          <div className="relative flex items-center justify-center gap-4 overflow-hidden bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-6 text-white">
            <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
            <div className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-white/10" />

            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
              <SearchX className="h-7 w-7" />
            </div>

            <p className="relative text-5xl font-bold leading-none tracking-tight">404</p>
          </div>

          {/* Body */}
          <div className="px-6 pb-8 pt-6 text-center sm:px-10">
            <h1 className="text-2xl font-bold text-gray-900">Halaman tidak ditemukan</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
              Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Periksa kembali
              alamatnya, atau kembali ke dashboard.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => window.history.back()}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <ArrowLeft className="h-5 w-5" />
                Kembali
              </button>
              <Link
                to="/dashboard"
                className="flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 active:scale-[0.99]"
              >
                <LayoutDashboard className="h-5 w-5" />
                Ke Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}