import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  AdminPlanResponse,
  AdminPlansResponse,
  CreatePlanDto,
  OverviewResponse,
  PlanMessageResponse,
  PlansResponse,
  SubscribeDto,
  SubscribeResponse,
  UpdatePlanDto,
} from "../../types/dto_subscription";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const subscriptionApi = createApi({
  reducerPath: "subscriptionApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Subscription", "AdminSubscriptionPlan"],
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /subscribe/plans
    getPlans: builder.query<PlansResponse, void>({
      query: () => ({ url: "subscribe/plans" }),
      providesTags: [{ type: "Subscription", id: "PLANS" }],
    }),

    // GET /subscribe
    getSubscription: builder.query<OverviewResponse, void>({
      query: () => ({ url: "subscribe" }),
      providesTags: [{ type: "Subscription", id: "OVERVIEW" }],
    }),

    // POST /subscribe
    subscribe: builder.mutation<SubscribeResponse, SubscribeDto>({
      query: (body) => ({
        url: "subscribe",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Subscription", id: "OVERVIEW" }],
    }),

    // ==================== ADMIN (SUPER_ADMIN) ====================

    // GET /admin/subscription-plans
    getAdminPlans: builder.query<AdminPlansResponse, void>({
      query: () => ({ url: "admin/subscription-plans" }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "AdminSubscriptionPlan" as const,
                id,
              })),
              { type: "AdminSubscriptionPlan", id: "LIST" },
            ]
          : [{ type: "AdminSubscriptionPlan", id: "LIST" }],
    }),

    // POST /admin/subscription-plans
    createAdminPlan: builder.mutation<AdminPlanResponse, CreatePlanDto>({
      query: (body) => ({
        url: "admin/subscription-plans",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "AdminSubscriptionPlan", id: "LIST" },
        // Halaman langganan publik ikut memakai daftar paket terbaru.
        { type: "Subscription", id: "PLANS" },
      ],
    }),

    // PUT /admin/subscription-plans/:id
    updateAdminPlan: builder.mutation<
      AdminPlanResponse,
      { id: number; data: UpdatePlanDto }
    >({
      query: ({ id, data }) => ({
        url: `admin/subscription-plans/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminSubscriptionPlan", id },
        { type: "AdminSubscriptionPlan", id: "LIST" },
        { type: "Subscription", id: "PLANS" },
      ],
    }),

    // DELETE /admin/subscription-plans/:id (soft delete / nonaktifkan)
    deleteAdminPlan: builder.mutation<PlanMessageResponse, number>({
      query: (id) => ({
        url: `admin/subscription-plans/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "AdminSubscriptionPlan", id },
        { type: "AdminSubscriptionPlan", id: "LIST" },
        { type: "Subscription", id: "PLANS" },
      ],
    }),
  }),
});

export const {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useSubscribeMutation,
  useGetAdminPlansQuery,
  useCreateAdminPlanMutation,
  useUpdateAdminPlanMutation,
  useDeleteAdminPlanMutation,
} = subscriptionApi;
