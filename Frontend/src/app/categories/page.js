'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { categoryApi, isCategoryAllowed } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Layers, ArrowRight, Plus, FolderOpen } from 'lucide-react';

export default function CategoriesPage() {
  const { isAdmin } = useAuth();

  const {
    data: categories = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await categoryApi.getAll();
      const raw = Array.isArray(res) ? res : res?.items || [];
      return raw.filter(isCategoryAllowed);
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Product Categories
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Browse our wide selection of departments and collections
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin/categories"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-600 border border-amber-500/20 hover:bg-amber-500/20 dark:text-amber-400 transition"
          >
            <Plus className="h-4 w-4" />
            Manage Categories
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-zinc-200 dark:bg-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
            Failed to load categories: {error?.message || 'Unknown error'}
          </p>
        </div>
      ) : categories.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?categoryId=${cat.id}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 transition duration-300 hover:border-emerald-500 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="rounded object-cover"
                    />
                  ) : (
                    <Layers className="h-6 w-6" />
                  )}
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                  {cat.description || 'Explore all items in this collection.'}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span>View Products</span>
               
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-800">
          <FolderOpen className="mx-auto h-12 w-12 text-zinc-400 mb-3" />
          <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
            No categories found
          </h3>
          <p className="text-xs text-zinc-500 mt-1 mb-4">
            Create categories via the Admin Suite to organize products.
          </p>
          {isAdmin && (
            <Link
              href="/admin/categories"
              className="inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm"
            >
              Add Categories
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
