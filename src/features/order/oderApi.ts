import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  OrderListParams,
  OrderListResponse
} from "../../types/dto_order";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const orderApi = createApi({
  reducerPath: "orderApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Order"],
  keepUnusedDataFor: 300, // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /order?page=1&page_size=10&search=ORD&store_id=1&status=COMPLETED&order_by=created_at&order_direction=desc
    getOrders: builder.query<OrderListResponse, OrderListParams | void>({
      query: (params) => ({
        url: "order",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Order" as const, id })),
              { type: "Order", id: "LIST" },
            ]
          : [{ type: "Order", id: "LIST" }],
    }),
  }),
});

export const {
  useGetOrdersQuery
} = orderApi;