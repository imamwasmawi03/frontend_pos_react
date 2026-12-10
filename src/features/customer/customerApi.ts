import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateCustomerDto,
  CustomerListParams,
  CustomerListResponse,
  CustomerResponse,
  DeleteCustomerResponse,
  UpdateCustomerArgs,
} from "../../types/dto_customer";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const customerApi = createApi({
  reducerPath: "customerApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Customer"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /customer?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getCustomers: builder.query<CustomerListResponse, CustomerListParams | void>({
      query: (params) => ({
        url: "customer",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Customer" as const, id })),
              { type: "Customer", id: "LIST" },
            ]
          : [{ type: "Customer", id: "LIST" }],
    }),

    // GET /customer/:id
    getCustomerById: builder.query<CustomerResponse, number>({
      query: (id) => `customer/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Customer", id }],
    }),

    // POST /customer
    createCustomer: builder.mutation<CustomerResponse, CreateCustomerDto>({
      query: (body) => ({
        url: "customer",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    // PUT /customer/:id
    updateCustomer: builder.mutation<CustomerResponse, UpdateCustomerArgs>({
      query: ({ id, data }) => ({
        url: `customer/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Customer", id },
        { type: "Customer", id: "LIST" },
      ],
    }),

    // DELETE /customer/:id
    deleteCustomer: builder.mutation<DeleteCustomerResponse, number>({
      query: (id) => ({
        url: `customer/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Customer", id },
        { type: "Customer", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetCustomersQuery,
  useGetCustomerByIdQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
} = customerApi;