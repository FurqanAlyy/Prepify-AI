import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import ThemeToggle from '../common/ThemeToggle';
import useAuthStore from '../../store/authStore';

const PAGE_TITLES = {
  '/dashboard':    'Dashboard',
  '/sessions':     'Sessions',
  '/sessions/new': 'New Session',
  '/history':      'History',
  '/interview':    'Interview',
  '/ats':          'ATS Optimizer',
  '/analytics':    'Analytics',
  '/profile':      'Profile',
};

function getTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith('/sessions/') && pathname.endsWith('/interview')) return 'Interview Session';
  if (pathname.startsWith('/sessions/')) return 'Session Detail';
  if (pathname.startsWith('/ats/')) return 'ATS Detail';
  return '';
}

export default function MainLayout() {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);

  const [collapsed, setCollapsed]   = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const avatarInitial = user?.name?.charAt(0).toUpperCase() ?? 'U';

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-neutral-950 overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main content — offset by sidebar width on desktop */}
      <div
        className={[
          'flex-1 flex flex-col overflow-hidden min-w-0',
          'transition-all duration-300',
          collapsed ? 'lg:ml-16' : 'lg:ml-64',
        ].join(' ')}
      >
        {/* Topbar */}
        <header className="h-16 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 flex items-center justify-between px-4 lg:px-6 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-500 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            {getTitle(pathname) && (
              <h1 className="text-sm font-semibold text-gray-500 dark:text-neutral-400">
                {getTitle(pathname)}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div
              className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-sm font-bold text-white select-none"
              aria-hidden="true"
            >
              {avatarInitial}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
