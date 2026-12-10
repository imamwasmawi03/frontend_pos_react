import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Crown, X } from "lucide-react";

export function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
      <AlertCircle className="h-3.5 w-3.5" />
      Nonaktif
    </span>
  );
}

export function TierBadge({ name }: { name: string | null }) {
  if (!name) return <span className="text-xs text-gray-400">-</span>;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">
      <Crown className="h-3.5 w-3.5" />
      {name}
    </span>
  );
}

export function Modal({
  title,
  subtitle,
  icon,
  onClose,
  children,
  width = "max-w-lg",
}: {
  title: string;
  subtitle: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-3xl bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
              {icon ?? <Crown className="h-6 w-6" />}
            </div>
            <div>
              <h3 className="text-xl font-semibold leading-tight text-gray-800">{title}</h3>
              <p className="text-sm text-gray-500">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
