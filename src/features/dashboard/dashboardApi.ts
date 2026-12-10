import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  DashboardParams,
  SalesTrendResponse,
  StorePerformanceResponse,
  SummaryResponse,
} from "../../types/dto_dashboard";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const dashboardApi = createApi({
  reducerPath: "dashboardApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Dashboard"],
  keepUnusedDataFor: 60, // data dashboard cukup di-cache 1 menit
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /dashboard/summary?store_id=1&start_date=2026-01-01&end_date=2026-01-31
    getDashboardSummary: builder.query<SummaryResponse, DashboardParams | void>({
      query: (params) => ({
        url: "dashboard/summary",
        params: normalizeParams(params),
      }),
      providesTags: [{ type: "Dashboard", id: "SUMMARY" }],
    }),

    // GET /dashboard/store-performance
    getStorePerformance: builder.query<StorePerformanceResponse, DashboardParams | void>({
      query: (params) => ({
        url: "dashboard/store-performance",
        params: normalizeParams(params),
      }),
      providesTags: [{ type: "Dashboard", id: "PERFORMANCE" }],
    }),

    // GET /dashboard/sales-trend
    getSalesTrend: builder.query<SalesTrendResponse, DashboardParams | void>({
      query: (params) => ({
        url: "dashboard/sales-trend",
        params: normalizeParams(params),
      }),
      providesTags: [{ type: "Dashboard", id: "TREND" }],
    }),
  }),
});

// Buang nilai kosong agar backend menerima "semua toko" / "semua tanggal".
function normalizeParams(params: DashboardParams | void) {
  if (!params) return undefined;
  const { store_id, start_date, end_date } = params;
  return {
    store_id: store_id ?? undefined,
    // start & end harus dikirim berpasangan (backend memvalidasi)
    start_date: start_date || undefined,
    end_date: end_date || undefined,
  };
}

export const {
  useGetDashboardSummaryQuery,
  useGetStorePerformanceQuery,
  useGetSalesTrendQuery,
} = dashboardApi;