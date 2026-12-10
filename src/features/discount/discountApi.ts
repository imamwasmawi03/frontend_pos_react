import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateDiscountDto,
  DeleteDiscountResponse,
  Discount,
  DiscountListParams,
  DiscountListResponse,
  DiscountResponse,
  UpdateDiscountActiveArgs,
  UpdateDiscountArgs,
} from "../../types/dto_discount";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const discountApi = createApi({
  reducerPath: "discountApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Discount"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /discount?store_id=1&only_active=true
    getDiscounts: builder.query<DiscountListResponse, DiscountListParams | void>({
      query: (params) => ({
        url: "discount",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Discount" as const, id })),
              { type: "Discount", id: "LIST" },
            ]
          : [{ type: "Discount", id: "LIST" }],
    }),

    // GET /discount/:id
    getDiscount: builder.query<DiscountResponse, number>({
      query: (id) => `discount/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Discount", id }],
    }),

    // POST /discount
    createDiscount: builder.mutation<DiscountResponse, CreateDiscountDto>({
      query: (body) => ({
        url: "discount",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { store_id }) => [
        { type: "Discount", id: "LIST" },
        { type: "Discount", id: `store-${store_id}` },
      ],
    }),

    // PUT /discount/:id
    updateDiscount: builder.mutation<DiscountResponse, UpdateDiscountArgs>({
      query: ({ id, data }) => ({
        url: `discount/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Discount", id },
        { type: "Discount", id: "LIST" },
      ],
    }),

    // PATCH /discount/:id/active
    updateDiscountActive: builder.mutation<DiscountResponse, UpdateDiscountActiveArgs>({
      query: ({ id, is_active }) => ({
        url: `discount/${id}/active`,
        method: "PATCH",
        body: { is_active },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Discount", id },
        { type: "Discount", id: "LIST" },
      ],
    }),

    // DELETE /discount/:id
    deleteDiscount: builder.mutation<DeleteDiscountResponse, number>({
      query: (id) => ({
        url: `discount/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Discount", id },
        { type: "Discount", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetDiscountsQuery,
  useGetDiscountQuery,
  useCreateDiscountMutation,
  useUpdateDiscountMutation,
  useUpdateDiscountActiveMutation,
  useDeleteDiscountMutation,
} = discountApi;

export type { Discount };
