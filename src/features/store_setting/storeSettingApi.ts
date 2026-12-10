import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  StoreSetting,
  StoreSettingResponse,
  UpdateStoreSettingDto,
} from "../../types/dto_store_setting";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const storeSettingApi = createApi({
  reducerPath: "storeSettingApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["StoreSetting"],
  keepUnusedDataFor: 600, // pengaturan jarang berubah
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /store-setting?store_id=1
    getStoreSetting: builder.query<StoreSettingResponse, number>({
      query: (storeId) => ({
        url: "store-setting",
        params: { store_id: storeId },
      }),
      providesTags: (_result, _error, storeId) => [{ type: "StoreSetting", id: storeId }],
    }),

    // PUT /store-setting
    updateStoreSetting: builder.mutation<StoreSettingResponse, UpdateStoreSettingDto>({
      query: (body) => ({
        url: "store-setting",
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { store_id }) => [
        { type: "StoreSetting", id: store_id },
      ],
    }),
  }),
});

export const { useGetStoreSettingQuery, useUpdateStoreSettingMutation } = storeSettingApi;

export type { StoreSetting };
