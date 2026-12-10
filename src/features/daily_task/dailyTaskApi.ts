import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateDailyTaskDto,
  DailyTaskListParams,
  DailyTaskListResponse,
  DailyTaskResponse,
  UpdateDailyTaskArgs,
} from "../../types/dto_daily_task";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

export interface UpdateTaskStatusArgs {
  id: number;
  status: string;
}

// VITE_API_URL = http://localhost:3030/api/web
export const dailyTaskApi = createApi({
  reducerPath: "dailyTaskApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["DailyTask"],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /daily-task
    getDailyTasks: builder.query<DailyTaskListResponse, DailyTaskListParams | void>({
      query: (params) => ({
        url: "daily-task",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "DailyTask" as const, id })),
              { type: "DailyTask", id: "LIST" },
            ]
          : [{ type: "DailyTask", id: "LIST" }],
    }),

    // POST /daily-task
    createDailyTask: builder.mutation<DailyTaskResponse, CreateDailyTaskDto>({
      query: (body) => ({
        url: "daily-task",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "DailyTask", id: "LIST" }],
    }),

    // PUT /daily-task/{id}
    updateDailyTask: builder.mutation<DailyTaskResponse, UpdateDailyTaskArgs>({
      query: ({ id, data }) => ({
        url: `daily-task/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "DailyTask", id },
        { type: "DailyTask", id: "LIST" },
      ],
    }),

    // PATCH /daily-task/{id}/status
    updateDailyTaskStatus: builder.mutation<DailyTaskResponse, UpdateTaskStatusArgs>({
      query: ({ id, status }) => ({
        url: `daily-task/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "DailyTask", id },
        { type: "DailyTask", id: "LIST" },
      ],
    }),

    // DELETE /daily-task/{id}
    deleteDailyTask: builder.mutation<DailyTaskResponse, number>({
      query: (id) => ({
        url: `daily-task/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
  }),
});

export const {
  useGetDailyTasksQuery,
  useCreateDailyTaskMutation,
  useUpdateDailyTaskMutation,
  useUpdateDailyTaskStatusMutation,
  useDeleteDailyTaskMutation,
} = dailyTaskApi;
