import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearCredentials, selectCurrentUser, selectToken } from "../features/auth/authSlice";
import { buildSession, sessionRemainingMs, type Session } from "../utils/AuthMe";
import {
  canAccess,
  canViewAllStoreData,
  isOwner,
  isSuperAdmin,
  parseRole,
  type Role,
} from "../utils/roles";

interface SessionContextValue {
  session: Session | null;
  userId: number | null;
  email: string | null;
  /** Role kanonik (`Role`), `null` bila belum login / role tak dikenal. */
  role: Role | null;
  isOwner: boolean;
  isSuperAdmin: boolean;
  /** OWNER / MANAGER / SUPER_ADMIN: melihat seluruh data dalam lingkupnya. */
  canViewAllStoreData: boolean;
  /** Cek izin halaman (cerminan role_guard backend). */
  canAccess: (page: Parameters<typeof canAccess>[1]) => boolean;
  isAuthenticated: boolean;
  clearSession: () => void; // panggil saat logout
}

const SessionContext = createContext<SessionContextValue | null>(null);

const MAX_TIMEOUT = 2_147_483_647; // batas setTimeout (~24.8 hari)

export function SessionProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();

  // Sumber kebenaran sesi: token di memori + user dari login/refresh.
  // Cookie `auth_token` bersifat HttpOnly sehingga tidak bisa dibaca di sini.
  const token = useSelector(selectToken);
  const user = useSelector(selectCurrentUser);

  const session = useMemo(
    () => buildSession(token, user ? { id: user.id, email: user.email, role: user.role } : null),
    [token, user]
  );

  const clearSession = useCallback(() => {
    dispatch(clearCredentials());
  }, [dispatch]);

  // Logout otomatis saat token kedaluwarsa.
  useEffect(() => {
    const remaining = sessionRemainingMs(session);
    if (remaining <= 0) {
      if (session) clearSession();
      return;
    }
    const t = window.setTimeout(clearSession, Math.min(remaining, MAX_TIMEOUT));
    return () => window.clearTimeout(t);
  }, [session, clearSession]);

  const value = useMemo<SessionContextValue>(() => {
    // Prioritaskan role dari JWT; fallback ke role hasil login.
    const role = parseRole(session?.role) ?? parseRole(user?.role);

    return {
      session,
      userId: session?.userId ?? null,
      email: session?.email || user?.email || null,
      role,
      isOwner: isOwner(role),
      isSuperAdmin: isSuperAdmin(role),
      canViewAllStoreData: canViewAllStoreData(role),
      canAccess: (page) => canAccess(role, page),
      isAuthenticated: Boolean(session),
      clearSession,
    };
  }, [session, user?.email, user?.role, clearSession]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession harus dipakai di dalam <SessionProvider>");
  return ctx;
}