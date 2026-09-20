import { createContext, useContext, useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import { fetchMe } from "../../services/api";

/** Revalidates any stored token once at app boot. */
export function AuthBoot({ children }) {
  const token = useAuthStore((s) => s.token);
  const authReady = useAuthStore((s) => s.authReady);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const setAuth = useAuthStore.getState().setAuth;
      const logout = useAuthStore.getState().logout;
      const setReady = useAuthStore.getState().setReady;
      if (!useAuthStore.getState().token) {
        setReady();
        return;
      }
      try {
        const res = await fetchMe();
        if (!cancelled) setAuth(res.user, useAuthStore.getState().token);
      } catch {
        if (!cancelled) logout(); // stale / revoked token
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!authReady && token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-porcelain text-olive-leaf">
        Loading…
      </div>
    );
  }
  return children;
}

/** Any logged-in user. Redirects to /login otherwise. */
export function ProtectedRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.authReady);
  const location = useLocation();
  if (!authReady) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Only the given roles. Others bounce to home. */
export function RoleRoute({ roles, children }) {
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.authReady);
  const location = useLocation();
  if (!authReady) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
