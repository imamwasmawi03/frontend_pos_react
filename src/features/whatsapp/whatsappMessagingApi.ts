import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  BroadcastData,
  BroadcastListOutput,
  BroadcastRecipientListOutput,
  BroadcastResponse,
  CampaignData,
  CampaignListOutput,
  CampaignRecipientListOutput,
  CampaignResponse,
  CreateBroadcastDto,
  CreateCampaignDto,
  CreateReminderDto,
  CreateTemplateDto,
  MessagingQueryParams,
  MessagingResponseOutput,
  QueuedOutput,
  RecipientQueryParams,
  ReminderData,
  ReminderListOutput,
  ReminderResponse,
  TemplateData,
  TemplateListOutput,
  TemplateQueryParams,
  TemplateResponse,
  UpdateReminderArgs,
  UpdateTemplateArgs,
  WhatsAppOrderData,
  WhatsAppOrderListOutput,
  WhatsAppOrderQueryParams,
  WhatsAppOrderResponse,
} from "../../types/dto_whatsapp_messaging";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// Endpoint messaging WhatsApp per toko: template, broadcast, campaign, reminder.
// Pengiriman memakai antrean di backend; UI hanya memicu enqueue.
export const whatsappMessagingApi = createApi({
  reducerPath: "whatsappMessagingApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["WhatsAppTemplate", "WhatsAppBroadcast", "WhatsAppCampaign", "WhatsAppReminder", "WhatsAppOrder"],
  keepUnusedDataFor: 30,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // ==================== TEMPLATE ====================
    listTemplates: builder.query<TemplateListOutput, TemplateQueryParams | void>({
      query: (params) => ({
        url: "whatsapp/templates",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppTemplate", id: "LIST" }],
    }),

    getTemplate: builder.query<TemplateResponse, number>({
      query: (id) => `whatsapp/templates/${id}`,
      providesTags: (_result, _error, id) => [{ type: "WhatsAppTemplate", id }],
    }),

    createTemplate: builder.mutation<TemplateResponse, CreateTemplateDto>({
      query: (body) => ({
        url: "whatsapp/templates",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppTemplate", id: "LIST" }],
    }),

    updateTemplate: builder.mutation<TemplateResponse, UpdateTemplateArgs>({
      query: ({ id, data }) => ({
        url: `whatsapp/templates/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "WhatsAppTemplate", id },
        { type: "WhatsAppTemplate", id: "LIST" },
      ],
    }),

    deleteTemplate: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/templates/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "WhatsAppTemplate", id: "LIST" }],
    }),

    // ==================== BROADCAST ====================
    listBroadcasts: builder.query<BroadcastListOutput, MessagingQueryParams | void>({
      query: (params) => ({
        url: "whatsapp/broadcasts",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppBroadcast", id: "LIST" }],
    }),

    getBroadcast: builder.query<BroadcastResponse, number>({
      query: (id) => `whatsapp/broadcasts/${id}`,
      providesTags: (_result, _error, id) => [{ type: "WhatsAppBroadcast", id }],
    }),

    createBroadcast: builder.mutation<BroadcastResponse, CreateBroadcastDto>({
      query: (body) => ({
        url: "whatsapp/broadcasts",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppBroadcast", id: "LIST" }],
    }),

    deleteBroadcast: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/broadcasts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "WhatsAppBroadcast", id: "LIST" }],
    }),

    sendBroadcast: builder.mutation<QueuedOutput, number>({
      query: (id) => ({
        url: `whatsapp/broadcasts/${id}/send`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppBroadcast", id },
        { type: "WhatsAppBroadcast", id: "LIST" },
      ],
    }),

    cancelBroadcast: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/broadcasts/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppBroadcast", id },
        { type: "WhatsAppBroadcast", id: "LIST" },
      ],
    }),

    listBroadcastRecipients: builder.query<
      BroadcastRecipientListOutput,
      { broadcastId: number; params: RecipientQueryParams }
    >({
      query: ({ broadcastId, params }) => ({
        url: `whatsapp/broadcasts/${broadcastId}/recipients`,
        params,
      }),
      providesTags: (_result, _error, { broadcastId }) => [
        { type: "WhatsAppBroadcast", id: `recipients-${broadcastId}` },
      ],
    }),

    // ==================== CAMPAIGN ====================
    listCampaigns: builder.query<CampaignListOutput, MessagingQueryParams | void>({
      query: (params) => ({
        url: "whatsapp/campaigns",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppCampaign", id: "LIST" }],
    }),

    getCampaign: builder.query<CampaignResponse, number>({
      query: (id) => `whatsapp/campaigns/${id}`,
      providesTags: (_result, _error, id) => [{ type: "WhatsAppCampaign", id }],
    }),

    createCampaign: builder.mutation<CampaignResponse, CreateCampaignDto>({
      query: (body) => ({
        url: "whatsapp/campaigns",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppCampaign", id: "LIST" }],
    }),

    deleteCampaign: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/campaigns/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "WhatsAppCampaign", id: "LIST" }],
    }),

    sendCampaign: builder.mutation<QueuedOutput, number>({
      query: (id) => ({
        url: `whatsapp/campaigns/${id}/send`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppCampaign", id },
        { type: "WhatsAppCampaign", id: "LIST" },
      ],
    }),

    cancelCampaign: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/campaigns/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppCampaign", id },
        { type: "WhatsAppCampaign", id: "LIST" },
      ],
    }),

    listCampaignRecipients: builder.query<
      CampaignRecipientListOutput,
      { campaignId: number; params: RecipientQueryParams }
    >({
      query: ({ campaignId, params }) => ({
        url: `whatsapp/campaigns/${campaignId}/recipients`,
        params,
      }),
      providesTags: (_result, _error, { campaignId }) => [
        { type: "WhatsAppCampaign", id: `recipients-${campaignId}` },
      ],
    }),

    // ==================== REMINDER ====================
    listReminders: builder.query<ReminderListOutput, MessagingQueryParams | void>({
      query: (params) => ({
        url: "whatsapp/reminders",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppReminder", id: "LIST" }],
    }),

    getReminder: builder.query<ReminderResponse, number>({
      query: (id) => `whatsapp/reminders/${id}`,
      providesTags: (_result, _error, id) => [{ type: "WhatsAppReminder", id }],
    }),

    createReminder: builder.mutation<ReminderResponse, CreateReminderDto>({
      query: (body) => ({
        url: "whatsapp/reminders",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppReminder", id: "LIST" }],
    }),

    updateReminder: builder.mutation<ReminderResponse, UpdateReminderArgs>({
      query: ({ id, data }) => ({
        url: `whatsapp/reminders/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "WhatsAppReminder", id },
        { type: "WhatsAppReminder", id: "LIST" },
      ],
    }),

    deleteReminder: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/reminders/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "WhatsAppReminder", id: "LIST" }],
    }),

    sendReminder: builder.mutation<QueuedOutput, number>({
      query: (id) => ({
        url: `whatsapp/reminders/${id}/send`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppReminder", id },
        { type: "WhatsAppReminder", id: "LIST" },
      ],
    }),

    cancelReminder: builder.mutation<MessagingResponseOutput, number>({
      query: (id) => ({
        url: `whatsapp/reminders/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppReminder", id },
        { type: "WhatsAppReminder", id: "LIST" },
      ],
    }),

    // ==================== ORDER DARI CHAT ====================
    listWhatsAppOrders: builder.query<WhatsAppOrderListOutput, WhatsAppOrderQueryParams | void>({
      query: (params) => ({
        url: "whatsapp/orders",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppOrder", id: "LIST" }],
    }),

    confirmWhatsAppOrder: builder.mutation<WhatsAppOrderResponse, number>({
      query: (id) => ({
        url: `whatsapp/orders/${id}/confirm`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppOrder", id },
        { type: "WhatsAppOrder", id: "LIST" },
      ],
    }),

    cancelWhatsAppOrder: builder.mutation<WhatsAppOrderResponse, number>({
      query: (id) => ({
        url: `whatsapp/orders/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppOrder", id },
        { type: "WhatsAppOrder", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useListTemplatesQuery,
  useGetTemplateQuery,
  useCreateTemplateMutation,
  useUpdateTemplateMutation,
  useDeleteTemplateMutation,
  useListBroadcastsQuery,
  useGetBroadcastQuery,
  useCreateBroadcastMutation,
  useDeleteBroadcastMutation,
  useSendBroadcastMutation,
  useCancelBroadcastMutation,
  useListBroadcastRecipientsQuery,
  useListCampaignsQuery,
  useGetCampaignQuery,
  useCreateCampaignMutation,
  useDeleteCampaignMutation,
  useSendCampaignMutation,
  useCancelCampaignMutation,
  useListCampaignRecipientsQuery,
  useListRemindersQuery,
  useGetReminderQuery,
  useCreateReminderMutation,
  useUpdateReminderMutation,
  useDeleteReminderMutation,
  useSendReminderMutation,
  useCancelReminderMutation,
  useListWhatsAppOrdersQuery,
  useConfirmWhatsAppOrderMutation,
  useCancelWhatsAppOrderMutation,
} = whatsappMessagingApi;

export type { BroadcastData, CampaignData, ReminderData, TemplateData, WhatsAppOrderData };
