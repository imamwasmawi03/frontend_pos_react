
import {
  fetchBaseQuery,
  type BaseQueryApi,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { applyApiKey } from "../../utils/ApiKey";

const AUTH_ROUTE_PREFIX = "auth/";
const SIGNIN_PATH = "/signin";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
  prepareHeaders: (headers) => applyApiKey(headers),
});

const getUrl = (args: string | FetchArgs): string => {
  const url = typeof args === "string" ? args : args.url;
  return url.replace(/^\/+/, "");
};

// Single refresh process for concurrent 401 requests.
let refreshPromise: Promise<boolean> | null = null;

const doRefresh = async (
  api: BaseQueryApi,
  extra: {}
): Promise<boolean> => {
  const result = await rawBaseQuery(
    {
      url: "auth/refresh-token",
      method: "POST",
      responseHandler: "text",
    },
    api,
    extra
  );

  return !result.error;
};

const refreshOnce = (
  api: BaseQueryApi,
  extra: {}
): Promise<boolean> => {
  if (!refreshPromise) {
    refreshPromise = doRefresh(api, extra).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);

  const url = getUrl(args);
  const isAuthRoute = url.startsWith(AUTH_ROUTE_PREFIX);

  if (result.error?.status === 401 && !isAuthRoute) {
    const refreshed = await refreshOnce(api, extra);

    if (refreshed) {
      // Retry original request using the new HttpOnly cookies.
      result = await rawBaseQuery(args, api, extra);
    } else {
      // Refresh failed: clear session through backend.
      await rawBaseQuery(
        {
          url: "auth/logout",
          method: "POST",
          responseHandler: "text",
        },
        api,
        extra
      );

      if (window.location.pathname !== SIGNIN_PATH) {
        window.location.assign(SIGNIN_PATH);
      }
    }
  }

  return result;
};
