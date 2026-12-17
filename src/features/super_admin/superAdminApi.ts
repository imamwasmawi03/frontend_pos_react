import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  ConfirmSubscriptionResponse,
  RegisteredStoreParams,
  RegisteredStoresResponse,
  RegistrantParams,
  RegistrantsResponse,
  SubscriberParams,
  SubscribersResponse,
  SuperAdminSummaryResponse,
  SystemMonitoringResponse,
  TransactionOverviewResponse,
} from "../../types/dto_super_admin";
import type {
  DatabaseBackupDeletedResponse,
  DatabaseBackupListResponse,
  DatabaseBackupResponse,
} from "../../types/dto_database_backup";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

// VITE_API_URL = http://localhost:3030/api/web
//
// Khusus SUPER_ADMIN. Cache singkat karena data platform berubah ketika ada
// pendaftar atau toko baru.
export const superAdminApi = createApi({
  reducerPath: "superAdminApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["SuperAdmin", "DatabaseBackup"],
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // GET /super-admin/summary
    getSummary: builder.query<SuperAdminSummaryResponse, void>({
      query: () => ({ url: "super-admin/summary" }),
      providesTags: [{ type: "SuperAdmin", id: "SUMMARY" }],
    }),

    // GET /super-admin/registrants?page=1&page_size=10&search=&status=
    getRegistrants: builder.query<
      RegistrantsResponse,
      RegistrantParams | void
    >({
      query: (params) => ({
        url: "super-admin/registrants",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "SuperAdmin", id: "REGISTRANTS" }],
    }),

    // GET /super-admin/stores?page=1&page_size=10&search=
    getRegisteredStores: builder.query<
      RegisteredStoresResponse,
      RegisteredStoreParams | void
    >({
      query: (params) => ({
        url: "super-admin/stores",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "SuperAdmin", id: "STORES" }],
    }),

    // GET /super-admin/subscribers?page=1&page_size=10&search=&status=
    getSubscribers: builder.query<SubscribersResponse, SubscriberParams | void>({
      query: (params) => ({
        url: "super-admin/subscribers",
        params: params ?? undefined,
      }),
      providesTags: [{ type: "SuperAdmin", id: "SUBSCRIBERS" }],
    }),

    // PATCH /super-admin/subscriptions/{id}/confirm
    // Tandai tagihan langganan lunas & aktifkan paketnya.
    confirmSubscription: builder.mutation<ConfirmSubscriptionResponse, number>({
      query: (id) => ({
        url: `super-admin/subscriptions/${id}/confirm`,
        method: "PATCH",
      }),
      invalidatesTags: [
        { type: "SuperAdmin", id: "SUBSCRIBERS" },
        { type: "SuperAdmin", id: "SUMMARY" },
      ],
    }),

    // GET /super-admin/transactions
    getTransactionOverview: builder.query<TransactionOverviewResponse, void>({
      query: () => ({ url: "super-admin/transactions" }),
      providesTags: [{ type: "SuperAdmin", id: "TRANSACTIONS" }],
    }),

    // GET /super-admin/system-monitoring
    getSystemMonitoring: builder.query<SystemMonitoringResponse, void>({
      query: () => ({ url: "super-admin/system-monitoring" }),
      providesTags: [{ type: "SuperAdmin", id: "SYSTEM" }],
    }),

    // GET /super-admin/database-backups
    getDatabaseBackups: builder.query<DatabaseBackupListResponse, void>({
      query: () => ({ url: "super-admin/database-backups" }),
      providesTags: [{ type: "DatabaseBackup", id: "LIST" }],
    }),

    // POST /super-admin/database-backups
    createDatabaseBackup: builder.mutation<DatabaseBackupResponse, void>({
      query: () => ({
        url: "super-admin/database-backups",
        method: "POST",
      }),
      invalidatesTags: [{ type: "DatabaseBackup", id: "LIST" }],
    }),

    // GET /super-admin/database-backups/{file_name}
    // Respons berupa berkas biner, bukan JSON.
    downloadDatabaseBackup: builder.mutation<Blob, string>({
      query: (fileName) => ({
        url: `super-admin/database-backups/${encodeURIComponent(fileName)}`,
        responseHandler: (response) => response.blob(),
      }),
    }),

    // DELETE /super-admin/database-backups/{file_name}
    deleteDatabaseBackup: builder.mutation<
      DatabaseBackupDeletedResponse,
      string
    >({
      query: (fileName) => ({
        url: `super-admin/database-backups/${encodeURIComponent(fileName)}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "DatabaseBackup", id: "LIST" }],
    }),
  }),
});

export const {
  useGetSummaryQuery,
  useGetRegistrantsQuery,
  useGetRegisteredStoresQuery,
  useGetSubscribersQuery,
  useConfirmSubscriptionMutation,
  useGetTransactionOverviewQuery,
  useGetSystemMonitoringQuery,
  useGetDatabaseBackupsQuery,
  useCreateDatabaseBackupMutation,
  useDownloadDatabaseBackupMutation,
  useDeleteDatabaseBackupMutation,
} = superAdminApi;
