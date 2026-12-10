import { useEffect, useState } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";

import {
  closeConfirm,
  subscribeConfirm,
  type ConfirmRequest,
} from "../../utils/confirm";

const ICONS = {
  danger: ShieldAlert,
  warning: AlertTriangle,
  info: Info,
} as const;

const ICON_STYLES = {
  danger: "bg-red-50 text-red-600",
  warning: "bg-amber-50 text-amber-600",
  info: "bg-blue-50 text-blue-600",
} as const;

const CONFIRM_STYLES = {
  danger: "bg-red-600 hover:bg-red-700",
  warning: "bg-amber-500 hover:bg-amber-600",
  info: "bg-blue-600 hover:bg-blue-700",
} as const;

export function ConfirmHost() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);

  useEffect(() => subscribeConfirm(setRequest), []);

  useEffect(() => {
    if (!request) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeConfirm(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [request]);

  if (!request) return null;

  const variant = request.variant ?? "danger";
  const Icon = ICONS[variant];

  return (
    <div
      className="fixed inset-0 z-[1000000] flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={() => closeConfirm(false)}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ICON_STYLES[variant]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3
              id="confirm-title"
              className="text-base font-semibold text-gray-900"
            >
              {request.title ?? "Konfirmasi"}
            </h3>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-500">
              {request.message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => closeConfirm(false)}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            {request.cancelText ?? "Batal"}
          </button>
          <button
            type="button"
            onClick={() => closeConfirm(true)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition ${CONFIRM_STYLES[variant]}`}
          >
            {request.confirmText ?? "Lanjutkan"}
          </button>
        </div>
      </div>
    </div>
  );
}
