import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight } from '@phosphor-icons/react/ArrowRight';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

const schema = z.object({
  email:    z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const inputCls = (hasError) =>
  `w-full bg-gray-50 dark:bg-neutral-800 border ${
    hasError ? 'border-red-500' : 'border-gray-300 dark:border-neutral-700'
  } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors`;

export default function Login() {
  const navigate = useNavigate();
  const login    = useAuthStore((s) => s.login);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await login(data);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Login failed');
    }
  };

  return (
    <>
      <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Welcome back</h1>
      <p className="text-gray-500 dark:text-neutral-400 text-sm mb-6">Sign in to your account</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Email
          </label>
          <div className="relative">

            <input
              id="email"
              {...register('email')}
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              className={inputCls(!!errors.email)}
            />
          </div>
          {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Password
          </label>
          <div className="relative">

            <input
              id="password"
              {...register('password')}
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              className={inputCls(!!errors.password)}
            />
          </div>
          {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg transition-colors mt-2"
        >
          {isSubmitting ? 'Signing in…' : 'Sign In'}
          {isSubmitting ? <CircleNotch size={16} className="animate-spin" /> : <ArrowRight size={16} />}
        </button>
      </form>

      <p className="text-center text-gray-500 dark:text-neutral-400 text-sm mt-6">
        Don't have an account?{' '}
        <Link to="/signup" className="text-primary-500 hover:text-primary-400 font-medium transition-colors">
          Sign up
        </Link>
      </p>
    </>
  );
}
