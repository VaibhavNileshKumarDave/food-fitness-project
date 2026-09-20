import { create } from "zustand";

const TOKEN_KEY = "nutrivision_token";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);

/**
 * Global auth state. Token is mirrored to localStorage so the API
 * client can attach it as `Authorization: Bearer <token>`.
 */
const useAuthStore = create((set, get) => ({
  user: null,
  token: getStoredToken(),
  authReady: false, // false until we revalidate any stored token on boot

  setAuth: (user, token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    set({ user, token: token || get().token, authReady: true });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({ user: null, token: null, authReady: true });
  },

  setReady: () => set({ authReady: true }),

  // ── role helpers ──
  isLoggedIn: () => !!get().user,
  isSupervisor: () => {
    const r = get().user?.role;
    return r === "supervisor" || r === "administrator";
  },
  isAdmin: () => get().user?.role === "administrator",
}));

export default useAuthStore;
