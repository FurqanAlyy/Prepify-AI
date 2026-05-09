import { create } from 'zustand';
import toast from 'react-hot-toast';
import { signupApi, loginApi, logoutApi, getMeApi } from '../api/authApi';

/**
 * Global auth store — single source of truth for authentication state.
 * isLoading starts true so the app waits for checkAuth() on mount before
 * rendering protected routes (prevents flicker to /login on refresh).
 */
const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  signup: async (data) => {
    const res = await signupApi(data);
    const { user, token } = res.data;
    localStorage.setItem('token', token);
    set({ user, isAuthenticated: true });
    toast.success(`Welcome to Prepify AI, ${user.name.split(' ')[0]}!`);
    return user;
  },

  login: async (data) => {
    const res = await loginApi(data);
    const { user, token } = res.data;
    localStorage.setItem('token', token);
    set({ user, isAuthenticated: true });
    toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    return user;
  },

  logout: async () => {
    try {
      await logoutApi();
    } catch {
      // Always clear local state even if the server request fails
    }
    localStorage.removeItem('token');
    set({ user: null, isAuthenticated: false });
    toast.success('Logged out successfully');
  },

  /**
   * Restore session on app mount using the stored cookie/token.
   * Always sets isLoading: false when done — components depend on this.
   */
  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const res = await getMeApi();
      set({ user: res.data.user, isAuthenticated: true });
    } catch {
      localStorage.removeItem('token');
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useAuthStore;
