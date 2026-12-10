import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  DeleteProductResponse,
  ProductListParams,
  ProductListResponse,
  ProductMutationBody,
  ProductResponse,
  UpdateProductArgs,
} from "../../types/dto_product";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const productApi = createApi({
  reducerPath: "productApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Product"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /product?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getProducts: builder.query<ProductListResponse, ProductListParams | void>({
      query: (params) => ({
        url: "product",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: "Product" as const, id })),
              { type: "Product", id: "LIST" },
            ]
          : [{ type: "Product", id: "LIST" }],
    }),

    // GET /product/:id
    getProductById: builder.query<ProductResponse, number>({
      query: (id) => `product/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Product", id }],
    }),

    // POST /product
    createProduct: builder.mutation<ProductResponse, ProductMutationBody>({
      query: (body) => ({
        url: "product",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Product", id: "LIST" }],
    }),

    // PUT /product/:id
    updateProduct: builder.mutation<ProductResponse, UpdateProductArgs>({
      query: ({ id, data }) => ({
        url: `product/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Product", id },
        { type: "Product", id: "LIST" },
      ],
    }),

    // DELETE /product/:id
    deleteProduct: builder.mutation<DeleteProductResponse, number>({
      query: (id) => ({
        url: `product/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Product", id },
        { type: "Product", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = productApi;