import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  AddStockDto,
  AdjustStockDto,
  MovementListParams,
  MovementListResponse,
  ReduceStockDto,
  StockBalanceResponse,
  StockListParams,
  StockListResponse,
  UpdateMinStockDto,
} from "../../types/dto_stock";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const stockApi = createApi({
  reducerPath: "stockApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Stock", "Movement"],
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /stock?page=1&page_size=10&search=a&store_id=1&low_stock=true
    getStocks: builder.query<StockListResponse, StockListParams | void>({
      query: (params) => ({
        url: "stock",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Stock" as const, id })),
              { type: "Stock", id: "LIST" },
            ]
          : [{ type: "Stock", id: "LIST" }],
    }),

    // GET /stock/movements?store_id=1&product_id=2&movement_type=IN
    getMovements: builder.query<MovementListResponse, MovementListParams | void>({
      query: (params) => ({
        url: "stock/movements",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Movement" as const, id })),
              { type: "Movement", id: "LIST" },
            ]
          : [{ type: "Movement", id: "LIST" }],
    }),

    // POST /stock  (tambah stok / upsert)
    addStock: builder.mutation<StockBalanceResponse, AddStockDto>({
      query: (body) => ({
        url: "stock",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Stock", id: "LIST" },
        { type: "Movement", id: "LIST" },
      ],
    }),

    // POST /stock/reduce  (SALE / DAMAGED / EXPIRED / LOST)
    reduceStock: builder.mutation<StockBalanceResponse, ReduceStockDto>({
      query: (body) => ({
        url: "stock/reduce",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Stock", id: "LIST" },
        { type: "Movement", id: "LIST" },
      ],
    }),

    // POST /stock/adjust  (stok opname)
    adjustStock: builder.mutation<StockBalanceResponse, AdjustStockDto>({
      query: (body) => ({
        url: "stock/adjust",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Stock", id: "LIST" },
        { type: "Movement", id: "LIST" },
      ],
    }),

    // PUT /stock/min  (hanya batas minimum, tanpa movement)
    updateMinStock: builder.mutation<StockBalanceResponse, UpdateMinStockDto>({
      query: (body) => ({
        url: "stock/min",
        method: "PUT",
        body,
      }),
      invalidatesTags: [{ type: "Stock", id: "LIST" }],
    }),
  }),
});

export const {
  useGetStocksQuery,
  useGetMovementsQuery,
  useAddStockMutation,
  useReduceStockMutation,
  useAdjustStockMutation,
  useUpdateMinStockMutation,
} = stockApi;