'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
} from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith('/auth');

  if (pathname && pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 transition-colors mt-auto">

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm shadow-emerald-500/25">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <span className="font-bold text-lg text-zinc-900 dark:text-white">
                Danfe<span className="text-emerald-600 dark:text-emerald-400">Shop</span>
              </span>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              We sell premium quality indoor and outdoor plants,pots and other gardening products.
            </p>
          </div>

          <div>
            <h5 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">
              Shop
            </h5>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/products" className="hover:text-emerald-600 transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-emerald-600 transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-emerald-600 transition-colors">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">
              Account
            </h5>
            <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li>
                <Link href="/auth/login" className="hover:text-emerald-600 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-emerald-600 transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-emerald-600 transition-colors">
                  Order History
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-zinc-200 dark:border-zinc-800 pt-6 text-center text-xs text-zinc-500">
          &copy; {new Date().getFullYear()} Baivab Bhusal. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
