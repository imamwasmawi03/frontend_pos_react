import { createApi } from "@reduxjs/toolkit/query/react";
import { clearCredentials, setCredentials, setInitialized, type User } from "./authSlice";
import { baseQueryWithReauth } from "./refreshToken";

interface LoginRequest {
  email: string;
  password: string;
}

export interface VerifyOtpRequest {
  challenge_id: string;
  otp: string;
}

export interface ResendOtpRequest {
  challenge_id: string;
}

// Langkah 1 login: backend belum mengirim token, hanya challenge OTP.
export interface LoginChallengeResponse {
  status: string;
  message: string;
  challenge_id: string;
  expires_in_seconds: number;
  email?: string;
}

// Refresh token tidak ada di body: dikirim backend lewat cookie HttpOnly.
interface SessionResponse {
  status: string;
  message: string;
  user: User;
  token: string;
}

interface LogoutResponse {
  status?: string;
  message?: string;
}

// Ubah kata sandi akun yang sedang login.
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

interface ChangePasswordResponse {
  status: string;
  message: string;
}

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    // Langkah 1: validasi email + password, lalu kirim OTP ke email.
    login: builder.mutation<LoginChallengeResponse, LoginRequest>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
    }),

    // Langkah 2: tukar challenge_id + OTP dengan access token.
    verifyOtp: builder.mutation<SessionResponse, VerifyOtpRequest>({
      query: (body) => ({
        url: "/auth/verify-otp",
        method: "POST",
        body,
      }),
    }),

    // Kirim ulang OTP; backend mengembalikan challenge_id baru.
    resendOtp: builder.mutation<LoginChallengeResponse, ResendOtpRequest>({
      query: (body) => ({
        url: "/auth/resend-otp",
        method: "POST",
        body,
      }),
    }),

    // Dipanggil sekali saat aplikasi dimuat untuk memulihkan sesi
    // dari cookie refresh_token (HttpOnly).
    refresh: builder.mutation<SessionResponse, void>({
      query: () => ({
        url: "/auth/refresh-token",
        method: "POST",
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ user: data.user, token: data.token }));
        } catch {
          // Tidak ada sesi valid -> user harus login.
        } finally {
          dispatch(setInitialized());
        }
      },
    }),

    logout: builder.mutation<LogoutResponse, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      // Apa pun hasilnya, sesi di klien tetap dibersihkan.
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // Abaikan error, tetap logout di klien.
        } finally {
          dispatch(clearCredentials());
          dispatch(authApi.util.resetApiState());
        }
      },
    }),

    // PATCH /auth/change-password
    changePassword: builder.mutation<ChangePasswordResponse, ChangePasswordRequest>({
      query: (body) => ({
        url: "/auth/change-password",
        method: "PATCH",
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useRefreshMutation,
  useLogoutMutation,
  useChangePasswordMutation,
} = authApi;