import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ActiveSessionParams,
  ActiveSessionResponse,
  CashRegisterListResponse,
  CashReportParams,
  CashReportResponse,
  CashSessionListParams,
  CashSessionListResponse,
  CashSessionReportResponse,
  CashSessionResponse,
  CashTransactionListParams,
  CashTransactionListResponse,
  CashTransactionResponse,
  CloseCashSessionDto,
  CreateCashTransactionDto,
  OpenCashSessionDto,
} from "../../types/dto_cash";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// Cash Management per toko: register, sesi kas, transaksi, dan laporan.
export const cashApi = createApi({
  reducerPath: "cashApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["CashRegister", "CashSession", "CashTransaction", "CashReport"],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /cash-register
    getCashRegisters: builder.query<CashRegisterListResponse, void>({
      query: () => "cash-register",
      providesTags: [{ type: "CashRegister", id: "LIST" }],
    }),

    // GET /cash-session
    getCashSessions: builder.query<
      CashSessionListResponse,
      CashSessionListParams | void
    >({
      query: (params) => ({
        url: "cash-session",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "CashSession" as const,
                id,
              })),
              { type: "CashSession", id: "LIST" },
            ]
          : [{ type: "CashSession", id: "LIST" }],
    }),

    // GET /cash-session/active?store_id=1
    getActiveCashSession: builder.query<
      ActiveSessionResponse,
      ActiveSessionParams
    >({
      query: (params) => ({
        url: "cash-session/active",
        params,
      }),
      providesTags: [{ type: "CashSession", id: "ACTIVE" }],
    }),

    // GET /cash-session/:id
    getCashSession: builder.query<CashSessionResponse, number>({
      query: (id) => `cash-session/${id}`,
      providesTags: (_result, _error, id) => [{ type: "CashSession", id }],
    }),

    // POST /cash-session/open
    openCashSession: builder.mutation<CashSessionResponse, OpenCashSessionDto>({
      query: (body) => ({
        url: "cash-session/open",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "CashSession", id: "LIST" },
        { type: "CashSession", id: "ACTIVE" },
        { type: "CashReport", id: "LIST" },
      ],
    }),

    // POST /cash-session/:id/close
    closeCashSession: builder.mutation<
      CashSessionResponse,
      { id: number; data: CloseCashSessionDto }
    >({
      query: ({ id, data }) => ({
        url: `cash-session/${id}/close`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "CashSession", id },
        { type: "CashSession", id: "LIST" },
        { type: "CashSession", id: "ACTIVE" },
        { type: "CashReport", id: "LIST" },
      ],
    }),

    // GET /cash-session/:id/report
    getCashSessionReport: builder.query<CashSessionReportResponse, number>({
      query: (id) => `cash-session/${id}/report`,
      providesTags: (_result, _error, id) => [
        { type: "CashReport", id },
        { type: "CashReport", id: "LIST" },
      ],
    }),

    // GET /cash-transaction
    getCashTransactions: builder.query<
      CashTransactionListResponse,
      CashTransactionListParams | void
    >({
      query: (params) => ({
        url: "cash-transaction",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "CashTransaction" as const,
                id,
              })),
              { type: "CashTransaction", id: "LIST" },
            ]
          : [{ type: "CashTransaction", id: "LIST" }],
    }),

    // POST /cash-transaction
    createCashTransaction: builder.mutation<
      CashTransactionResponse,
      CreateCashTransactionDto
    >({
      query: (body) => ({
        url: "cash-transaction",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "CashTransaction", id: "LIST" },
        { type: "CashSession", id: "LIST" },
        { type: "CashSession", id: "ACTIVE" },
        { type: "CashReport", id: "LIST" },
      ],
    }),

    // GET /cash-report?store_id=1&start_date=...&end_date=...
    getCashReport: builder.query<CashReportResponse, CashReportParams | void>({
      query: (params) => ({
        url: "cash-report",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "CashReport", id: "LIST" }],
    }),
  }),
});

export const {
  useGetCashRegistersQuery,
  useGetCashSessionsQuery,
  useGetActiveCashSessionQuery,
  useGetCashSessionQuery,
  useOpenCashSessionMutation,
  useCloseCashSessionMutation,
  useGetCashSessionReportQuery,
  useGetCashTransactionsQuery,
  useCreateCashTransactionMutation,
  useGetCashReportQuery,
} = cashApi;

export type {
  CashSession,
  CashTransaction,
  CashSessionReport,
} from "../../types/dto_cash";
