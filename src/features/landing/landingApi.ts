import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { applyApiKey } from "../../utils/ApiKey";
import type {
  PublicPlansResponse,
  PublicStoresResponse,
} from "../../types/dto_landing";

// API publik untuk halaman landing. Tidak mengirim Authorization karena
// pengunjung belum tentu login; cukup API key seperti endpoint publik lain.
export const landingApi = createApi({
  reducerPath: "landingApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL,
    prepareHeaders: (headers) => applyApiKey(headers),
  }),
  tagTypes: ["Landing"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /public/plans
    getPublicPlans: builder.query<PublicPlansResponse, void>({
      query: () => ({ url: "public/plans" }),
      providesTags: [{ type: "Landing", id: "PLANS" }],
    }),

    // GET /public/stores?limit=4
    getPublicStores: builder.query<PublicStoresResponse, number | void>({
      query: (limit = 4) => ({
        url: "public/stores",
        params: { limit },
      }),
      providesTags: [{ type: "Landing", id: "STORES" }],
    }),
  }),
});

export const { useGetPublicPlansQuery, useGetPublicStoresQuery } = landingApi;
