import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  InventoryValuationParams,
  InventoryValuationResponse,
  OwnerReportParams,
  OwnerReportResponse,
} from "../../types/dto_owner_report";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
// Endpoint khusus OWNER: laporan konsolidasi seluruh toko.
export const ownerReportApi = createApi({
  reducerPath: "ownerReportApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["OwnerReport"],
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /owner-report?store_id=1&start_date=2026-11-01&end_date=2026-11-30
    getOwnerReport: builder.query<OwnerReportResponse, OwnerReportParams | void>({
      query: (params) => ({
        url: "owner-report",
        params: params ?? undefined,
      }),
      providesTags: (_result, _error, params) => [
        { type: "OwnerReport", id: `REPORT-${JSON.stringify(params ?? {})}` },
      ],
    }),

    // GET /owner-report/inventory-valuation?store_id=1
    getInventoryValuation: builder.query<
      InventoryValuationResponse,
      InventoryValuationParams | void
    >({
      query: (params) => ({
        url: "owner-report/inventory-valuation",
        params: params ?? undefined,
      }),
      providesTags: (_result, _error, params) => [
        { type: "OwnerReport", id: `INVENTORY-${JSON.stringify(params ?? {})}` },
      ],
    }),
  }),
});

export const { useGetOwnerReportQuery, useGetInventoryValuationQuery } = ownerReportApi;
