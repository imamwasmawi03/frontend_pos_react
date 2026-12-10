import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  StoreQris,
  StoreQrisMessageResponse,
  StoreQrisQrResponse,
  StoreQrisResponse,
  UpdateStoreQrisDto,
} from "../../types/dto_store_qris";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const storeQrisApi = createApi({
  reducerPath: "storeQrisApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["StoreQris"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /store-qris?store_id=1
    getStoreQris: builder.query<StoreQrisResponse, number>({
      query: (storeId) => ({
        url: "store-qris",
        params: { store_id: storeId },
      }),
      providesTags: (_result, _error, storeId) => [
        { type: "StoreQris", id: storeId },
        { type: "StoreQris", id: "LIST" },
      ],
    }),

    // GET /store-qris/qr?store_id=1&amount=15000 (QRIS kasir)
    getStoreQrisQr: builder.query<
      StoreQrisQrResponse,
      { store_id: number; amount: number }
    >({
      query: ({ store_id, amount }) => ({
        url: "store-qris/qr",
        params: { store_id, amount },
      }),
    }),

    // POST /store-qris (multipart: store_id + image)
    uploadStoreQris: builder.mutation<StoreQrisResponse, FormData>({
      query: (body) => ({
        url: "store-qris",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "StoreQris", id: "LIST" }],
    }),

    // PUT /store-qris
    updateStoreQris: builder.mutation<StoreQrisResponse, UpdateStoreQrisDto>({
      query: (body) => ({
        url: "store-qris",
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { store_id }) => [
        { type: "StoreQris", id: store_id },
        { type: "StoreQris", id: "LIST" },
      ],
    }),

    // DELETE /store-qris?store_id=1
    deleteStoreQris: builder.mutation<StoreQrisMessageResponse, number>({
      query: (storeId) => ({
        url: "store-qris",
        method: "DELETE",
        params: { store_id: storeId },
      }),
      invalidatesTags: [{ type: "StoreQris", id: "LIST" }],
    }),
  }),
});

export const {
  useGetStoreQrisQuery,
  useLazyGetStoreQrisQrQuery,
  useUploadStoreQrisMutation,
  useUpdateStoreQrisMutation,
  useDeleteStoreQrisMutation,
} = storeQrisApi;

export type { StoreQris };
