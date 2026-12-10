import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import {
  complaintPriorityLabel,
  complaintStatusLabel,
} from "../../utils/complaint";

const STATUS_CLASS: Record<string, string> = {
  OPEN: "bg-blue-50 text-blue-700 ring-blue-100",
  IN_PROGRESS: "bg-amber-50 text-amber-700 ring-amber-100",
  RESOLVED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  CLOSED: "bg-gray-100 text-gray-600 ring-gray-200",
};

export function ComplaintStatusBadge({ status }: { status: string }) {
  const Icon =
    status === "RESOLVED"
      ? CheckCircle2
      : status === "CLOSED"
        ? XCircle
        : status === "IN_PROGRESS"
          ? Clock
          : AlertTriangle;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        STATUS_CLASS[status] ?? STATUS_CLASS.CLOSED
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {complaintStatusLabel(status)}
    </span>
  );
}

const PRIORITY_CLASS: Record<string, string> = {
  LOW: "bg-gray-100 text-gray-600 ring-gray-200",
  MEDIUM: "bg-sky-50 text-sky-700 ring-sky-100",
  HIGH: "bg-red-50 text-red-700 ring-red-100",
};

export function ComplaintPriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
        PRIORITY_CLASS[priority] ?? PRIORITY_CLASS.MEDIUM
      }`}
    >
      {complaintPriorityLabel(priority)}
    </span>
  );
}
