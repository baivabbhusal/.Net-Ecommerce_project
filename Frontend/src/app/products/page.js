'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { productApi, categoryApi, isCategoryAllowed } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import ProductCard from '@/components/common/ProductCard';
import { ProductCardSkeleton } from '@/components/common/Skeleton';
import Pagination from '@/components/common/Pagination';
import {
  Search,
  Filter,
  SlidersHorizontal,
  X,
  RotateCcw,
  ShoppingBag,
  Shield,
  Plus,
  ChevronDown,
} from 'lucide-react';

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin } = useAuth();

  // URL query params
  const initialSearch = searchParams.get('searchTerm') || '';
  const initialCategory = searchParams.get('categoryId') || '';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialSortBy = searchParams.get('sortBy') || 'newest';
  const initialPage = parseInt(searchParams.get('pageNumber') || '1', 10);

  // Local filter states
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [pageNumber, setPageNumber] = useState(initialPage);
  const [filterOpen, setFilterOpen] = useState(false);

  // Fetch Categories for Filter
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await categoryApi.getAll();
      const raw = Array.isArray(res) ? res : res?.items || [];
      return raw.filter(isCategoryAllowed);
    },
  });

  // Sync state if URL changes
  useEffect(() => {
    setSearchTerm(searchParams.get('searchTerm') || '');
    setCategoryId(searchParams.get('categoryId') || '');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setSortBy(searchParams.get('sortBy') || 'newest');
    setPageNumber(parseInt(searchParams.get('pageNumber') || '1', 10));
  }, [searchParams]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (filterOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [filterOpen]);

  // Sync URL when filters change
  const applyFilters = (newParams = {}) => {
    const params = new URLSearchParams();
    const sTerm = newParams.searchTerm !== undefined ? newParams.searchTerm : searchTerm;
    const catId = newParams.categoryId !== undefined ? newParams.categoryId : categoryId;
    const mnPrice = newParams.minPrice !== undefined ? newParams.minPrice : minPrice;
    const mxPrice = newParams.maxPrice !== undefined ? newParams.maxPrice : maxPrice;
    const sBy = newParams.sortBy !== undefined ? newParams.sortBy : sortBy;
    const pNum = newParams.pageNumber !== undefined ? newParams.pageNumber : 1;

    if (sTerm) params.set('searchTerm', sTerm);
    if (catId) params.set('categoryId', catId);
    if (mnPrice) params.set('minPrice', mnPrice);
    if (mxPrice) params.set('maxPrice', mxPrice);
    if (sBy) params.set('sortBy', sBy);
    if (pNum && pNum > 1) params.set('pageNumber', pNum.toString());

    router.push(`/products?${params.toString()}`);
  };

  const handleReset = () => {
    setSearchTerm('');
    setCategoryId('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
    setPageNumber(1);
    router.push('/products');
  };

  // Fetch Products Query
  const {
    data: productsData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: [
      'products',
      { searchTerm, categoryId, minPrice, maxPrice, sortBy, pageNumber },
    ],
    queryFn: async () => {
      const res = await productApi.getAll({
        searchTerm,
        categoryId,
        minPrice,
        maxPrice,
        sortBy,
        pageNumber,
        pageSize: 12,
      });
      return res;
    },
  });

  // Extract products and pagination info
  const products = Array.isArray(productsData)
    ? productsData
    : productsData?.items || [];
  const totalCount = productsData?.totalCount || products.length;
  const pageSize = productsData?.pageSize || 12;
  const totalPages =
    productsData?.totalPages || Math.ceil(totalCount / pageSize) || 1;

  // Count active filters for badge
  const activeFilters = [searchTerm, categoryId, minPrice, maxPrice].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

      {/* ── Filter Slide-in Drawer (all screen sizes) ─────────────────── */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          filterOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setFilterOpen(false)}
      />

      {/* Drawer panel */}
      <div
        className={`fixed top-0 right-0 z-50 h-full w-80 max-w-[90vw] bg-white dark:bg-zinc-900 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          filterOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
            <Filter className="h-4 w-4 text-emerald-500" />
            Filter Products
          </h2>
          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Search */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Search</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Keyword, title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { applyFilters({ pageNumber: 1 }); setFilterOpen(false); } }}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 pl-9 pr-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Price Range (Rs.)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </div>
          </div>
        </div>

        {/* Drawer footer: action buttons */}
        <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
          <button
            type="button"
            onClick={() => { handleReset(); setFilterOpen(false); }}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => { applyFilters({ pageNumber: 1 }); setFilterOpen(false); }}
            className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 active:scale-95 transition shadow-sm"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {/* ── Page Header ───────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Product Catalog
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Showing {products.length} of {totalCount} items
          </p>
        </div>

        {/* Admin Quick Switcher */}
        {isAdmin && (
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 p-2 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-900">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 px-2 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-amber-600" />
              Admin Controls
            </span>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500 transition shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Manage &amp; Add Products
            </Link>
          </div>
        )}

        {/* Sort + Filter button row */}
        <div className="flex items-center gap-3">
          {/* Filter button — visible on ALL screen sizes now */}
          <button
            type="button"
            id="filter-drawer-toggle"
            onClick={() => setFilterOpen(true)}
            className="relative flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilters > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                {activeFilters}
              </span>
            )}
          </button>

          {/* Sort select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 hidden sm:inline">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                applyFilters({ sortBy: e.target.value, pageNumber: 1 });
              }}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 outline-none focus:border-emerald-500"
            >
              <option value="newest">Newest First</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="nameAsc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Product Grid (full width — no permanent sidebar) ─────────── */}
      <div className="mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
              Failed to load products: {error?.message || 'Server error'}
            </p>
            <button
              type="button"
              onClick={() => applyFilters()}
              className="mt-3 inline-flex rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        ) : products.length > 0 ? (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={pageNumber}
              totalPages={totalPages}
              onPageChange={(p) => {
                setPageNumber(p);
                applyFilters({ pageNumber: p });
              }}
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-800">
            <ShoppingBag className="mx-auto h-12 w-12 text-zinc-400 mb-3" />
            <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
              No products match your criteria
            </h3>
            <p className="text-xs text-zinc-500 mt-1 mb-4">
              Try clearing or adjusting your search filters.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-zinc-500">
          Loading catalog...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
