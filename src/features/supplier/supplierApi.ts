import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateSupplierDto,
  SupplierListParams,
  SupplierListResponse,
  SupplierMutationResponse,
  SupplierResponse,
  SupplierSummaryResponse,
  UpdateSupplierArgs,
} from "../../types/dto_supplier";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const supplierApi = createApi({
  reducerPath: "supplierApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Supplier", "SupplierSummary"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /supplier?page=1&page_size=10&search=a&is_active=true
    getSuppliers: builder.query<SupplierListResponse, SupplierListParams | void>({
      query: (params) => ({
        url: "supplier",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Supplier" as const, id })),
              { type: "Supplier", id: "LIST" },
            ]
          : [{ type: "Supplier", id: "LIST" }],
    }),

    // GET /supplier/summary
    getSupplierSummary: builder.query<SupplierSummaryResponse, void>({
      query: () => "supplier/summary",
      providesTags: [{ type: "SupplierSummary", id: "SUMMARY" }],
    }),

    // GET /supplier/:id
    getSupplierById: builder.query<SupplierResponse, number>({
      query: (id) => `supplier/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Supplier", id }],
    }),

    // POST /supplier
    createSupplier: builder.mutation<SupplierResponse, CreateSupplierDto>({
      query: (body) => ({
        url: "supplier",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Supplier", id: "LIST" },
        { type: "SupplierSummary", id: "SUMMARY" },
      ],
    }),

    // PUT /supplier/:id (partial)
    updateSupplier: builder.mutation<SupplierResponse, UpdateSupplierArgs>({
      query: ({ id, data }) => ({
        url: `supplier/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Supplier", id },
        { type: "Supplier", id: "LIST" },
        { type: "SupplierSummary", id: "SUMMARY" },
      ],
    }),

    // DELETE /supplier/:id
    deleteSupplier: builder.mutation<SupplierMutationResponse, number>({
      query: (id) => ({
        url: `supplier/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Supplier", id },
        { type: "Supplier", id: "LIST" },
        { type: "SupplierSummary", id: "SUMMARY" },
      ],
    }),
  }),
});

export const {
  useGetSuppliersQuery,
  useGetSupplierSummaryQuery,
  useGetSupplierByIdQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
} = supplierApi;
