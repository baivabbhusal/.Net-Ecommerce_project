'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/utils/formatters';
import { ShoppingCart, Loader2, Edit2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function ProductCard({ product, onAddToCart }) {
  const { addToCart } = useCart();
  const { isAdmin } = useAuth();
  const [addingThis, setAddingThis] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!product) return null;

  const {
    id,
    name,
    description,
    price = 0,
    stockQuantity = 0,
    sku,
    imageUrl,
    category,
  } = product;

  const isOutOfStock = stockQuantity <= 0;

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || addingThis) return;

    setAddingThis(true);
    try {
      if (onAddToCart) {
        await onAddToCart(product);
      } else {
        await addToCart(id, 1, product);
      }
    } finally {
      setAddingThis(false);
    }
  };

  // Safe fallback placeholder if no image or broken
  const fallbackImage = `https://placehold.co/600x400/18181b/ffffff?text=${encodeURIComponent(
    name || 'Product'
  )}`;
  const displayImage = !imageError && imageUrl ? imageUrl : fallbackImage;

  return (
    <div
      data-testid={`product-card-${id}`}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 transition-all duration-300 hover:border-zinc-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-zinc-700"
    >
      <div>
        {/* Image Container */}
        <Link
          href={`/products/${id}`}
          className="relative block aspect-square w-full overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800"
        >
          <img
            src={displayImage}
            alt={name || 'Product Image'}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />

          {/* Stock Badge Overlay */}
          <div className="absolute top-2.5 right-2.5">
            {isOutOfStock ? (
              <span
                data-testid="stock-badge"
                className="rounded-full bg-rose-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm shadow-sm"
              >
                Out of Stock
              </span>
            ) : (
              <span
                data-testid="stock-badge"
                className="rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm shadow-sm"
              >
                In Stock ({stockQuantity})
              </span>
            )}
          </div>

          {/* Category Tag */}
          {category?.name && (
            <div className="absolute bottom-2.5 left-2.5">
              <span className="rounded-lg bg-zinc-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                {category.name}
              </span>
            </div>
          )}
        </Link>

        {/* Product Details */}
        <div className="mt-3">
          {sku && (
            <span className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">
              {sku}
            </span>
          )}
          <h3 className="font-semibold text-zinc-900 line-clamp-1 dark:text-zinc-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            <Link href={`/products/${id}`}>{name}</Link>
          </h3>
          {description && (
            <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Price & Action */}
      <div className="mt-4 flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
        <div>
          <span className="text-[11px] text-zinc-400 block font-medium">
            Price
          </span>
          <span
            data-testid="product-price"
            className="text-base font-bold text-zinc-900 dark:text-white"
          >
            {formatCurrency(price)}
          </span>
        </div>

        {/* Admin sees Edit link; Customers see Add to Cart */}
        {isAdmin ? (
          <Link
            href={`/admin/products`}
            className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900 transition"
          >
            <Edit2 className="h-3.5 w-3.5" />
            <span>Manage</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock || addingThis}
            aria-label="Add to cart"
            data-testid="add-to-cart-button"
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition active:scale-95 ${
              isOutOfStock
                ? 'cursor-not-allowed bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-500/20'
            }`}
          >
            {addingThis ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
