import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import { useSendReceiptMutation } from "../../features/whatsapp/whatsappApi";
import type { MessageLog } from "../../types/dto_whatsapp";
import { notify } from "../../utils/notification";

interface Props {
  storeId: number;
  orderId: number;
  orderNumber: string;
  onClose: () => void;
}

/**
 * Kirim struk transaksi lewat WhatsApp.
 *
 * Nomor tujuan opsional: bila dikosongkan backend memakai nomor pelanggan
 * order tersebut. Pengiriman bersifat idempoten; tombol "Kirim Ulang" memakai
 * `force` untuk mengirim walau log terakhir sudah `SENT`.
 */
export default function WhatsAppReceiptDialog({
  storeId,
  orderId,
  orderNumber,
  onClose,
}: Props) {
  const [send, { isLoading }] = useSendReceiptMutation();
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<MessageLog | null>(null);
  const [error, setError] = useState("");

  const submit = async (force: boolean) => {
    setError("");
    try {
      const response = await send({
        storeId,
        transactionId: orderId,
        body: {
          phone_number: phone.trim() ? phone.trim() : undefined,
          force,
        },
      }).unwrap();

      setResult(response.log);
      if (response.log.status === "SENT") {
        notify.success(
          response.log.message_type === "RECEIPT"
            ? "Struk berhasil dikirim via WhatsApp."
            : response.message,
        );
      } else {
        notify.error(
          response.log.error_message ?? "Struk tersimpan tetapi gagal dikirim.",
        );
      }
    } catch (err) {
      setError(
        (err as { data?: { message?: string } })?.data?.message ??
          "Gagal mengirim struk via WhatsApp.",
      );
    }
  };

  const failed = result?.status === "FAILED";
  const sent = result?.status === "SENT";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-800">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
              Kirim Struk via WhatsApp
            </h3>
            <p className="mt-0.5 text-sm text-gray-500">
              Pesanan <span className="font-semibold text-blue-600">#{orderNumber}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="wa-receipt-phone"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Nomor WhatsApp Tujuan
            </label>
            <input
              id="wa-receipt-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Kosongkan untuk memakai nomor pelanggan"
              inputMode="tel"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            <p className="mt-1 text-xs text-gray-400">
              Format bebas, mis. 0812… atau 62812…
            </p>
          </div>

          {sent && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Struk terkirim ke {result?.recipient_phone}.
                {result?.whatsapp_message_id
                  ? ` (ID: ${result.whatsapp_message_id})`
                  : ""}
              </span>
            </div>
          )}

          {failed && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {result?.error_message ?? "Pengiriman gagal."}
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => submit(sent || failed)}
            disabled={isLoading}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {sent || failed ? "Kirim Ulang" : "Kirim Struk"}
          </button>
        </div>
      </div>
    </div>
  );
}
