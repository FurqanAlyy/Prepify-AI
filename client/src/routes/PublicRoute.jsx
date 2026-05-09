import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LoadingScreen from '../components/common/LoadingScreen';

/**
 * Renders the auth pages (login/signup) only for unauthenticated users.
 * Redirects authenticated users to /dashboard so they can't see login again.
 */
export default function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <LoadingScreen />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
