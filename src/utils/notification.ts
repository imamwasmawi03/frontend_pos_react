import { NotificationManager } from "react-light-notifications";

type NotifyOptions = {
  title?: string;
  timeOut?: number;
  showCloseButton?: boolean;
};

type NotifyType = "success" | "error" | "info" | "warning";

const DEFAULT_TITLE: Record<NotifyType, string> = {
  success: "Berhasil",
  error: "Gagal",
  info: "Informasi",
  warning: "Peringatan",
};

const show = (
  type: NotifyType,
  message: string,
  options: NotifyOptions = {},
) => {
  const payload: {
    title: string;
    message: string;
    timeOut?: number;
    showCloseButton?: boolean;
  } = {
    title: options.title ?? DEFAULT_TITLE[type],
    message,
  };

  // Hanya kirim field yang diisi agar default library tetap dipakai.
  if (options.timeOut !== undefined) payload.timeOut = options.timeOut;
  if (options.showCloseButton !== undefined) {
    payload.showCloseButton = options.showCloseButton;
  }

  NotificationManager[type](payload);
};

/**
 * Pembungkus `react-light-notifications` agar seluruh aplikasi memakai
 * judul dan durasi yang konsisten.
 */
export const notify = {
  success: (message: string, options?: NotifyOptions) =>
    show("success", message, options),
  error: (message: string, options?: NotifyOptions) =>
    show("error", message, { timeOut: 6000, ...options }),
  info: (message: string, options?: NotifyOptions) =>
    show("info", message, options),
  warning: (message: string, options?: NotifyOptions) =>
    show("warning", message, options),
};
