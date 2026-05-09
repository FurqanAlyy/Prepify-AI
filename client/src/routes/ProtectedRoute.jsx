import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LoadingScreen from '../components/common/LoadingScreen';

/**
 * Renders children/outlet only when authenticated.
 * Shows a full-screen loader while checkAuth() is in flight on mount.
 * Redirects to /login otherwise, preserving the intended destination.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
