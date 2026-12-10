export type ConfirmVariant = "danger" | "warning" | "info";

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
}

export interface ConfirmRequest extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type Listener = (request: ConfirmRequest | null) => void;

let current: ConfirmRequest | null = null;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener(current));
}

export function subscribeConfirm(listener: Listener): () => void {
  listeners.add(listener);
  listener(current);

  return () => {
    listeners.delete(listener);
  };
}

/** Tampilkan dialog konfirmasi dan tunggu pilihan pengguna. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    // Permintaan sebelumnya tidak boleh menggantung.
    current?.resolve(false);
    current = { ...options, resolve };
    emit();
  });
}

export function closeConfirm(result: boolean) {
  const request = current;
  current = null;
  emit();
  request?.resolve(result);
}
