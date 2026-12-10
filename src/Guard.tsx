import { Navigate, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";
import { selectCurrentUser, selectIsAuthenticated, selectIsAuthInitialized } from "./features/auth/authSlice";
import LoadingPage from "./pages/loading/LoadingPage";
import { canAccess, parseRole, type NavPermission } from "./utils/roles";
import { homePathFor } from "./utils/navigation";

/**
 * Guard login. `page` opsional: halaman hanya boleh dibuka role yang
 * diizinkan (cerminan `role_guard` di backend). Role lain diarahkan ke
 * halaman awal yang diizinkan untuknya.
 */
export default function ProtectedRoute({ page }: { page?: NavPermission }) {
  const location = useLocation();
  const isInitialized = useSelector(selectIsAuthInitialized);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);

  if (!isInitialized) return <LoadingPage />;

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location }} />;
  }

  if (page) {
    // Role berasal dari data login di Redux (cookie token bersifat HttpOnly).
    const role = parseRole(user?.role);
    if (!canAccess(role, page)) {
      return <Navigate to={homePathFor(role)} replace />;
    }
  }

  return <Outlet />;
}