import { useCallback, useState } from "react";
import { useCheckoutMutation } from "../features/checkout/checkoutApi";
import {
  buildCheckoutDto,
  getCheckoutErrorMessage,
  toPaymentMethodId,
  type CheckoutDetail,
  type CheckoutInput,
  type CheckoutRawResponse,
} from "../types/dto_checkout";

export function useCheckout() {
  const [trigger, { isLoading, error, reset: resetMutation }] = useCheckoutMutation();
  const [result, setResult] = useState<CheckoutDetail | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = useCallback(
    async (input: CheckoutInput): Promise<CheckoutDetail | null> => {
      setLocalError(null);

      if (input.total <= 0) {
        setLocalError("Pesanan masih kosong.");
        return null;
      }
      if (input.createDebt) {
        if (!input.customerId) {
          setLocalError("Pilih pelanggan terlebih dahulu untuk mencatat hutang.");
          return null;
        }
        const downPayment = input.debtDownPayment ?? input.paidAmount ?? 0;
        if (downPayment < 0 || downPayment > input.total) {
          setLocalError("DP tidak boleh negatif atau melebihi total tagihan.");
          return null;
        }
      } else if (
        toPaymentMethodId(input.payMethodLabel) === "CASH" &&
        input.paidAmount < input.total
      ) {
        setLocalError("Jumlah dibayar kurang dari total tagihan.");
        return null;
      }

      const dto = buildCheckoutDto(input);
      console.log("[checkout] request:", dto);

      try {
        const raw = (await trigger(dto).unwrap()) as CheckoutRawResponse | null;
        console.log("[checkout] response:", raw);

        if (!raw || typeof raw !== "object") {
          setLocalError("Server mengembalikan response kosong.");
          return null;
        }

        const detail = "data" in raw ? raw.data : raw;
        if (!detail || !("order" in detail)) {
          setLocalError("Format response checkout tidak dikenali.");
          return null;
        }

        setResult(detail);
        return detail;
      } catch (e) {
        console.error("[checkout] error:", e);
        return null; // pesan diambil dari `error` RTK Query
      }
    },
    [trigger],
  );

  const reset = useCallback(() => {
    setResult(null);
    setLocalError(null);
    resetMutation();
  }, [resetMutation]);

  return {
    submit,
    reset,
    result,
    isSubmitting: isLoading,
    errorMessage: localError ?? getCheckoutErrorMessage(error),
  };
}