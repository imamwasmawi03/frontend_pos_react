import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateStoreExpenseDto,
  DeleteStoreExpenseResponse,
  StoreExpenseListParams,
  StoreExpenseListResponse,
  StoreExpenseResponse,
  StoreExpenseSummaryParams,
  StoreExpenseSummaryResponse,
  UpdateStoreExpenseArgs,
} from "../../types/dto_store_expense";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const storeExpenseApi = createApi({
  reducerPath: "storeExpenseApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["StoreExpense"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /store-expense?store_id=1&start_date=2026-11-01&end_date=2026-11-30
    getStoreExpenses: builder.query<
      StoreExpenseListResponse,
      StoreExpenseListParams | void
    >({
      query: (params) => ({
        url: "store-expense",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "StoreExpense" as const,
                id,
              })),
              { type: "StoreExpense", id: "LIST" },
            ]
          : [{ type: "StoreExpense", id: "LIST" }],
    }),

    // GET /store-expense/summary
    getStoreExpenseSummary: builder.query<
      StoreExpenseSummaryResponse,
      StoreExpenseSummaryParams | void
    >({
      query: (params) => ({
        url: "store-expense/summary",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "StoreExpense", id: "SUMMARY" }],
    }),

    // GET /store-expense/:id
    getStoreExpense: builder.query<StoreExpenseResponse, number>({
      query: (id) => `store-expense/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StoreExpense", id }],
    }),

    // POST /store-expense
    createStoreExpense: builder.mutation<
      StoreExpenseResponse,
      CreateStoreExpenseDto
    >({
      query: (body) => ({
        url: "store-expense",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "StoreExpense", id: "LIST" },
        { type: "StoreExpense", id: "SUMMARY" },
      ],
    }),

    // PUT /store-expense/:id
    updateStoreExpense: builder.mutation<
      StoreExpenseResponse,
      UpdateStoreExpenseArgs
    >({
      query: ({ id, data }) => ({
        url: `store-expense/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "StoreExpense", id },
        { type: "StoreExpense", id: "LIST" },
        { type: "StoreExpense", id: "SUMMARY" },
      ],
    }),

    // DELETE /store-expense/:id
    deleteStoreExpense: builder.mutation<DeleteStoreExpenseResponse, number>({
      query: (id) => ({
        url: `store-expense/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "StoreExpense", id },
        { type: "StoreExpense", id: "LIST" },
        { type: "StoreExpense", id: "SUMMARY" },
      ],
    }),
  }),
});

export const {
  useGetStoreExpensesQuery,
  useGetStoreExpenseSummaryQuery,
  useGetStoreExpenseQuery,
  useCreateStoreExpenseMutation,
  useUpdateStoreExpenseMutation,
  useDeleteStoreExpenseMutation,
} = storeExpenseApi;

export type { StoreExpense } from "../../types/dto_store_expense";
