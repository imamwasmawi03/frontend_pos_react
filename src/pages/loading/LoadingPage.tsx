import { Loader2 } from "lucide-react";

export default function LoadingPage({ message = "Memuat sesi" }: { message?: string }) {
  return (
    <div
      role="status"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gray-100"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white shadow-xl shadow-blue-100">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" strokeWidth={1.75} />
      </div>
      <p className="mt-5 text-base font-semibold text-gray-800">{message}</p>
      <p className="mt-1 animate-pulse text-sm text-gray-400">Mohon tunggu sebentar...</p>
    </div>
  );
}