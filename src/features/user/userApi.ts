import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateUserDto,
  DeleteUserResponse,
  UpdateUserArgs,
  UserListParams,
  UserListResponse,
  UserResponse,
} from "../../types/dto_user";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const userApi = createApi({
  reducerPath: "userApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["User"],
  keepUnusedDataFor: 300,        // cache 5 menit setelah tidak dipakai
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /user?page=1&page_size=10&search=a&order_by=id&order_direction=desc
    getUsers: builder.query<UserListResponse, UserListParams | void>({
      query: (params) => ({
        url: "user",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "User" as const, id })),
              { type: "User", id: "LIST" },
            ]
          : [{ type: "User", id: "LIST" }],
    }),

    // GET /user/:id
    getUserById: builder.query<UserResponse, number>({
      query: (id) => `user/${id}`,
      providesTags: (_result, _error, id) => [{ type: "User", id }],
    }),

    // POST /user
    createUser: builder.mutation<UserResponse, CreateUserDto>({
      query: (body) => ({
        url: "user",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "User", id: "LIST" }],
    }),

    // PUT /user/:id
    updateUser: builder.mutation<UserResponse, UpdateUserArgs>({
      query: ({ id, data }) => ({
        url: `user/${id}`,
        method: "PUT", // ganti "PATCH" jika backend partial update
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),

    // DELETE /user/:id
    deleteUser: builder.mutation<DeleteUserResponse, number>({
      query: (id) => ({
        url: `user/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = userApi;