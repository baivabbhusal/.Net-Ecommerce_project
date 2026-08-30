'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { productApi, categoryApi } from '@/services/api';
import ProductCard from '@/components/common/ProductCard';
import { ProductCardSkeleton } from '@/components/common/Skeleton';
import plant from '../assets/plant.png';
import Image from 'next/image';
import {
  ArrowRight,
  Sparkles,
  ShoppingBag,
  TrendingUp,
  Tag,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export default function HomePage() {
  // Fetch Featured Categories
  const { data: categories = [], isLoading: isCatLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await categoryApi.getAll();
      return Array.isArray(res) ? res : res?.items || [];
    },
  });

  // Fetch Featured Products
  const { data: productsData, isLoading: isProdLoading } = useQuery({
    queryKey: ['featured-products'],
    queryFn: async () => {
      const res = await productApi.getAll({ pageSize: 8, sortBy: 'newest' });
      return Array.isArray(res) ? { items: res } : res || { items: [] };
    },
  });

  const products =
    productsData?.items || (Array.isArray(productsData) ? productsData : []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#f4f7f0] px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {/* Background decorative elements */}
        <div className="absolute -left-32 top-10 h-80 w-80 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-lime-200/40 blur-3xl" />

        {/* Decorative leaves */}
        <div className="absolute left-8 top-20 hidden text-emerald-900/10 lg:block">
          <svg
            width="180"
            height="180"
            viewBox="0 0 200 200"
            fill="currentColor"
          >
            <path d="M165 20C90 35 40 75 35 145c45 5 95-20 130-75 12-19 18-37 20-50-7 0-13 0-20 0z" />
            <path
              d="M40 145C75 110 105 75 165 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
          </svg>
        </div>

        <div className="absolute bottom-0 right-10 hidden rotate-180 text-emerald-900/10 lg:block">
          <svg
            width="160"
            height="160"
            viewBox="0 0 200 200"
            fill="currentColor"
          >
            <path d="M165 20C90 35 40 75 35 145c45 5 95-20 130-75 12-19 18-37 20-50-7 0-13 0-20 0z" />
            <path
              d="M40 145C75 110 105 75 165 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left Content */}
          <div className="max-w-xl">
            {/* Small badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-2 text-sm font-medium text-emerald-800 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Bring Nature Home
            </div>

            {/* Heading */}
            <h1 className="text-4xl font-extrabold tracking-tight text-emerald-950 sm:text-6xl lg:text-7xl">
              Grow Your
              <br />
              <span className="text-emerald-600">Happy Place.</span>
            </h1>

            {/* Description */}
            <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-600 sm:text-lg">
              Discover beautiful indoor plants, handcrafted pots, and everything
              you need to create a greener, calmer space.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/products"
                id="hero-shop-now-btn"
                className="group flex items-center gap-2 rounded-full bg-emerald-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:bg-emerald-600 active:scale-95"
              >
                <ShoppingBag className="h-4 w-4" />
                Shop Plants
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/categories"
                className="rounded-full border border-emerald-200 bg-white/80 px-7 py-3.5 text-sm font-semibold text-emerald-900 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-white active:scale-95"
              >
                Explore Collection
              </Link>
            </div>

            {/* Trust points */}
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-zinc-600">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  ✓
                </span>
                Healthy Plants
              </div>

              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  ✓
                </span>
                Safe Delivery
              </div>

              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  ✓
                </span>
                Plant Care Tips
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="relative mx-auto w-full max-w-lg">
            {/* Main image container */}
            <div className="relative overflow-hidden rounded-[2.5rem] bg-emerald-900 shadow-2xl shadow-emerald-950/20">
              <Image
                src={plant}
                alt="This is indoor plant image"
                className="h-[420px] w-full object-cover sm:h-[520px]"
              />

              {/* Image overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/50 via-transparent to-transparent" />

              {/* Floating product card */}
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/30 bg-white/90 p-4 shadow-xl backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
                      Featured Plant
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-emerald-950">
                      Anthurium Red Plant
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500">
                      Easy to care · Indoor
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-emerald-800">
                      Rs. 1,499
                    </p>
                    <div className="mt-1 text-xs text-amber-500">★★★★★</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating decorative circle */}
            <div className="absolute -right-5 -top-5 flex h-20 w-20 rotate-12 items-center justify-center rounded-full bg-amber-200 text-center text-xs font-bold text-emerald-950 shadow-lg">
              GROW
              <br />
              HAPPY
            </div>

            {/* Bottom floating badge */}
            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl bg-white px-5 py-4 shadow-xl sm:block">
              <p className="text-xs text-zinc-500">Loved by plant parents</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-lg font-bold text-emerald-900">4.9</span>
                <span className="text-amber-500">★★★★★</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Categories Carousel / Grid */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                Shop by Category
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Browse through our wide selection of handpicked categories
              </p>
            </div>
            <Link
              href="/categories"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {isCatLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 rounded-2xl bg-zinc-200 dark:bg-zinc-800 animate-pulse"
                  />
                ))
              : categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?categoryId=${cat.id}`}
                    className="group relative flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-4 text-center transition-all hover:border-emerald-500 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl mx-5">
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
                    <span className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {cat.name}
                    </span>
                    {cat.description && (
                      <span className="text-[10px] text-zinc-400 line-clamp-1 mt-0.5">
                        {cat.description}
                      </span>
                    )}
                  </Link>
                ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  Featured Products
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Top picks and new arrivals with instant dispatch
                </p>
              </div>
            </div>
            <Link
              href="/products"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              Explore Catalog <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {isProdLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-800">
              <ShoppingBag className="mx-auto h-12 w-12 text-zinc-400 mb-3" />
              <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                No products found
              </h3>
              <p className="text-xs text-zinc-500 mt-1 mb-4">
                The API backend is running at http://localhost:5057. Admin users
                can add products via the Admin Suite.
              </p>
              <Link
                href="/admin/products"
                className="inline-flex rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 shadow-sm"
              >
                Go to Admin Products
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
