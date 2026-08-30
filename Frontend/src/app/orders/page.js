'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { orderApi } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, normalizeOrderStatus } from '@/utils/formatters';
import Modal from '@/components/common/Modal';
import {
  Package,
  ShoppingBag,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Eye,
  ArrowRight,
} from 'lucide-react';

export default function OrdersPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState(null);

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => {
      if (!isAuthenticated) return [];
      const res = await orderApi.getMyOrders();
      return Array.isArray(res) ? res : res?.items || [];
    },
    enabled: isAuthenticated,
  });

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold">Sign In Required</h2>
        <p className="text-sm text-zinc-500">
          Please log in to view your past orders and shipments.
        </p>
        <Link
          href="/auth/login?redirect=/orders"
          className="inline-flex rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 shadow-sm transition"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    const s = normalizeOrderStatus(status).toLowerCase();
    if (s === 'delivered') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> Delivered
        </span>
      );
    }
    if (s === 'shipped') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
          <Truck className="h-3 w-3" /> Shipped
        </span>
      );
    }
    if (s === 'processing') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <Clock className="h-3 w-3" /> Processing
        </span>
      );
    }
    if (s === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          <XCircle className="h-3 w-3" /> Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        <Clock className="h-3 w-3" /> Pending
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            My Orders
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Track and manage your order history
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-3xl bg-zinc-200 dark:bg-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/50 dark:bg-rose-950/20">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
            Failed to load orders: {error?.message || 'Server error'}
          </p>
        </div>
      ) : orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderItems = order.items || order.orderItems || [];
            return (
              <div
                key={order.id}
                data-testid={`order-card-${order.id}`}
                className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                      <Package className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                        Order #{order.id}
                      </h3>
                      <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(order.createdAt || order.orderDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {getStatusBadge(order.status)}
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-600 dark:text-zinc-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-zinc-400 shrink-0" />
                    <span className="truncate max-w-md">
                      {order.shippingAddress || 'No shipping address recorded'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span>Total Amount:</span>
                    <span className="text-base font-extrabold text-zinc-900 dark:text-white font-mono">
                      {formatCurrency(order.totalAmount || order.total || 0)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-zinc-300 p-16 text-center dark:border-zinc-800 space-y-4">
          <ShoppingBag className="mx-auto h-12 w-12 text-zinc-400" />
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
            No Orders Placed Yet
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            When you checkout with our mock payment flow, your orders will
            appear right here.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 transition"
          >
            Start Shopping <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Order #${selectedOrder.id} Details`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500">Status</span>
              {getStatusBadge(selectedOrder.status)}
            </div>

            <div className="text-xs space-y-1">
              <p className="text-zinc-500">Shipping Address:</p>
              <p className="font-medium text-zinc-800 dark:text-zinc-200">
                {selectedOrder.shippingAddress || 'Standard Shipping Address'}
              </p>
            </div>

            {/* Items */}
            <div className="pt-2">
              <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">
                Purchased Items
              </h4>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-48 overflow-y-auto">
                {(selectedOrder.items || selectedOrder.orderItems || []).map(
                  (item, idx) => (
                    <div
                      key={idx}
                      className="py-2 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.product?.name ||
                            item.productName ||
                            `Item #${idx + 1}`}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Qty: {item.quantity} &times;{' '}
                          {formatCurrency(item.unitPrice || item.price || 0)}
                        </p>
                      </div>
                      <span className="font-bold text-zinc-900 dark:text-white font-mono">
                        {formatCurrency(
                          (item.unitPrice || item.price || 0) * item.quantity
                        )}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-between text-sm">
              <span className="font-bold">Total Paid:</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCurrency(
                  selectedOrder.totalAmount || selectedOrder.total || 0
                )}
              </span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
