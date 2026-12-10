import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  AdjustPointDto,
  LoyaltyAuditResponse,
  LoyaltySettingsResponse,
  MemberCheckoutInfoResponse,
  MemberListParams,
  MemberListResponse,
  MemberResponse,
  MemberSummaryResponse,
  PointHistoryParams,
  PointHistoryResponse,
  UpdateLoyaltySettingsDto,
} from "../../types/dto_loyalty";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
//
// Data induk pelanggan (termasuk status member) dikelola lewat customerApi di
// halaman Pelanggan. Slice ini hanya untuk point: saldo, riwayat,
// penyesuaian, info checkout POS, dan pengaturan loyalty milik OWNER.
export const loyaltyApi = createApi({
  reducerPath: "loyaltyApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Member", "MemberSummary", "LoyaltyPoint", "LoyaltySettings", "LoyaltyAudit"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /loyalty/members?page=1&page_size=10&search=a
    getMembers: builder.query<MemberListResponse, MemberListParams | void>({
      query: (params) => ({
        url: "loyalty/members",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Member" as const, id })),
              { type: "Member", id: "LIST" },
            ]
          : [{ type: "Member", id: "LIST" }],
    }),

    // GET /loyalty/members/summary
    getMemberSummary: builder.query<MemberSummaryResponse, void>({
      query: () => "loyalty/members/summary",
      providesTags: [{ type: "MemberSummary", id: "SUMMARY" }],
    }),

    // GET /loyalty/members/:id
    getMemberById: builder.query<MemberResponse, number>({
      query: (id) => `loyalty/members/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Member", id }],
    }),

    // GET /loyalty/members/:id/checkout-info?store_id=&amount_hint=
    getMemberCheckoutInfo: builder.query<
      MemberCheckoutInfoResponse,
      { id: number; store_id: number; amount_hint?: number }
    >({
      query: ({ id, ...params }) => ({
        url: `loyalty/members/${id}/checkout-info`,
        params,
      }),
      providesTags: (_result, _error, { id }) => [{ type: "Member", id }],
    }),

    // POST /loyalty/members/:id/adjust-points
    adjustMemberPoints: builder.mutation<MemberResponse, { id: number; data: AdjustPointDto }>({
      query: ({ id, data }) => ({
        url: `loyalty/members/${id}/adjust-points`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Member", id },
        { type: "Member", id: "LIST" },
        { type: "MemberSummary", id: "SUMMARY" },
        { type: "LoyaltyPoint", id: `MEMBER-${id}` },
      ],
    }),

    // GET /loyalty/points?customer_id=&transaction_type=&page=
    getPointHistory: builder.query<PointHistoryResponse, PointHistoryParams | void>({
      query: (params) => ({
        url: "loyalty/points",
        params: params ?? undefined,
      }),
      providesTags: (_result, _error, params) => [
        { type: "LoyaltyPoint", id: params?.customer_id ? `MEMBER-${params.customer_id}` : "LIST" },
      ],
    }),

    // GET /loyalty/settings (OWNER)
    getLoyaltySettings: builder.query<LoyaltySettingsResponse, void>({
      query: () => "loyalty/settings",
      providesTags: [{ type: "LoyaltySettings", id: "SETTINGS" }],
    }),

    // PUT /loyalty/settings (OWNER)
    updateLoyaltySettings: builder.mutation<LoyaltySettingsResponse, UpdateLoyaltySettingsDto>({
      query: (body) => ({
        url: "loyalty/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: [{ type: "LoyaltySettings", id: "SETTINGS" }],
    }),

    // GET /loyalty/audit-logs
    getLoyaltyAuditLogs: builder.query<LoyaltyAuditResponse, { page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: "loyalty/audit-logs",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "LoyaltyAudit", id: "LIST" }],
    }),
  }),
});

export const {
  useGetMembersQuery,
  useGetMemberSummaryQuery,
  useGetMemberByIdQuery,
  useGetMemberCheckoutInfoQuery,
  useAdjustMemberPointsMutation,
  useGetPointHistoryQuery,
  useGetLoyaltySettingsQuery,
  useUpdateLoyaltySettingsMutation,
  useGetLoyaltyAuditLogsQuery,
} = loyaltyApi;
