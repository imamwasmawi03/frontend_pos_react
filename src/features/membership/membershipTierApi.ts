import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CreateMembershipTierDto,
  DeleteMembershipTierResponse,
  MembershipTierListParams,
  MembershipTierListResponse,
  MembershipTierResponse,
  UpdateMembershipTierActiveArgs,
  UpdateMembershipTierArgs,
} from "../../types/dto_membership_tier";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
export const membershipTierApi = createApi({
  reducerPath: "membershipTierApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["MembershipTier"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /membership-tier?store_id=1&only_active=true
    getMembershipTiers: builder.query<
      MembershipTierListResponse,
      MembershipTierListParams | void
    >({
      query: (params) => ({
        url: "membership-tier",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "MembershipTier" as const,
                id,
              })),
              { type: "MembershipTier", id: "LIST" },
            ]
          : [{ type: "MembershipTier", id: "LIST" }],
    }),

    // GET /membership-tier/:id
    getMembershipTier: builder.query<MembershipTierResponse, number>({
      query: (id) => `membership-tier/${id}`,
      providesTags: (_result, _error, id) => [{ type: "MembershipTier", id }],
    }),

    // POST /membership-tier
    createMembershipTier: builder.mutation<
      MembershipTierResponse,
      CreateMembershipTierDto
    >({
      query: (body) => ({
        url: "membership-tier",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "MembershipTier", id: "LIST" }],
    }),

    // PUT /membership-tier/:id
    updateMembershipTier: builder.mutation<
      MembershipTierResponse,
      UpdateMembershipTierArgs
    >({
      query: ({ id, data }) => ({
        url: `membership-tier/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "MembershipTier", id },
        { type: "MembershipTier", id: "LIST" },
      ],
    }),

    // PATCH /membership-tier/:id/active
    updateMembershipTierActive: builder.mutation<
      MembershipTierResponse,
      UpdateMembershipTierActiveArgs
    >({
      query: ({ id, is_active }) => ({
        url: `membership-tier/${id}/active`,
        method: "PATCH",
        body: { is_active },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "MembershipTier", id },
        { type: "MembershipTier", id: "LIST" },
      ],
    }),

    // DELETE /membership-tier/:id
    deleteMembershipTier: builder.mutation<
      DeleteMembershipTierResponse,
      number
    >({
      query: (id) => ({
        url: `membership-tier/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "MembershipTier", id },
        { type: "MembershipTier", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetMembershipTiersQuery,
  useGetMembershipTierQuery,
  useCreateMembershipTierMutation,
  useUpdateMembershipTierMutation,
  useUpdateMembershipTierActiveMutation,
  useDeleteMembershipTierMutation,
} = membershipTierApi;

export type { MembershipTier } from "../../types/dto_membership_tier";
