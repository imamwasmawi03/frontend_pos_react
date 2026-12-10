import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { applyApiKey } from "../../utils/ApiKey";

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}

export interface PasswordResetResponse {
  status?: string;
  message?: string;
}

// API terpisah tanpa auth: endpoint reset password bersifat publik
// sehingga tidak boleh mengirim header Authorization / mencoba refresh token.
export const passwordResetApi = createApi({
  reducerPath: "passwordResetApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL,
    prepareHeaders: (headers) => applyApiKey(headers),
  }),
  endpoints: (builder) => ({
    forgotPassword: builder.mutation<
      PasswordResetResponse,
      ForgotPasswordRequest
    >({
      query: (body) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<
      PasswordResetResponse,
      ResetPasswordRequest
    >({
      query: (body) => ({
        url: "/auth/reset-password",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useForgotPasswordMutation, useResetPasswordMutation } =
  passwordResetApi;
