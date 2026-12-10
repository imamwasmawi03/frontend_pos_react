import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ApproveReturnDto,
  AuditLogListParams,
  AuditLogListResponse,
  CreateReturnDto,
  InvoiceLookupResponse,
  RejectReturnDto,
  ReturnListParams,
  ReturnListResponse,
  ReturnResponse,
} from "../../types/dto_return";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// Return & Refund: retur penjualan per invoice + persetujuan manager.
export const returnApi = createApi({
  reducerPath: "returnApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["SalesReturn", "AuditLog", "InvoiceLookup"],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /returns/invoice/:invoice_number
    lookupInvoice: builder.query<InvoiceLookupResponse, string>({
      query: (invoiceNumber) =>
        `returns/invoice/${encodeURIComponent(invoiceNumber)}`,
      providesTags: (_result, _error, invoiceNumber) => [
        { type: "InvoiceLookup", id: invoiceNumber },
      ],
    }),

    // GET /returns
    getReturns: builder.query<ReturnListResponse, ReturnListParams | void>({
      query: (params) => ({
        url: "returns",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "SalesReturn" as const,
                id,
              })),
              { type: "SalesReturn", id: "LIST" },
            ]
          : [{ type: "SalesReturn", id: "LIST" }],
    }),

    // GET /returns/:id
    getReturn: builder.query<ReturnResponse, number>({
      query: (id) => `returns/${id}`,
      providesTags: (_result, _error, id) => [{ type: "SalesReturn", id }],
    }),

    // POST /returns
    createReturn: builder.mutation<ReturnResponse, CreateReturnDto>({
      query: (body) => ({
        url: "returns",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "SalesReturn", id: "LIST" },
        { type: "AuditLog", id: "LIST" },
      ],
    }),

    // POST /returns/:id/approve  (manager)
    approveReturn: builder.mutation<
      ReturnResponse,
      { id: number; data: ApproveReturnDto }
    >({
      query: ({ id, data }) => ({
        url: `returns/${id}/approve`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "SalesReturn", id },
        { type: "SalesReturn", id: "LIST" },
        { type: "AuditLog", id: "LIST" },
      ],
    }),

    // POST /returns/:id/reject  (manager)
    rejectReturn: builder.mutation<
      ReturnResponse,
      { id: number; data: RejectReturnDto }
    >({
      query: ({ id, data }) => ({
        url: `returns/${id}/reject`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "SalesReturn", id },
        { type: "SalesReturn", id: "LIST" },
        { type: "AuditLog", id: "LIST" },
      ],
    }),

    // GET /audit-logs  (owner / manager)
    getAuditLogs: builder.query<AuditLogListResponse, AuditLogListParams | void>({
      query: (params) => ({
        url: "audit-logs",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "AuditLog", id: "LIST" }],
    }),
  }),
});

export const {
  useLookupInvoiceQuery,
  useLazyLookupInvoiceQuery,
  useGetReturnsQuery,
  useGetReturnQuery,
  useCreateReturnMutation,
  useApproveReturnMutation,
  useRejectReturnMutation,
  useGetAuditLogsQuery,
} = returnApi;
