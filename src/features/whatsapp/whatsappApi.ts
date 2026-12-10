import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ConnectResult,
  CreateSessionDto,
  MessageLogListResponse,
  MessageLogParams,
  MessageResponse,
  SendMessageDto,
  SendReceiptArgs,
  SendResult,
  SessionListParams,
  SessionListResponse,
  SessionResponse,
  SessionStatusResponse,
  SettingResponse,
  UpdateSessionArgs,
  UpdateSettingDto,
  WhatsAppStoreSetting,
} from "../../types/dto_whatsapp";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
//
// Integrasi WhatsApp: manajemen akun per toko, QR lewat WebSocket, pengiriman
// struk/pesan, riwayat, dan pengaturan notifikasi.
export const whatsappApi = createApi({
  reducerPath: "whatsappApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["WhatsAppSession", "WhatsAppLog", "WhatsAppSetting"],
  keepUnusedDataFor: 30,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /whatsapp/sessions
    listSessions: builder.query<SessionListResponse, SessionListParams | void>({
      query: (params) => ({
        url: "whatsapp/sessions",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "WhatsAppSession" as const,
                id,
              })),
              { type: "WhatsAppSession", id: "LIST" },
            ]
          : [{ type: "WhatsAppSession", id: "LIST" }],
    }),

    // GET /whatsapp/sessions/{id}
    getSession: builder.query<SessionResponse, number>({
      query: (id) => `whatsapp/sessions/${id}`,
      providesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
      ],
    }),

    // POST /whatsapp/sessions
    createSession: builder.mutation<SessionResponse, CreateSessionDto>({
      query: (body) => ({
        url: "whatsapp/sessions",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppSession", id: "LIST" }],
    }),

    // PUT /whatsapp/sessions/{id}
    updateSession: builder.mutation<SessionResponse, UpdateSessionArgs>({
      query: ({ id, ...body }) => ({
        url: `whatsapp/sessions/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "WhatsAppSession", id },
        { type: "WhatsAppSession", id: "LIST" },
      ],
    }),

    // DELETE /whatsapp/sessions/{id}
    deleteSession: builder.mutation<MessageResponse, number>({
      query: (id) => ({
        url: `whatsapp/sessions/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "WhatsAppSession", id: "LIST" }],
    }),

    // POST /whatsapp/sessions/{id}/connect
    connectSession: builder.mutation<ConnectResult, number>({
      query: (id) => ({
        url: `whatsapp/sessions/${id}/connect`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
        { type: "WhatsAppSession", id: "LIST" },
      ],
    }),

    // POST /whatsapp/sessions/{id}/disconnect
    disconnectSession: builder.mutation<MessageResponse, number>({
      query: (id) => ({
        url: `whatsapp/sessions/${id}/disconnect`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
      ],
    }),

    // POST /whatsapp/sessions/{id}/logout
    logoutSession: builder.mutation<MessageResponse, number>({
      query: (id) => ({
        url: `whatsapp/sessions/${id}/logout`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
        { type: "WhatsAppSession", id: "LIST" },
      ],
    }),

    // POST /whatsapp/sessions/{id}/restart
    restartSession: builder.mutation<ConnectResult, number>({
      query: (id) => ({
        url: `whatsapp/sessions/${id}/restart`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
        { type: "WhatsAppSession", id: "LIST" },
      ],
    }),

    // GET /whatsapp/sessions/{id}/status
    getSessionStatus: builder.query<SessionStatusResponse, number>({
      query: (id) => `whatsapp/sessions/${id}/status`,
      providesTags: (_result, _error, id) => [
        { type: "WhatsAppSession", id },
      ],
    }),

    // POST /stores/{storeId}/whatsapp/send-receipt/{transactionId}
    sendReceipt: builder.mutation<SendResult, SendReceiptArgs>({
      query: ({ storeId, transactionId, body }) => ({
        url: `stores/${storeId}/whatsapp/send-receipt/${transactionId}`,
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppLog", id: "LIST" }],
    }),

    // POST /whatsapp/send-message
    sendMessage: builder.mutation<SendResult, SendMessageDto>({
      query: (body) => ({
        url: "whatsapp/send-message",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "WhatsAppLog", id: "LIST" }],
    }),

    // GET /whatsapp/message-logs
    listLogs: builder.query<MessageLogListResponse, MessageLogParams | void>({
      query: (params) => ({
        url: "whatsapp/message-logs",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "WhatsAppLog", id: "LIST" }],
    }),

    // GET /stores/{storeId}/whatsapp/settings
    getSettings: builder.query<SettingResponse, number>({
      query: (storeId) => `stores/${storeId}/whatsapp/settings`,
      providesTags: (_result, _error, storeId) => [
        { type: "WhatsAppSetting", id: storeId },
      ],
    }),

    // PUT /stores/{storeId}/whatsapp/settings
    updateSettings: builder.mutation<
      SettingResponse,
      { storeId: number; body: UpdateSettingDto }
    >({
      query: ({ storeId, body }) => ({
        url: `stores/${storeId}/whatsapp/settings`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { storeId }) => [
        { type: "WhatsAppSetting", id: storeId },
        { type: "WhatsAppSession", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useListSessionsQuery,
  useGetSessionQuery,
  useCreateSessionMutation,
  useUpdateSessionMutation,
  useDeleteSessionMutation,
  useConnectSessionMutation,
  useDisconnectSessionMutation,
  useLogoutSessionMutation,
  useRestartSessionMutation,
  useGetSessionStatusQuery,
  useSendReceiptMutation,
  useSendMessageMutation,
  useListLogsQuery,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
} = whatsappApi;

export type { WhatsAppStoreSetting };
