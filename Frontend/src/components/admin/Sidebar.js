'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Users,
  Package,
  Layers,
  ShoppingBag,
  Store,
  X,
  Shield,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();

  const navigationSections = [
    {
      title: 'Store Operations',
      links: [
        { name: 'Products & Stock', href: '/admin', icon: Package, exact: true },
        { name: 'Users & Roles', href: '/admin/users', icon: Users },
        { name: 'Categories', href: '/admin/categories', icon: Layers },
        { name: 'Manage Orders', href: '/admin/orders', icon: ShoppingBag },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/60 backdrop-blur-xs md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 z-40 flex h-screen w-72 shrink-0 flex-col justify-between border-r border-zinc-200/80 bg-white/95 dark:border-zinc-800 dark:bg-zinc-950/95 backdrop-blur-xl p-4 transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Logo & Header */}
          <div className="flex items-center justify-between px-2 pt-2">
            <Link href="/admin" className="flex items-center gap-2.5 group">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform">
                <Shield className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight text-zinc-900 dark:text-white leading-none">
                  Danfe <span className="text-emerald-600 dark:text-emerald-400">Admin</span>
                </span>
                <span className="text-[10px] font-semibold text-zinc-400 tracking-wider uppercase mt-1">
                  Enterprise Suite
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="md:hidden rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-6 overflow-y-auto max-h-[calc(100vh-10rem)] pr-1">
            {navigationSections.map((section) => (
              <div key={section.title} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
                  {section.title}
                </p>
                {section.links.map((link) => {
                  const Icon = link.icon;
                  const isActive = link.exact
                    ? pathname === link.href
                    : pathname === link.href || pathname.startsWith(`${link.href}/`);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={onClose}
                      className={`flex items-center justify-between rounded-2xl px-3 py-2.5 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                        <span>{link.name}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

        </div>

        {/* Bottom Actions - Storefront Switch only */}
        <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 transition"
          >
            <Store className="h-3.5 w-3.5 text-zinc-500" />
            <span>Return to Storefront</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
