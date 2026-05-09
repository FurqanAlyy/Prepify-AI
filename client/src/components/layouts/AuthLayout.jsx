import { Outlet } from 'react-router-dom';
import { Brain } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950 flex items-center justify-center p-4 relative">
      {/* Theme toggle — top right */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md animate-slide-up">
        {/* Brand */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <Brain size={22} className="text-white" />
          </div>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">Prepify AI</span>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-8 shadow-sm dark:shadow-2xl">
          <Outlet />
        </div>

        <p className="text-center text-gray-400 dark:text-neutral-600 text-sm mt-6">
          AI-powered interview preparation platform
        </p>
      </div>
    </div>
  );
}
