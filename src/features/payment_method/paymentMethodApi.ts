import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  PaymentMethod,
  PaymentMethodListParams,
  PaymentMethodListResponse,
  UpdatePaymentMethodArgs,
  UpdatePaymentMethodResponse,
} from "../../types/dto_payment_method";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const paymentMethodApi = createApi({
  reducerPath: "paymentMethodApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["PaymentMethod"],
  keepUnusedDataFor: 600, // cache 10 menit (data master jarang berubah)
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /payment-method?only_active=true
    getPaymentMethods: builder.query<
      PaymentMethodListResponse,
      PaymentMethodListParams | void
    >({
      query: (params) => ({
        url: "payment-method",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "PaymentMethod" as const, id })),
              { type: "PaymentMethod", id: "LIST" },
            ]
          : [{ type: "PaymentMethod", id: "LIST" }],
    }),

    // PATCH /payment-method/:id?store_id=:store_id  (ubah status aktif per toko)
    updatePaymentMethodActive: builder.mutation<
      UpdatePaymentMethodResponse,
      UpdatePaymentMethodArgs
    >({
      query: ({ id, store_id, is_active }) => ({
        url: `payment-method/${id}`,
        method: "PATCH",
        params: { store_id },
        body: { is_active },
      }),
      // Daftar & kartu metode ikut disegarkan (POS dan Settings).
      invalidatesTags: (_result, _error, { id }) => [
        { type: "PaymentMethod", id },
        { type: "PaymentMethod", id: "LIST" },
      ],
    }),
  }),
});

export const { useGetPaymentMethodsQuery, useUpdatePaymentMethodActiveMutation } =
  paymentMethodApi;

// Tetap diekspor untuk kebutuhan tipe lain.
export type { PaymentMethod };