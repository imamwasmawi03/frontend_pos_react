import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ReportParams,
  ReportResponse,
  ReportTransactionsParams,
  ReportTransactionsResponse,
} from "../../types/dto_report";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const reportApi = createApi({
  reducerPath: "reportApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Report"],
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /report?store_id=1&start_date=2026-11-01&end_date=2026-11-30
    getReport: builder.query<ReportResponse, ReportParams | void>({
      query: (params) => ({
        url: "report",
        params: normalizeRange(params),
      }),
      providesTags: [{ type: "Report", id: "SUMMARY" }],
    }),

    // GET /report/transactions?search=ORD&payment_method_id=CASH&page=1&page_size=8
    getReportTransactions: builder.query<
      ReportTransactionsResponse,
      ReportTransactionsParams | void
    >({
      query: (params) => ({
        url: "report/transactions",
        params: params
          ? {
              ...normalizeRange(params),
              search: params.search || undefined,
              payment_method_id: params.payment_method_id || undefined,
              page: params.page ?? undefined,
              page_size: params.page_size ?? undefined,
            }
          : undefined,
      }),
      providesTags: (_result, _error, params) => [
        { type: "Report", id: `TX-${JSON.stringify(params ?? {})}` },
      ],
    }),
  }),
});

// Buang nilai kosong agar backend memakai default; start & end harus berpasangan.
function normalizeRange(params?: ReportParams | void) {
  if (!params) return undefined;
  const { store_id, start_date, end_date, days } = params;
  return {
    store_id: store_id ?? undefined,
    start_date: start_date || undefined,
    end_date: end_date || undefined,
    days: days ?? undefined,
  };
}

export const { useGetReportQuery, useGetReportTransactionsQuery } = reportApi;