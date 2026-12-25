import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User } from '@phosphor-icons/react/User';
import { LockKey } from '@phosphor-icons/react/LockKey';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import { Check } from '@phosphor-icons/react/Check';
import { FileText } from '@phosphor-icons/react/FileText';
import { Microphone } from '@phosphor-icons/react/Microphone';
import { Target } from '@phosphor-icons/react/Target';
import { CalendarCheck } from '@phosphor-icons/react/CalendarCheck';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { updateProfileApi, changePasswordApi } from '../api/authApi';
import { getOverviewApi } from '../api/analyticsApi';
import { useEffect } from 'react';

// ── Schemas ───────────────────────────────────────────────────────────────────

const nameSchema = z.object({
  name: z.string().trim().min(2, 'At least 2 characters').max(50, 'At most 50 characters'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword:     z.string().min(8, 'At least 8 characters').regex(/[A-Z]/, 'One uppercase letter').regex(/[0-9]/, 'One number'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ── Helpers ───────────────────────────────────────────────────────────────────

const inputCls = (hasError) =>
  `w-full bg-gray-50 dark:bg-neutral-800 border ${
    hasError ? 'border-red-500' : 'border-gray-300 dark:border-neutral-700'
  } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-500 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors`;

function Section({ title, children }) {
  return (
    <div className="bg-surface border border-gray-200 dark:border-neutral-800 rounded-xl p-6">
      <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">{title}</h2>
      {children}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Profile() {
  const { user, checkAuth } = useAuthStore();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    getOverviewApi().then((r) => setOverview(r.data.overview)).catch(() => {});
  }, []);

  // ── Name form ──────────────────────────────────────────────────────────────

  const nameForm = useForm({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user?.name ?? '' },
  });

  const onNameSubmit = async (data) => {
    try {
      await updateProfileApi(data);
      await checkAuth(); // refresh user in store
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    }
  };

  // ── Password form ──────────────────────────────────────────────────────────

  const pwForm = useForm({ resolver: zodResolver(passwordSchema) });

  const onPasswordSubmit = async (data) => {
    try {
      await changePasswordApi({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      pwForm.reset();
      toast.success('Password changed successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    }
  };

  const avatarInitial = user?.name?.charAt(0).toUpperCase() ?? 'U';

  return (
    <div className="animate-fade-in max-w-2xl mx-auto space-y-5">

      {/* ── Header ── */}
      <div className="bg-surface border border-gray-200 dark:border-neutral-800 rounded-xl p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-primary-600 flex items-center justify-center text-2xl font-bold text-white shrink-0">
          {avatarInitial}
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{user?.name}</h1>
          <p className="text-gray-500 dark:text-neutral-400 text-sm">{user?.email}</p>
          <p className="text-gray-400 dark:text-neutral-600 text-xs mt-1">
            Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
          </p>
        </div>
      </div>

      {/* ── Stats ── */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Sessions',    value: overview.totalSessions,        icon: FileText, color: 'text-primary-400', bg: 'bg-primary-400/10' },
            { label: 'Avg Score',   value: overview.avgMatchScore != null ? `${Math.round(overview.avgMatchScore)}%` : '—', icon: Target, color: 'text-secondary-400', bg: 'bg-secondary-400/10' },
            { label: 'Questions',   value: overview.totalQuestionsAnswered, icon: Microphone, color: 'text-accent-400', bg: 'bg-accent-400/10' },
            { label: 'Day Streak',  value: `${overview.streakDays}d`,    icon: CalendarCheck, color: 'text-orange-400', bg: 'bg-orange-400/10' },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="bg-surface border border-gray-200 dark:border-neutral-800 rounded-xl p-4 text-center">
              <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center mx-auto mb-2`}>
                <Icon size={16} className={color} />
              </div>
              <div className="text-lg font-bold text-gray-900 dark:text-white">{value ?? '—'}</div>
              <div className="text-xs text-gray-400 dark:text-neutral-500">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Edit name ── */}
      <Section title="Edit Profile">
        <form onSubmit={nameForm.handleSubmit(onNameSubmit)} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
              <input
                id="profile-name"
                {...nameForm.register('name')}
                type="text"
                className={`pl-9 ${inputCls(!!nameForm.formState.errors.name)}`}
              />
            </div>
            {nameForm.formState.errors.name && (
              <p className="mt-1.5 text-xs text-red-500">{nameForm.formState.errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
              Email
            </label>
            <input
              value={user?.email ?? ''}
              readOnly
              className="w-full bg-gray-100 dark:bg-neutral-800/50 border border-gray-200 dark:border-neutral-700 text-gray-500 dark:text-neutral-500 rounded-lg px-4 py-2.5 text-sm cursor-not-allowed"
            />
            <p className="mt-1 text-xs text-gray-400 dark:text-neutral-600">Email cannot be changed</p>
          </div>

          <button
            type="submit"
            disabled={nameForm.formState.isSubmitting}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-60 text-white font-semibold px-5 py-2 rounded-lg text-sm transition-colors"
          >
            {nameForm.formState.isSubmitting
              ? <CircleNotch size={15} className="animate-spin" />
              : <Check size={15} />}
            {nameForm.formState.isSubmitting ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </Section>

      {/* ── Change password ── */}
      <Section title="Change Password">
        <form onSubmit={pwForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
          {[
            { id: 'currentPassword', label: 'Current Password', placeholder: '••••••••', field: 'currentPassword' },
            { id: 'newPassword',     label: 'New Password',     placeholder: 'Min. 8 chars, 1 uppercase, 1 number', field: 'newPassword' },
            { id: 'confirmPassword', label: 'Confirm New Password', placeholder: '••••••••', field: 'confirmPassword' },
          ].map(({ id, label, placeholder, field }) => (
            <div key={id}>
              <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
                {label}
              </label>
              <div className="relative">
                <LockKey size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
                <input
                  id={id}
                  {...pwForm.register(field)}
                  type="password"
                  placeholder={placeholder}
                  autoComplete={field === 'currentPassword' ? 'current-password' : 'new-password'}
                  className={`pl-9 ${inputCls(!!pwForm.formState.errors[field])}`}
                />
              </div>
              {pwForm.formState.errors[field] && (
                <p className="mt-1.5 text-xs text-red-500">{pwForm.formState.errors[field].message}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={pwForm.formState.isSubmitting}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-60 text-white font-semibold px-5 py-2 rounded-lg text-sm transition-colors"
          >
            {pwForm.formState.isSubmitting
              ? <CircleNotch size={15} className="animate-spin" />
              : <LockKey size={15} />}
            {pwForm.formState.isSubmitting ? 'Changing…' : 'Change Password'}
          </button>
        </form>
      </Section>
    </div>
  );
}
