import { AlertTriangle } from "lucide-react";

export default function StoreWarning({ storeReady }: { storeReady: boolean }) {
  if (storeReady) return null;

  return (
    <div className="px-6 pb-4">
      <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Pilih toko di header terlebih dahulu. Perubahan stok berlaku per toko.</p>
      </div>
    </div>
  );
}