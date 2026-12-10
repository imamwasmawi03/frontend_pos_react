import { ArrowDownCircle, ArrowUpCircle, RefreshCw } from "lucide-react";
import type { MovementType } from "../../types/dto_stock";

export default function MovementBadge({ type }: { type: MovementType }) {
  if (type === "IN")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
        <ArrowDownCircle className="h-3.5 w-3.5" /> Masuk
      </span>
    );
  if (type === "OUT")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
        <ArrowUpCircle className="h-3.5 w-3.5" /> Keluar
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
      <RefreshCw className="h-3.5 w-3.5" /> Adjust
    </span>
  );
}