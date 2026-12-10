import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  BroadcastNotificationPayload,
  BroadcastNotificationResponse,
  NotificationListParams,
  NotificationListResponse,
  NotificationMessageResponse,
  UnreadCountResponse,
} from "../../types/dto_notification";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
//
// Notification center untuk seluruh user yang sudah login. Setiap user hanya
// melihat notifikasi miliknya sendiri; notifikasi dibuat otomatis oleh backend
// saat ada aktivitas platform atau tindak lanjut pengaduan.
export const notificationApi = createApi({
  reducerPath: "notificationApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Notification"],
  keepUnusedDataFor: 30,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /notifications?page=1&page_size=10&unread_only=false
    getNotifications: builder.query<
      NotificationListResponse,
      NotificationListParams | void
    >({
      query: (params) => ({
        url: "notifications",
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "Notification" as const,
                id,
              })),
              { type: "Notification", id: "LIST" },
              { type: "Notification", id: "UNREAD" },
            ]
          : [
              { type: "Notification", id: "LIST" },
              { type: "Notification", id: "UNREAD" },
            ],
    }),

    // GET /notifications/unread-count
    getUnreadCount: builder.query<UnreadCountResponse, void>({
      query: () => ({ url: "notifications/unread-count" }),
      providesTags: [{ type: "Notification", id: "UNREAD" }],
    }),

    // PATCH /notifications/{id}/read
    markNotificationRead: builder.mutation<NotificationMessageResponse, number>({
      query: (id) => ({
        url: `notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Notification", id },
        { type: "Notification", id: "LIST" },
        { type: "Notification", id: "UNREAD" },
      ],
    }),

    // POST /notifications/read-all
    markAllNotificationsRead: builder.mutation<
      NotificationMessageResponse,
      void
    >({
      query: () => ({
        url: "notifications/read-all",
        method: "POST",
      }),
      invalidatesTags: [
        { type: "Notification", id: "LIST" },
        { type: "Notification", id: "UNREAD" },
      ],
    }),

    // POST /super-admin/notifications/broadcast (SUPER_ADMIN)
    broadcastNotification: builder.mutation<
      BroadcastNotificationResponse,
      BroadcastNotificationPayload
    >({
      query: (body) => ({
        url: "super-admin/notifications/broadcast",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Notification", id: "LIST" },
        { type: "Notification", id: "UNREAD" },
      ],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useBroadcastNotificationMutation,
} = notificationApi;
