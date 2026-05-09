import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Brain, LayoutDashboard, Plus, Clock, Zap, BarChart2,
  UserCircle, LogOut, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';

const navLinks = [
  { to: '/dashboard',    label: 'Dashboard',    icon: LayoutDashboard },
  { to: '/sessions/new', label: 'New Session',  icon: Plus },
  { to: '/history',      label: 'History',      icon: Clock },
  { to: '/ats',          label: 'ATS Optimizer', icon: Zap },
  { to: '/analytics',    label: 'Analytics',    icon: BarChart2 },
  { to: '/profile',      label: 'Profile',      icon: UserCircle },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const isActive = (to) => {
    if (to === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(to);
  };

  const avatarInitial = user?.name?.charAt(0).toUpperCase() ?? 'U';

  return (
    <aside
      className={[
        // Base — fixed overlay that slides from left
        'fixed inset-y-0 left-0 z-30 flex flex-col',
        'bg-white dark:bg-neutral-900',
        'border-r border-gray-200 dark:border-neutral-800',
        'transition-all duration-300',
        // Mobile width / desktop width
        collapsed ? 'w-72 lg:w-16' : 'w-72 lg:w-64',
        // Mobile: hidden off-screen when closed; desktop: always visible
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      ].join(' ')}
      aria-label="Primary navigation"
    >
      {/* ── Logo ── */}
      <div className="h-16 flex items-center gap-3 px-4 border-b border-gray-200 dark:border-neutral-800 shrink-0">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center shrink-0">
          <Brain size={18} className="text-white" />
        </div>
        {!collapsed && (
          <span className="text-lg font-semibold text-gray-900 dark:text-white truncate lg:block hidden">
            Prepify AI
          </span>
        )}
        {/* Always show on mobile */}
        <span className="text-lg font-semibold text-gray-900 dark:text-white truncate lg:hidden">
          Prepify AI
        </span>
        {/* Mobile close button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="ml-auto lg:hidden p-1 text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-neutral-300 transition-colors"
          aria-label="Close navigation"
        >
          <X size={20} />
        </button>
      </div>

      {/* ── Nav links ── */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1" role="navigation">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? label : undefined}
              className={[
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                collapsed ? 'lg:justify-center' : '',
                active
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-600 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800 hover:text-gray-900 dark:hover:text-neutral-100',
              ].join(' ')}
            >
              <Icon size={18} className="shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ── User + logout ── */}
      <div className="p-3 border-t border-gray-200 dark:border-neutral-800 space-y-1 shrink-0">
        <button
          onClick={handleLogout}
          aria-label="Log out"
          title={collapsed ? 'Log out' : undefined}
          className={[
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
            'text-gray-500 dark:text-neutral-500 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400',
            collapsed ? 'lg:justify-center' : '',
          ].join(' ')}
        >
          <LogOut size={18} className="shrink-0" />
          <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
        </button>

        <div className={[
          'flex items-center gap-3 px-3 py-2',
          collapsed ? 'lg:justify-center' : '',
        ].join(' ')}>
          <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {avatarInitial}
          </div>
          <div className={['min-w-0', collapsed ? 'lg:hidden' : ''].join(' ')}>
            <p className="text-xs font-medium text-gray-900 dark:text-neutral-200 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 dark:text-neutral-500 truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* ── Desktop collapse toggle ── */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="hidden lg:flex absolute -right-3 top-[4.5rem] w-6 h-6 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-full items-center justify-center text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:hover:text-neutral-300 shadow-sm transition-colors"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
