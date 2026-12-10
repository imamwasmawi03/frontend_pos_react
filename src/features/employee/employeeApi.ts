import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateEmployeeDto,
  DeleteEmployeeResponse,
  EmployeeListParams,
  EmployeeListResponse,
  EmployeeResponse,
  UpdateEmployeeArgs,
} from "../../types/dto_employee";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const employeeApi = createApi({
  reducerPath: "employeeApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Employee"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /employee?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getEmployees: builder.query<EmployeeListResponse, EmployeeListParams | void>({
      query: (params) => ({
        url: "employee",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Employee" as const, id })),
              { type: "Employee", id: "LIST" },
            ]
          : [{ type: "Employee", id: "LIST" }],
    }),

    // GET /employee/:id
    getEmployeeById: builder.query<EmployeeResponse, number>({
      query: (id) => `employee/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Employee", id }],
    }),

    // POST /employee
    createEmployee: builder.mutation<EmployeeResponse, CreateEmployeeDto>({
      query: (body) => ({
        url: "employee",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Employee", id: "LIST" }],
    }),

    // PUT /employee/:id
    updateEmployee: builder.mutation<EmployeeResponse, UpdateEmployeeArgs>({
      query: ({ id, data }) => ({
        url: `employee/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Employee", id },
        { type: "Employee", id: "LIST" },
      ],
    }),

    // DELETE /employee/:id
    deleteEmployee: builder.mutation<DeleteEmployeeResponse, number>({
      query: (id) => ({
        url: `employee/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Employee", id },
        { type: "Employee", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetEmployeesQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
} = employeeApi;