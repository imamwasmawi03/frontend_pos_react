import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ProductListParams,
  StoreProductListResponse,
} from "../../types/dto_store_product";
import type {
  CategoryListParams,
  CategoryListResponse,
} from "../../types/dto_category";
import type {
  CartListParams,
  CartListResponse,
  CartDetailResponse,
  CreateCartRequest,
  AddCartItemRequest,
  UpdateCartItemQtyRequest,
} from "../../types/dto_cart";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const posApi = createApi({
  reducerPath: "posApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Product", "Category", "Cart"],
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /product?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getProducts: builder.query<StoreProductListResponse, ProductListParams | void>({
      query: (params) => ({
        url: "store-product",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: "Product" as const,
                id,
              })),
              { type: "Product" as const, id: "LIST" },
            ]
          : [{ type: "Product" as const, id: "LIST" }],
    }),

    // GET /category?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getCategories: builder.query<
      CategoryListResponse,
      CategoryListParams | void
      >({
        query: (params) => ({
          url: "category",
          params: params ?? undefined,
        }),
        providesTags: (result) =>
          result?.data
            ? [
                ...result.data.map(({ id }) => ({
                  type: "Category" as const,
                  id,
                })),
                { type: "Category" as const, id: "LIST" },
              ]
            : [{ type: "Category" as const, id: "LIST" }],
    }),

    // ======================= CART =======================

    // GET /cart -> daftar cart
    getCarts: builder.query<CartListResponse, CartListParams | void>({
      query: (params) => ({
        url: "cart",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: "Cart" as const,
                id,
              })),
              { type: "Cart" as const, id: "LIST" },
            ]
          : [{ type: "Cart" as const, id: "LIST" }],
    }),

    // GET /cart/{id} -> detail cart + item + total
    getCartById: builder.query<CartDetailResponse, number | string>({
      query: (id) => `cart/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Cart" as const, id }],
    }),

    // POST /cart -> buat cart baru
    createCart: builder.mutation<CartDetailResponse, CreateCartRequest | void>({
      query: (body) => ({
        url: "cart",
        method: "POST",
        body: body ?? {},
      }),
      invalidatesTags: [{ type: "Cart", id: "LIST" }],
    }),

    // DELETE /cart/{id} -> hapus cart
    deleteCart: builder.mutation<void, number | string>({
      query: (id) => ({
        url: `cart/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Cart", id },
        { type: "Cart", id: "LIST" },
      ],
    }),

    // POST /cart/{id}/items -> tambah produk ke cart
    addCartItem: builder.mutation<
      CartDetailResponse,
      { cartId: number | string; body: AddCartItemRequest }
    >({
      query: ({ cartId, body }) => ({
        url: `cart/${cartId}/items`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { cartId }) => [
        { type: "Cart", id: cartId },
        { type: "Cart", id: "LIST" }, // total di list ikut berubah
      ],
    }),

    // DELETE /cart/{id}/items -> kosongkan cart
    clearCart: builder.mutation<void, number | string>({
      query: (cartId) => ({
        url: `cart/${cartId}/items`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, cartId) => [
        { type: "Cart", id: cartId },
        { type: "Cart", id: "LIST" },
      ],
    }),

    // PUT /cart/{id}/items/{item_id} -> ubah qty
    updateCartItemQty: builder.mutation<
      CartDetailResponse,
      {
        cartId: number | string;
        itemId: number | string;
        body: UpdateCartItemQtyRequest;
      }
    >({
      query: ({ cartId, itemId, body }) => ({
        url: `cart/${cartId}/items/${itemId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { cartId }) => [
        { type: "Cart", id: cartId },
        { type: "Cart", id: "LIST" },
      ],
    }),

    // DELETE /cart/{id}/items/{item_id} -> hapus satu item
    removeCartItem: builder.mutation<
      void,
      { cartId: number | string; itemId: number | string }
    >({
      query: ({ cartId, itemId }) => ({
        url: `cart/${cartId}/items/${itemId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { cartId }) => [
        { type: "Cart", id: cartId },
        { type: "Cart", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetCategoriesQuery,
  useGetCartsQuery,
  useGetCartByIdQuery,
  useCreateCartMutation,
  useDeleteCartMutation,
  useAddCartItemMutation,
  useClearCartMutation,
  useUpdateCartItemQtyMutation,
  useRemoveCartItemMutation,
} = posApi;