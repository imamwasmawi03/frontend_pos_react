import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateDebtDto,
  CreateDebtPaymentDto,
  DebtDeleteResponse,
  DebtDetailResponse,
  DebtListParams,
  DebtListResponse,
  DebtMutationResponse,
  DebtPaymentListResponse,
  DebtPaymentResponse,
  DebtSummaryResponse,
  RecordDebtPaymentArgs,
  UpdateDebtArgs,
} from "../../types/dto_debt";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const debtApi = createApi({
  reducerPath: "debtApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Debt", "DebtSummary", "DebtPayment"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /debt?page=1&page_size=10&search=a&status=UNPAID&store_id=1
    getDebts: builder.query<DebtListResponse, DebtListParams | void>({
      query: (params) => ({
        url: "debt",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Debt" as const, id })),
              { type: "Debt", id: "LIST" },
            ]
          : [{ type: "Debt", id: "LIST" }],
    }),

    // GET /debt/summary?store_id=1
    getDebtSummary: builder.query<DebtSummaryResponse, number | void>({
      query: (storeId) => ({
        url: "debt/summary",
        params: storeId ? { store_id: storeId } : undefined,
      }),
      providesTags: [{ type: "DebtSummary", id: "SUMMARY" }],
    }),

    // GET /debt/:id (detail + riwayat pembayaran)
    getDebtById: builder.query<DebtDetailResponse, number>({
      query: (id) => `debt/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Debt", id }],
    }),

    // GET /debt/:id/payment
    getDebtPayments: builder.query<
      DebtPaymentListResponse,
      { id: number; page?: number; page_size?: number }
    >({
      query: ({ id, ...params }) => ({
        url: `debt/${id}/payment`,
        params,
      }),
      providesTags: (_result, _error, { id }) => [{ type: "DebtPayment", id }],
    }),

    // POST /debt
    createDebt: builder.mutation<DebtMutationResponse, CreateDebtDto>({
      query: (body) => ({
        url: "debt",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Debt", id: "LIST" },
        { type: "DebtSummary", id: "SUMMARY" },
      ],
    }),

    // PUT /debt/:id (partial: jatuh tempo, rencana cicilan, catatan, status)
    updateDebt: builder.mutation<DebtMutationResponse, UpdateDebtArgs>({
      query: ({ id, data }) => ({
        url: `debt/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Debt", id },
        { type: "Debt", id: "LIST" },
        { type: "DebtSummary", id: "SUMMARY" },
      ],
    }),

    // DELETE /debt/:id
    deleteDebt: builder.mutation<DebtDeleteResponse, number>({
      query: (id) => ({
        url: `debt/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Debt", id },
        { type: "Debt", id: "LIST" },
        { type: "DebtSummary", id: "SUMMARY" },
      ],
    }),

    // POST /debt/:id/payment
    recordDebtPayment: builder.mutation<DebtPaymentResponse, RecordDebtPaymentArgs>({
      query: ({ id, data }: { id: number; data: CreateDebtPaymentDto }) => ({
        url: `debt/${id}/payment`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Debt", id },
        { type: "Debt", id: "LIST" },
        { type: "DebtSummary", id: "SUMMARY" },
        { type: "DebtPayment", id },
      ],
    }),
  }),
});

export const {
  useGetDebtsQuery,
  useGetDebtSummaryQuery,
  useGetDebtByIdQuery,
  useGetDebtPaymentsQuery,
  useCreateDebtMutation,
  useUpdateDebtMutation,
  useDeleteDebtMutation,
  useRecordDebtPaymentMutation,
} = debtApi;
