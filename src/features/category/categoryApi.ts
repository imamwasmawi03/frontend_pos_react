import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CategoryListParams,
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryDto,
  DeleteCategoryResponse,
  UpdateCategoryArgs,
} from "../../types/dto_category";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const categoryApi = createApi({
  reducerPath: "categoryApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Category"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /category?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getCategories: builder.query<CategoryListResponse, CategoryListParams | void>({
      query: (params) => ({
        url: "category",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Category" as const, id })),
              { type: "Category", id: "LIST" },
            ]
          : [{ type: "Category", id: "LIST" }],
    }),

    // GET /category/:id
    getCategoryById: builder.query<CategoryResponse, number>({
      query: (id) => `category/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Category", id }],
    }),

    // POST /category
    createCategory: builder.mutation<CategoryResponse, CreateCategoryDto>({
      query: (body) => ({
        url: "category",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Category", id: "LIST" }],
    }),

    // PUT /category/:id
    updateCategory: builder.mutation<CategoryResponse, UpdateCategoryArgs>({
      query: ({ id, data }) => ({
        url: `category/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Category", id },
        { type: "Category", id: "LIST" },
      ],
    }),

    // DELETE /category/:id
    deleteCategory: builder.mutation<DeleteCategoryResponse, number>({
      query: (id) => ({
        url: `category/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Category", id },
        { type: "Category", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetCategoryByIdQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoryApi;