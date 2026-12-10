import { X } from "lucide-react";

export default function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
        <X className="h-8 w-8" />
      </div>
      <p className="mt-4 font-semibold text-gray-800">Gagal memuat data</p>
      <p className="text-sm text-gray-500">Periksa koneksi atau coba lagi.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
      >
        Coba Lagi
      </button>
    </div>
  );
}