import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import useAuthStore from './store/authStore';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';

import MainLayout from './components/layouts/MainLayout';
import AuthLayout from './components/layouts/AuthLayout';
import LoadingScreen from './components/common/LoadingScreen';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';

import Sessions from './pages/Sessions';
import NewSession from './pages/NewSession';
import SessionDetail from './pages/SessionDetail';
import Interview from './pages/Interview';
import InterviewSession from './pages/InterviewSession';
import ATSOptimizer from './pages/ATSOptimizer';
import ATSDetail from './pages/ATSDetail';

import Profile from './pages/Profile';
import History from './pages/History';

const Dashboard = lazy(() => import('./pages/Dashboard'));

const Analytics = lazy(() => import('./pages/Analytics'));

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  // Restore session on mount — sets isLoading: false when done
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          success: { iconTheme: { primary: 'var(--chart-earth)', secondary: 'rgb(var(--surface))' } },
          style: {
            background: 'rgb(var(--surface))',
            color: 'rgb(var(--ink))',
            border: '1px solid rgb(var(--line))',
            borderRadius: '10px',
            fontSize: '14px',
          },
        }}
      />
      <Suspense fallback={<LoadingScreen />}><Routes>
        {/* Public-only routes — redirect to /dashboard if already logged in */}
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login"  element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
        </Route>

        {/* Protected routes — redirect to /login if not authenticated */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/"                element={<Home />} />
            <Route path="/dashboard"       element={<Dashboard />} />
            <Route path="/sessions"                    element={<Sessions />} />
            <Route path="/sessions/new"                element={<NewSession />} />
            <Route path="/sessions/:id"                element={<SessionDetail />} />
            <Route path="/sessions/:id/interview"      element={<InterviewSession />} />
            <Route path="/interview"                   element={<Interview />} />
            <Route path="/ats"                         element={<ATSOptimizer />} />
            <Route path="/ats/:id"                     element={<ATSDetail />} />
            <Route path="/analytics"                   element={<Analytics />} />
            <Route path="/profile"                     element={<Profile />} />
            <Route path="/history"                     element={<History />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense>
    </Router>
  );
}
