'use client';

import React from 'react';
import Modal from '@/components/common/Modal';
import { formatCurrency, formatDate } from '@/utils/formatters';
import {
  User,
  Mail,
  Phone,
  Building2,
  Shield,
  Calendar,
  Clock,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';

export default function UserDetailsModal({ isOpen, onClose, user }) {
  if (!user) return null;

  const getStatusBadge = (status) => {
    const s = (status || 'Active').toLowerCase();
    if (s === 'active') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> Active
        </span>
      );
    }
    if (s === 'suspended') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" /> Suspended
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        Inactive
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const r = (role || 'Customer').toLowerCase();
    if (r === 'admin') {
      return (
        <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
          Administrator
        </span>
      );
    }
    if (r === 'manager') {
      return (
        <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
          Manager
        </span>
      );
    }
    if (r === 'support') {
      return (
        <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
          Support Specialist
        </span>
      );
    }
    return (
      <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        Customer
      </span>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="User Profile & Activity Details"
      maxWidth="max-w-xl"
    >
      <div className="space-y-6">
        {/* User Profile Header */}
        <div className="flex items-center gap-4 rounded-3xl bg-zinc-50 p-4 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800">
          <img
            src={user.avatar || `https://placehold.co/100x100/18181b/ffffff?text=${user.fullName[0]}`}
            alt={user.fullName}
            className="h-16 w-16 rounded-2xl object-cover bg-zinc-200 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 shadow-xs"
          />
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-extrabold text-base text-zinc-900 dark:text-white truncate">
                {user.fullName}
              </h3>
              {getStatusBadge(user.status)}
            </div>
            <p className="text-xs text-zinc-500 truncate flex items-center gap-1.5">
              <Mail className="h-3 w-3" /> {user.email}
            </p>
            <div className="pt-1">{getRoleBadge(user.role)}</div>
          </div>
        </div>

        {/* User Info Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border border-zinc-200/80 p-3.5 dark:border-zinc-800 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Department
            </span>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-zinc-400" />
              {user.department || 'Consumer'}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 p-3.5 dark:border-zinc-800 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Phone Number
            </span>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-zinc-400" />
              {user.phone || 'N/A'}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 p-3.5 dark:border-zinc-800 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Joined Date
            </span>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
              {formatDate(user.createdAt)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 p-3.5 dark:border-zinc-800 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Last Login
            </span>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
            </p>
          </div>
        </div>

        {/* Financial & Activity Summary */}
        <div className="rounded-3xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/40 space-y-3">
          <h4 className="font-bold text-xs text-zinc-900 dark:text-white uppercase tracking-wider">
            Lifetime Activity Metrics
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-zinc-500">Orders Placed</span>
              <p className="text-lg font-black text-zinc-900 dark:text-white font-mono mt-0.5">
                {user.ordersCount || 0} orders
              </p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Lifetime Total Spent</span>
              <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                {formatCurrency(user.totalSpent || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 bg-white px-5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            Close Details
          </button>
        </div>
      </div>
    </Modal>
  );
}
