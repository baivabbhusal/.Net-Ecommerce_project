'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { productApi } from '@/services/api';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import {
  ShoppingCart,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  Loader2,
  Tag,
  Edit2,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addToCart, isAdding } = useCart();
  const { isAdmin } = useAuth();

  const [quantity, setQuantity] = useState(1);

  // Fetch Product Details
  const {
    data: product,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await productApi.getById(id);
      return res;
    },
    enabled: !!id && id !== 'undefined',
  });

  // product fields (may be undefined while loading)
  const {
    name = '',
    description = '',
    price = 0,
    stockQuantity = 0,
    sku = '',
    category,
  } = product || {};

  const isOutOfStock = stockQuantity <= 0;
  const maxAvailable = Math.max(0, stockQuantity);

  const fallbackImage = `https://placehold.co/800x800/18181b/ffffff?text=${encodeURIComponent(
    name || 'Product Detail'
  )}`;

  const imageList = React.useMemo(() => {
    // Accept multiple possible field names / shapes from backend
    const candidate =
      product?.imageUrls ??
      product?.ImageUrls ??
      product?.images ??
      product?.Images ??
      (product?.imageUrl ? [product.imageUrl] : null) ??
      (product?.ImageUrl ? [product.ImageUrl] : null) ??
      null;

    const arr = Array.isArray(candidate) ? candidate : candidate ? [candidate] : [];

    const normalized = arr
      .map((item) => {
        if (!item) return null;
        if (typeof item === 'string') return item.trim();
        if (typeof item === 'object') {
          return (
            (item.url && String(item.url).trim()) ||
            (item.imageUrl && String(item.imageUrl).trim()) ||
            (item.ImageUrl && String(item.ImageUrl).trim()) ||
            (item.src && String(item.src).trim()) ||
            null
          );
        }
        return null;
      })
      .filter(Boolean);
    return normalized;
  }, [product?.imageUrls, product?.ImageUrls, product?.imageUrl, product?.ImageUrl, product?.images, product?.Images]);

  // Gallery state
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [erroredIndexes, setErroredIndexes] = React.useState(new Set());

  const getImageSrc = (idx) => {
    if (!imageList || !imageList.length) return fallbackImage;
    if (erroredIndexes.has(idx)) return fallbackImage;
    const src = imageList[idx];
    return src || fallbackImage;
  };

  const handleImageError = (idx) => {
    setErroredIndexes((prev) => new Set([...Array.from(prev), idx]));
  };

  const showPrev = () => setActiveIndex((i) => Math.max(0, i - 1));
  const showNext = () => setActiveIndex((i) => Math.min(imageList.length - 1, i + 1));

  React.useEffect(() => {
    // Reset active index and errored state when product changes
    setActiveIndex(0);
    setErroredIndexes(new Set());
  }, [product?.id]);

  // Clamp active index when the available images change
  React.useEffect(() => {
    if (!imageList || imageList.length === 0) {
      setActiveIndex(0);
    } else {
      setActiveIndex((i) => Math.min(Math.max(0, i || 0), imageList.length - 1));
    }
  }, [imageList]);

  // Debug UI state (dev-only or when ?debug=1 is present)
  const [debugOpen, setDebugOpen] = React.useState(false);
  let debugQuery = false;
  if (typeof window !== 'undefined') {
    try {
      debugQuery = new URLSearchParams(window.location.search).get('debug') === '1';
    } catch (e) {
      debugQuery = false;
    }
  }
  const debugEnabled = debugQuery || (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production' ? true : false);

  // --- Cart quantity & add-to-cart handlers ---
  const handleIncrement = () => {
    setQuantity((q) => Math.min(q + 1, maxAvailable || 1));
  };

  const handleDecrement = () => {
    setQuantity((q) => Math.max(1, q - 1));
  };

  const handleAddToCart = async () => {
    if (!product?.id || isOutOfStock) return;
    try {
      await addToCart({ productId: product.id, quantity });
      toast.success(`Added ${quantity} × ${name} to cart`);
    } catch (err) {
      toast.error(err?.message || 'Failed to add item to cart');
    }
  };

  // Loading / Error UI (after hooks)
  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-6 w-32 bg-zinc-200 dark:bg-zinc-800 rounded mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-square bg-zinc-200 dark:bg-zinc-800 rounded-3xl" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-6 w-1/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-24 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-12 w-full bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
          Product Not Found
        </h2>
        <p className="text-sm text-zinc-500">
          {error?.message || 'Unable to retrieve product information.'}
        </p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Debug panel (dev or ?debug=1) */}
      {debugEnabled && (
        <div className="fixed right-4 bottom-4 z-50">
          <button
            type="button"
            onClick={() => setDebugOpen((s) => !s)}
            className="rounded-lg bg-black/80 text-white px-3 py-2 text-xs shadow-md"
          >
            {debugOpen ? 'Hide Debug' : 'Show Debug'}
          </button>
          {debugOpen && (
            <div className="mt-2 max-h-96 w-96 overflow-auto rounded-lg border bg-white p-3 text-xs text-zinc-800 shadow-lg dark:bg-zinc-900 dark:text-zinc-200">
              <div className="font-bold mb-2">API Product Response (normalized)</div>
              <pre className="whitespace-pre-wrap break-words text-[11px]">{JSON.stringify(product, null, 2)}</pre>
              <div className="mt-3 font-bold">Normalized imageList</div>
              <pre className="whitespace-pre-wrap break-words text-[11px]">{JSON.stringify(imageList, null, 2)}</pre>
              <div className="mt-3 font-bold">Active Index</div>
              <pre className="text-[11px]">{String(activeIndex)}</pre>
              {isError && (
                <>
                  <div className="mt-3 font-bold">Error</div>
                  <pre className="whitespace-pre-wrap break-words text-[11px]">{JSON.stringify(error, null, 2)}</pre>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {/* Breadcrumb / Back Link */}
      <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
        <Link
          href="/products"
          className="hover:text-emerald-600 flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Products
        </Link>
        <span>/</span>
        {category?.name && (
          <>
            <Link
              href={`/products?categoryId=${category.id}`}
              className="hover:text-emerald-600 transition-colors"
            >
              {category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-zinc-800 dark:text-zinc-200 truncate max-w-xs">
          {name}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16 items-start">
        {/* Product Media Gallery */}
        <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
            {/* Main image */}
            <img
              src={getImageSrc(activeIndex)}
              alt={`${name} - image ${activeIndex + 1}`}
              onError={() => handleImageError(activeIndex)}
              className="h-full w-full object-cover object-center"
            />

            {/* Prev / Next controls */}
            {imageList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  disabled={activeIndex <= 0}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow hover:scale-105 disabled:opacity-40"
                  aria-label="Previous image"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 18l-6-6 6-6" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={showNext}
                  disabled={activeIndex >= imageList.length - 1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow hover:scale-105 disabled:opacity-40"
                  aria-label="Next image"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {imageList.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {imageList.map((src, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`overflow-hidden rounded-lg border ${idx === activeIndex ? 'border-emerald-500' : 'border-zinc-200'} bg-white p-0`}
                >
                  <img
                    src={erroredIndexes.has(idx) ? fallbackImage : src}
                    alt={`${name} thumbnail ${idx + 1}`}
                    onError={() => handleImageError(idx)}
                    className="h-16 w-16 object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details & Purchase Panel */}
        <div className="space-y-6">
          <div className="space-y-2">
            {sku && (
              <span className="text-xs font-mono tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold uppercase">
                SKU: {sku}
              </span>
            )}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              {name}
            </h1>
            {category?.name && (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Tag className="h-3.5 w-3.5 text-emerald-500" />
                <span>{category.name}</span>
              </div>
            )}
          </div>

          {/* Price & Stock */}
          <div className="flex items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <span className="text-xs text-zinc-400 block font-medium">
                Price
              </span>
              <span className="text-3xl font-extrabold text-zinc-900 dark:text-white">
                {formatCurrency(price)}
              </span>
            </div>

            <div>
              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" /> Out of Stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> In Stock (
                  {stockQuantity} available)
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-2">
              Overview
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {description ||
                'No detailed description available for this product.'}
            </p>
          </div>

          {/* Quantity and Add to Cart — hidden for admin */}
          <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            {isAdmin ? (
              <Link
                href="/admin/products"
                className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900 transition"
              >
                <Edit2 className="h-4 w-4" />
                <span>Manage This Product in Admin Panel</span>
              </Link>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Quantity:
                  </span>
                  <div className="flex items-center rounded-xl border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-800">
                    <button
                      type="button"
                      onClick={handleDecrement}
                      disabled={quantity <= 1 || isOutOfStock}
                      className="p-2 text-zinc-500 hover:text-zinc-900 disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-bold font-mono">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleIncrement}
                      disabled={quantity >= maxAvailable || isOutOfStock}
                      className="p-2 text-zinc-500 hover:text-zinc-900 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isAdding}
                  id="detail-add-to-cart-btn"
                  className={`w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold shadow-lg transition active:scale-95 ${
                    isOutOfStock
                      ? 'cursor-not-allowed bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-500/25'
                  }`}
                >
                  {isAdding ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Adding to Cart...</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4" />
                      <span>
                        Add {quantity} to Cart &bull;{' '}
                        {formatCurrency(price * quantity)}
                      </span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          {/* Guarantee Badges */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-center">
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800">
              <Truck className="mx-auto h-5 w-5 text-emerald-500 mb-1" />
              <span className="text-[11px] font-semibold block text-zinc-800 dark:text-zinc-200">
                Fast Dispatch
              </span>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800">
              <ShieldCheck className="mx-auto h-5 w-5 text-emerald-500 mb-1" />
              <span className="text-[11px] font-semibold block text-zinc-800 dark:text-zinc-200">
                100% Genuine
              </span>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800">
              <RotateCcw className="mx-auto h-5 w-5 text-teal-500 mb-1" />
              <span className="text-[11px] font-semibold block text-zinc-800 dark:text-zinc-200">
                Easy 30-Day Return
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
