'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';
import { Lock, Mail, Loader2, Shield, User, Eye, EyeOff } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const userProfile = await login(data.email, data.password);
      const isUserAdmin =
        userProfile?.role?.toLowerCase() === 'admin' ||
        userProfile?.email?.toLowerCase() === 'admin@ecommerce.com' ||
        (Array.isArray(userProfile?.roles) &&
          userProfile.roles.some((r) => r?.toLowerCase() === 'admin'));

      if (isUserAdmin) {
        router.push(redirectPath !== '/' ? redirectPath : '/admin');
      } else {
        router.push(redirectPath);
      }
    } catch (err) {
      // Error handled by AuthContext toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillAdmin = () => {
    setValue('email', 'admin@ecommerce.com');
    setValue('password', 'Admin@123456');
  };

  const fillUser = () => {
    setValue('email', 'customer@ecommerce.com');
    setValue('password', 'Customer@123456');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/30">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Sign In to Danfe<span className="text-emerald-600 dark:text-emerald-400">Shop</span>
          </h1>
          <p className="text-xs text-zinc-500">
            Enter your credentials to access your account & cart
          </p>
        </div>

        {/* Quick Demo Credentials Pill Bar */}
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 dark:border-emerald-950/60 dark:bg-emerald-950/30 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
            Quick Demo Fill:
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={fillAdmin}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition"
            >
              <Shield className="h-3.5 w-3.5" />
              Seeded Admin
            </button>
            <button
              type="button"
              onClick={fillUser}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
            >
              <User className="h-3.5 w-3.5" />
              Sample User
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                id="login-email"
                placeholder="alice@example.com"
                {...register('email', {
                  required: 'Email address is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
                className="w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
            </div>
            {errors.email && (
              <p className="mt-1 text-[11px] font-medium text-rose-500">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                placeholder="••••••••"
                {...register('password', {
                  required: 'Password is required',
                  minLength: {
                    value: 6,
                    message: 'Password must be at least 6 characters',
                  },
                })}
                className="w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-10 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] font-medium text-rose-500">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            id="login-submit-btn"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/30 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 transition"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-zinc-500">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/register"
            id="register-link"
            className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-zinc-500">
          Loading sign in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
