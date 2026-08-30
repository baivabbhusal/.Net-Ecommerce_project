'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  ArrowRight,
  ShieldCheck,
  Truck,
  ArrowLeft,
} from 'lucide-react';

export default function CartPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const {
    items,
    totalAmount,
    totalCount,
    isLoading,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  React.useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth/login?redirect=/cart');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
          Redirecting to Login...
        </h2>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          Please log in to access your shopping cart and complete your order.
        </p>
        <div>
          <Link
            href="/auth/login?redirect=/cart"
            id="cart-login-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 transition"
          >
            Sign In Now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-6">
        <div className="h-8 w-40 bg-zinc-200 dark:bg-zinc-800 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-24 bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />
            <div className="h-24 bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />
          </div>
          <div className="h-64 bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-6">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-zinc-100 dark:bg-zinc-900 text-zinc-400">
          <ShoppingBag className="h-10 w-10" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
          Your Cart is Empty
        </h2>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          Looks like you haven&apos;t added anything to your cart yet. Explore
          our products and discover great deals.
        </p>
        <div>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 transition"
          >
            Start Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const shipping = totalAmount > 50 || totalAmount === 0 ? 0 : 5.0;
  const grandTotal = totalAmount + shipping;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Shopping Cart
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            {totalCount} {totalCount === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        <button
          type="button"
          onClick={() => clearCart()}
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1.5 transition"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items List */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const product = item.product || {};
            const productId = item.productId || product.id;
            const name = product.name || item.name || item.productName || `Product #${productId}`;
            const imageUrl = product.imageUrl || item.imageUrl || item.productImageUrl;
            const price = item.unitPrice || product.price || item.price || 0;
            const itemTotal = price * item.quantity;
            const fallbackImg = `https://placehold.co/200x200/18181b/ffffff?text=${encodeURIComponent(
              name
            )}`;

            return (
              <div
                key={item.id}
                data-testid={`cart-item-${item.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 transition hover:shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                    <img
                      src={imageUrl || fallbackImg}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                      <Link href={`/products/${productId}`}>
                        {name}
                      </Link>
                    </h3>
                    <p className="text-xs font-semibold text-zinc-500 mt-0.5">
                      {formatCurrency(price)} each
                    </p>
                    {product.sku && (
                      <p className="text-[10px] font-mono text-zinc-400 uppercase mt-0.5">
                        {product.sku}
                      </p>
                    )}
                  </div>
                </div>

                {/* Controls & Subtotal */}
                <div className="flex items-center justify-between sm:justify-end gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                  {/* Quantity Stepper */}
                  <div className="flex items-center rounded-xl border border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.quantity > 1) {
                          updateQuantity(item.id, item.quantity - 1);
                        } else {
                          removeFromCart(item.id);
                        }
                      }}
                      className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold font-mono">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Subtotal */}
                  <div className="text-right min-w-20">
                    <span className="text-sm font-extrabold text-zinc-900 dark:text-white">
                      {formatCurrency(itemTotal)}
                    </span>
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="p-2 text-zinc-400 hover:text-rose-600 transition"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping
            </Link>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              Order Summary
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900 dark:text-white font-mono">
                  {formatCurrency(totalAmount)}
                </span>
              </div>

              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Estimated Shipping</span>
                <span className="font-semibold text-zinc-900 dark:text-white font-mono">
                  {shipping === 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      FREE
                    </span>
                  ) : (
                    formatCurrency(shipping)
                  )}
                </span>
              </div>

              {shipping > 0 && (
                <p className="text-[11px] text-zinc-400">
                  Add {formatCurrency(50 - totalAmount)} more to unlock free
                  shipping.
                </p>
              )}

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-between text-sm">
                <span className="font-bold text-zinc-900 dark:text-white">
                  Total
                </span>
                <span
                  id="cart-grand-total"
                  className="font-extrabold text-emerald-600 dark:text-emerald-400 text-lg font-mono"
                >
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              id="proceed-to-checkout-btn"
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Safe &amp; Encrypted 256-Bit Checkout</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
