import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { applyApiKey } from "../../utils/ApiKey";

export interface RegisterRequest {
  addres_store: string;
  email: string;
  full_name: string;
  logo_store: string;
  name_store: string;
  number_store: string;
  password: string;
}

export interface RegisterResponse {
  status?: string;
  message?: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface EmailVerificationResponse {
  status?: string;
  message?: string;
}

// API terpisah tanpa auth: register & verifikasi email bersifat publik
// sehingga tidak mengirim header Authorization.
export const registerApi = createApi({
  reducerPath: "registerApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL,
    prepareHeaders: (headers) => applyApiKey(headers),
  }),
  endpoints: (builder) => ({
    // Sesuaikan url dengan endpoint register di backend Anda.
    register: builder.mutation<RegisterResponse, RegisterRequest>({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
    }),

    verifyEmail: builder.mutation<EmailVerificationResponse, VerifyEmailRequest>({
      query: (body) => ({
        url: "/auth/verify-email",
        method: "POST",
        body,
      }),
    }),

    resendVerification: builder.mutation<
      EmailVerificationResponse,
      ResendVerificationRequest
    >({
      query: (body) => ({
        url: "/auth/resend-verification",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useRegisterMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
} = registerApi;
