import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  AttendanceActionDto,
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceResponse,
  CreateAttendanceDto,
  UpdateAttendanceArgs,
} from "../../types/dto_attendance";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const attendanceApi = createApi({
  reducerPath: "attendanceApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Attendance"],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /attendance
    getAttendances: builder.query<AttendanceListResponse, AttendanceListParams | void>({
      query: (params) => ({
        url: "attendance",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Attendance" as const, id })),
              { type: "Attendance", id: "LIST" },
            ]
          : [{ type: "Attendance", id: "LIST" }],
    }),

    // POST /attendance
    createAttendance: builder.mutation<AttendanceResponse, CreateAttendanceDto>({
      query: (body) => ({
        url: "attendance",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Attendance", id: "LIST" }],
    }),

    // PUT /attendance/{id}
    updateAttendance: builder.mutation<AttendanceResponse, UpdateAttendanceArgs>({
      query: ({ id, data }) => ({
        url: `attendance/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Attendance", id },
        { type: "Attendance", id: "LIST" },
      ],
    }),

    // DELETE /attendance/{id}
    deleteAttendance: builder.mutation<AttendanceResponse, number>({
      query: (id) => ({
        url: `attendance/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Attendance", id: "LIST" }],
    }),

    // POST /attendance/check-in
    checkIn: builder.mutation<AttendanceResponse, AttendanceActionDto>({
      query: (body) => ({
        url: "attendance/check-in",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Attendance", id: "LIST" }],
    }),

    // POST /attendance/check-out
    checkOut: builder.mutation<AttendanceResponse, AttendanceActionDto>({
      query: (body) => ({
        url: "attendance/check-out",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Attendance", id: "LIST" }],
    }),
  }),
});

export const {
  useGetAttendancesQuery,
  useCreateAttendanceMutation,
  useUpdateAttendanceMutation,
  useDeleteAttendanceMutation,
  useCheckInMutation,
  useCheckOutMutation,
} = attendanceApi;
