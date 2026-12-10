import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateStoreDto,
  DeleteStoreResponse,
  StoreListParams,
  StoreListResponse,
  StoreResponse,
  UpdateStoreArgs,
} from "../../types/dto_store";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const storeApi = createApi({
  reducerPath: "storeApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Store"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /store?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getStores: builder.query<StoreListResponse, StoreListParams | void>({
      query: (params) => ({
        url: "store",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Store" as const, id })),
              { type: "Store", id: "LIST" },
            ]
          : [{ type: "Store", id: "LIST" }],
    }),
    getHeaderStores: builder.query<StoreListResponse, StoreListParams | void>({
      query: (params) => ({
        url: "store",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Store" as const, id })),
              { type: "Store", id: "LIST" },
            ]
          : [{ type: "Store", id: "LIST" }],
    }),

    // GET /store/:id
    getStoreById: builder.query<StoreResponse, number>({
      query: (id) => `store/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Store", id }],
    }),

    // POST /store
    createStore: builder.mutation<StoreResponse, CreateStoreDto>({
      query: (body) => ({
        url: "store",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Store", id: "LIST" }],
    }),

    // PUT /store/:id
    updateStore: builder.mutation<StoreResponse, UpdateStoreArgs>({
      query: ({ id, data }) => ({
        url: `store/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Store", id },
        { type: "Store", id: "LIST" },
      ],
    }),

    // DELETE /store/:id
    deleteStore: builder.mutation<DeleteStoreResponse, number>({
      query: (id) => ({
        url: `store/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Store", id },
        { type: "Store", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetHeaderStoresQuery,
  useGetStoresQuery,
  useGetStoreByIdQuery,
  useCreateStoreMutation,
  useUpdateStoreMutation,
  useDeleteStoreMutation,
} = storeApi;