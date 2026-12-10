import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Notice } from "../../hooks/stock_hook";

export default function NoticeBanner({ notice }: { notice: Notice | null }) {
  if (!notice) return null;

  const success = notice.type === "success";

  return (
    <div className="px-6 pb-4">
      <div
        role="status"
        className={
          success
            ? "flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700"
            : "flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        }
      >
        {success ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <p>{notice.text}</p>
      </div>
    </div>
  );
}