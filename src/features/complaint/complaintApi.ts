import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ComplaintListParams,
  ComplaintListResponse,
  ComplaintResponse,
  CreateComplaintDto,
  UpdateComplaintArgs,
} from "../../types/dto_complaint";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
//
// Tiket pengaduan:
// - OWNER / MANAGER / CASHIER: GET & POST `complaints` (hanya tiket sendiri).
// - SUPER_ADMIN: GET `super-admin/complaints` & PATCH `super-admin/complaints/{id}`.
export const complaintApi = createApi({
  reducerPath: "complaintApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Complaint"],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /complaints
    getMyComplaints: builder.query<
      ComplaintListResponse,
      ComplaintListParams | void
    >({
      query: (params) => ({
        url: "complaints",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "Complaint" as const,
                id,
              })),
              { type: "Complaint", id: "MINE" },
            ]
          : [{ type: "Complaint", id: "MINE" }],
    }),

    // POST /complaints
    createComplaint: builder.mutation<ComplaintResponse, CreateComplaintDto>({
      query: (body) => ({
        url: "complaints",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Complaint", id: "MINE" },
        { type: "Complaint", id: "ALL" },
      ],
    }),

    // GET /super-admin/complaints
    getAllComplaints: builder.query<
      ComplaintListResponse,
      ComplaintListParams | void
    >({
      query: (params) => ({
        url: "super-admin/complaints",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "Complaint" as const,
                id,
              })),
              { type: "Complaint", id: "ALL" },
            ]
          : [{ type: "Complaint", id: "ALL" }],
    }),

    // PATCH /super-admin/complaints/{id}
    updateComplaint: builder.mutation<ComplaintResponse, UpdateComplaintArgs>({
      query: ({ id, data }) => ({
        url: `super-admin/complaints/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Complaint", id },
        { type: "Complaint", id: "ALL" },
        { type: "Complaint", id: "MINE" },
      ],
    }),
  }),
});

export const {
  useGetMyComplaintsQuery,
  useCreateComplaintMutation,
  useGetAllComplaintsQuery,
  useUpdateComplaintMutation,
} = complaintApi;
