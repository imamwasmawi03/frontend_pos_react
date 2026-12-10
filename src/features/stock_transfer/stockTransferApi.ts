import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateStockTransferDto,
  ReceiveStockTransferDto,
  StockTransferListParams,
  StockTransferListResponse,
  StockTransferResponse,
} from "../../types/dto_stock_transfer";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const stockTransferApi = createApi({
  reducerPath: "stockTransferApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["StockTransfer"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /stock-transfers?page=1&page_size=10&status=PENDING
    getStockTransfers: builder.query<
      StockTransferListResponse,
      StockTransferListParams | void
    >({
      query: (params) => ({
        url: "stock-transfers",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "StockTransfer" as const,
                id,
              })),
              { type: "StockTransfer", id: "LIST" },
            ]
          : [{ type: "StockTransfer", id: "LIST" }],
    }),

    // GET /stock-transfers/:id
    getStockTransfer: builder.query<StockTransferResponse, number>({
      query: (id) => `stock-transfers/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StockTransfer", id }],
    }),

    // POST /stock-transfers  -> dokumen baru berstatus PENDING
    createStockTransfer: builder.mutation<
      StockTransferResponse,
      CreateStockTransferDto
    >({
      query: (body) => ({
        url: "stock-transfers",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "StockTransfer", id: "LIST" }],
    }),

    // POST /stock-transfers/:id/send  -> stok toko asal dikurangi
    sendStockTransfer: builder.mutation<StockTransferResponse, number>({
      query: (id) => ({
        url: `stock-transfers/${id}/send`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "StockTransfer", id },
        { type: "StockTransfer", id: "LIST" },
      ],
    }),

    // POST /stock-transfers/:id/receive  -> stok toko tujuan bertambah
    receiveStockTransfer: builder.mutation<
      StockTransferResponse,
      { id: number; data: ReceiveStockTransferDto }
    >({
      query: ({ id, data }) => ({
        url: `stock-transfers/${id}/receive`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StockTransfer", id },
        { type: "StockTransfer", id: "LIST" },
      ],
    }),

    // POST /stock-transfers/:id/cancel  -> hanya saat PENDING
    cancelStockTransfer: builder.mutation<StockTransferResponse, number>({
      query: (id) => ({
        url: `stock-transfers/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "StockTransfer", id },
        { type: "StockTransfer", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetStockTransfersQuery,
  useGetStockTransferQuery,
  useCreateStockTransferMutation,
  useSendStockTransferMutation,
  useReceiveStockTransferMutation,
  useCancelStockTransferMutation,
} = stockTransferApi;