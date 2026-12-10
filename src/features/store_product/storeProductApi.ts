import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  AssignStoreProductDto,
  BulkAssignResponse,
  BulkAssignStoreProductDto,
  StoreProductListResponse,
  StoreProductMutationResponse,
  StoreProductQuery,
  UpdateStoreProductDto,
} from "../../types/dto_store_product";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// Assignment master product ke toko + harga khusus toko.
// Hanya OWNER yang boleh memanggil endpoint tulis (ditegakkan backend).
export const storeProductApi = createApi({
  reducerPath: "storeProductApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["StoreProduct"],
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /store-product?store_id=1
    getStoreProducts: builder.query<StoreProductListResponse, StoreProductQuery>({
      query: (params) => ({
        url: "store-product",
        params,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: "StoreProduct" as const, id })),
              { type: "StoreProduct", id: "LIST" },
            ]
          : [{ type: "StoreProduct", id: "LIST" }],
    }),

    // POST /store-product/assign
    assignStoreProduct: builder.mutation<StoreProductMutationResponse, AssignStoreProductDto>({
      query: (body) => ({
        url: "store-product/assign",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "StoreProduct", id: "LIST" }],
    }),

    // POST /store-product/assign/bulk
    bulkAssignStoreProducts: builder.mutation<BulkAssignResponse, BulkAssignStoreProductDto>({
      query: (body) => ({
        url: "store-product/assign/bulk",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "StoreProduct", id: "LIST" }],
    }),

    // PUT /store-product/{id}
    updateStoreProduct: builder.mutation<
      StoreProductMutationResponse,
      { id: number; data: UpdateStoreProductDto }
    >({
      query: ({ id, data }) => ({
        url: `store-product/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StoreProduct", id },
        { type: "StoreProduct", id: "LIST" },
      ],
    }),

    // DELETE /store-product/{id} -> nonaktifkan assignment
    unassignStoreProduct: builder.mutation<StoreProductMutationResponse, number>({
      query: (id) => ({
        url: `store-product/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "StoreProduct", id },
        { type: "StoreProduct", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetStoreProductsQuery,
  useAssignStoreProductMutation,
  useBulkAssignStoreProductsMutation,
  useUpdateStoreProductMutation,
  useUnassignStoreProductMutation,
} = storeProductApi;
