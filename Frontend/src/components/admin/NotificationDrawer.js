'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Info,
  ExternalLink,
  CheckCheck,
  Trash2,
} from 'lucide-react';

export default function NotificationDrawer({
  notifications = [],
  onClose,
  onMarkAllRead,
  onClearAll,
}) {
  const getIcon = (type) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />;
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />;
      default:
        return <Info className="h-4 w-4 text-emerald-500 shrink-0" />;
    }
  };

  return (
    <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-3xl border border-zinc-200 bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/95 z-50 animate-in fade-in slide-in-from-top-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h4 className="font-bold text-xs text-zinc-900 dark:text-white uppercase tracking-wider">
            Notifications
          </h4>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {notifications.filter((n) => n.unread).length} new
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMarkAllRead}
            title="Mark all as read"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 text-[11px]"
          >
            <CheckCheck className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClearAll}
            title="Clear all"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3 rounded-2xl my-1 transition ${
                n.unread
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                  : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{getIcon(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-xs text-zinc-900 dark:text-white truncate">
                      {n.title}
                    </p>
                    <span className="text-[10px] text-zinc-400 shrink-0 font-medium">
                      {n.time}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                  {n.link && (
                    <Link
                      href={n.link}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline mt-1.5"
                    >
                      <span>Take Action</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-zinc-400 text-xs">
            No notifications at this time.
          </div>
        )}
      </div>
    </div>
  );
}
