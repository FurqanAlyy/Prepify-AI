import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Lock, UserPlus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

const schema = z.object({
  name:     z.string().trim().min(2, 'Name must be at least 2 characters'),
  email:    z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
});

const inputCls = (hasError) =>
  `w-full bg-gray-50 dark:bg-neutral-800 border ${
    hasError ? 'border-red-500' : 'border-gray-300 dark:border-neutral-700'
  } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-500 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors`;

export default function Signup() {
  const navigate = useNavigate();
  const signup   = useAuthStore((s) => s.signup);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await signup(data);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Signup failed');
    }
  };

  return (
    <>
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Create account</h2>
      <p className="text-gray-500 dark:text-neutral-400 text-sm mb-6">Start your AI-powered interview prep</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
            <input id="name" {...register('name')} type="text" placeholder="John Doe" autoComplete="name" className={inputCls(!!errors.name)} />
          </div>
          {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Email
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
            <input id="email" {...register('email')} type="email" placeholder="you@example.com" autoComplete="email" className={inputCls(!!errors.email)} />
          </div>
          {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
            <input id="password" {...register('password')} type="password" placeholder="Min. 8 chars, 1 uppercase, 1 number" autoComplete="new-password" className={inputCls(!!errors.password)} />
          </div>
          {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg transition-colors mt-2"
        >
          {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
          {isSubmitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-gray-500 dark:text-neutral-400 text-sm mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-500 hover:text-primary-400 font-medium transition-colors">
          Sign in
        </Link>
      </p>
    </>
  );
}
