import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { removeCookie } from "../../utils/Cookies";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthState {
  user: User | null;
  // Access token HANYA di memori (Redux). Tidak disimpan di cookie/localStorage.
  token: string | null;
  // false selama aplikasi masih mencoba memulihkan sesi lewat refresh cookie.
  isInitialized: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ user: User; token: string }>
    ) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isInitialized = true;
    },
    clearCredentials(state) {
      state.user = null;
      state.token = null;
    },
    setInitialized(state) {
      state.isInitialized = true;
    },
  },
});

export const { setCredentials, clearCredentials, setInitialized } =
  authSlice.actions;
export default authSlice.reducer;

// Bersihkan cookie lama buatan JavaScript dari versi sebelumnya
// (cookie refresh_token yang baru adalah HttpOnly milik backend dan tidak ikut terhapus).
// Boleh dihapus setelah beberapa rilis.
export function removeLegacyAuthCookies() {
  ["auth_token", "refresh_token", "user","store_picked"].forEach((name) =>
    removeCookie(name)
  );
}

// Selectors
type WithAuth = { auth: AuthState };
export const selectCurrentUser = (state: WithAuth) => state.auth.user;
export const selectToken = (state: WithAuth) => state.auth.token;
export const selectIsAuthInitialized = (state: WithAuth) =>
  state.auth.isInitialized;
export const selectIsAuthenticated = (state: WithAuth) =>
  Boolean(state.auth.token && state.auth.user);