import type { StockTransferStatus } from "../../types/dto_stock_transfer";
import { STATUS_LABEL } from "../../hooks/stock_transfer_hook";

const STYLES: Record<StockTransferStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  IN_TRANSIT: "bg-blue-50 text-blue-700 ring-blue-200",
  RECEIVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-gray-100 text-gray-600 ring-gray-200",
};

export default function StatusBadge({
  status,
}: {
  status: StockTransferStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STYLES[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}