import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import {
  clearCredentials,
  setCredentials,
  type AuthState,
  type User,
} from "./authSlice";
import { applyApiKey } from "../../utils/ApiKey";

interface RefreshResponse {
  status: string;
  message: string;
  user: User;
  token: string;
}

// VITE_API_URL = http://localhost:3030/api/web
const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth?: AuthState }).auth?.token;
    if (token) headers.set("authorization", `Bearer ${token}`);
    applyApiKey(headers);
    return headers;
  },
});

// Shared promise: banyak request 401 bersamaan hanya memicu SATU refresh.
// (Penting karena backend merotasi refresh token: token lama langsung "used".)
let refreshPromise: Promise<boolean> | null = null;

type BaseQueryApi = Parameters<typeof rawBaseQuery>[1];
type ExtraOptions = Parameters<typeof rawBaseQuery>[2];

async function doRefresh(
  api: BaseQueryApi,
  extraOptions: ExtraOptions
): Promise<boolean> {
  // Tidak ada body: refresh token dibaca backend dari cookie HttpOnly.
  const result = await rawBaseQuery(
    { url: "/auth/refresh-token", method: "POST" },
    api,
    extraOptions
  );

  const data = result.data as RefreshResponse | undefined;
  if (result.error || !data?.token) return false;

  api.dispatch(setCredentials({ user: data.user, token: data.token }));
  return true;
}

const SKIP_REAUTH = [
  "/auth/login",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/logout",
  "/auth/refresh-token",
];

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  const url = typeof args === "string" ? args : args.url;
  const shouldTryRefresh =
    result.error?.status === 401 && !SKIP_REAUTH.includes(url);

  if (shouldTryRefresh) {
    refreshPromise ??= doRefresh(api, extraOptions).finally(() => {
      refreshPromise = null;
    });

    const refreshed = await refreshPromise;

    if (refreshed) {
      // Ulangi request asli dengan access token baru.
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      // Refresh gagal / kedaluwarsa -> sesi berakhir.
      api.dispatch(clearCredentials());
    }
  }

  return result;
};