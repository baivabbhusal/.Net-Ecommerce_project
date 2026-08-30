'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderApi } from '@/services/api';
import { formatCurrency, formatDate, normalizeOrderStatus } from '@/utils/formatters';
import { TableRowSkeleton } from '@/components/common/Skeleton';
import Modal from '@/components/common/Modal';
import {
  ShoppingBag,
  Eye,
  CheckCircle2,
  Truck,
  Clock,
  XCircle,
  Loader2,
  Calendar,
  MapPin,
  RefreshCw,
  Trash2,
  Search,
  AlertTriangle,
  CreditCard,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all orders
  const {
    data: rawOrders = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      try {
        const res = await orderApi.getAllOrders();
        return Array.isArray(res) ? res : res?.items || res?.data || [];
      } catch (err) {
        // Fallback to my-orders if single list endpoint is configured
        const fallback = await orderApi.getMyOrders();
        return Array.isArray(fallback) ? fallback : fallback?.items || fallback?.data || [];
      }
    },
  });

  // Update Status Mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => orderApi.updateStatus(id, { status }),
    onSuccess: (updatedOrder) => {
      toast.success(`Order #${updatedOrder?.id || ''} status updated`);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      setUpdatingOrderId(null);
      if (selectedOrder && selectedOrder.id === updatedOrder?.id) {
        setSelectedOrder(updatedOrder);
      }
    },
    onError: (err) => {
      console.error('[Update Order Status Error]:', err);
      toast.error(err?.message || 'Failed to update order status');
      setUpdatingOrderId(null);
    },
  });

  // Delete Order Mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => orderApi.delete(id),
    onSuccess: () => {
      toast.success('Order deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      setDeletingOrder(null);
    },
    onError: (err) => {
      console.error('[Delete Order Error]:', err);
      toast.error(err?.message || 'Failed to delete order');
      setDeletingOrder(null);
    },
  });

  const handleStatusChange = (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    updateStatusMutation.mutate({ id: orderId, status: newStatus });
  };

  // Filtered orders
  const filteredOrders = useMemo(() => {
    let list = Array.isArray(rawOrders) ? rawOrders : [];

    if (statusFilter !== 'All') {
      list = list.filter(
        (o) => normalizeOrderStatus(o.status).toLowerCase() === statusFilter.toLowerCase()
      );
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (o) =>
          String(o.id).includes(q) ||
          (o.orderNumber && o.orderNumber.toLowerCase().includes(q)) ||
          (o.userEmail && o.userEmail.toLowerCase().includes(q)) ||
          (o.shippingAddress && o.shippingAddress.toLowerCase().includes(q))
      );
    }

    return list;
  }, [rawOrders, statusFilter, searchTerm]);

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
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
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

  const getPaymentStatusBadge = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'paid' || s === 'completed' || status === 1) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          Paid
        </span>
      );
    }
    if (s === 'failed' || status === 2) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
        Pending
      </span>
    );
  };

  const statusOptions = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Order Fulfillment
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Manage customer orders, fulfill shipments, and update order statuses
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 transition shadow-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {statusOptions.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-zinc-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs'
                  : 'bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by order #, email, address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 outline-none focus:border-emerald-500 transition shadow-xs"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 font-bold text-zinc-600 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Customer / Address</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={7} />
                ))
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40 transition"
                  >
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-zinc-900 dark:text-white">
                        #{o.id}
                      </div>
                      {o.orderNumber && (
                        <div className="text-[10px] text-zinc-400 font-mono truncate max-w-[130px]">
                          {o.orderNumber}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 whitespace-nowrap">
                      {formatDate(o.createdAt || o.orderDate)}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      {o.userEmail && (
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {o.userEmail}
                        </p>
                      )}
                      <p className="text-zinc-500 dark:text-zinc-400 truncate">
                        {o.shippingAddress || 'Standard Address'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-extrabold font-mono text-zinc-900 dark:text-white">
                      {formatCurrency(o.totalAmount || o.total || 0)}
                    </td>
                    <td className="px-4 py-3">
                      {getPaymentStatusBadge(o.paymentStatus)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getStatusBadge(o.status)}
                        {updatingOrderId === o.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {/* Status select dropdown */}
                        <select
                          value={normalizeOrderStatus(o.status) || 'Pending'}
                          onChange={(e) =>
                            handleStatusChange(o.id, e.target.value)
                          }
                          disabled={updatingOrderId === o.id}
                          className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 outline-none cursor-pointer focus:border-emerald-500 transition"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-emerald-600 dark:hover:bg-zinc-800 dark:hover:text-emerald-400 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingOrder(o)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition"
                          title="Delete Order Record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Order Modal */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Order #${selectedOrder.id} Details`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <span className="text-zinc-400">Order Number:</span>{' '}
                <span className="font-mono font-bold text-zinc-900 dark:text-white">
                  {selectedOrder.orderNumber || `#${selectedOrder.id}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {getPaymentStatusBadge(selectedOrder.paymentStatus)}
                {getStatusBadge(selectedOrder.status)}
              </div>
            </div>

            <div className="text-xs space-y-2 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-2xl border border-zinc-100 dark:border-zinc-800/80">
              {selectedOrder.userEmail && (
                <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                  <User className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  <span>Customer: <strong>{selectedOrder.userEmail}</strong></span>
                </div>
              )}
              <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
                <MapPin className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
                <span>Shipping: {selectedOrder.shippingAddress || 'Standard Shipping Address'}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-500">
                <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <span>Date: {formatDate(selectedOrder.createdAt || selectedOrder.orderDate)}</span>
              </div>
            </div>

            {/* Items */}
            <div className="pt-1">
              <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center justify-between">
                <span>Order Items</span>
                <span className="text-[11px] font-normal text-zinc-400">
                  {(selectedOrder.orderItems || selectedOrder.items || []).length} item(s)
                </span>
              </h4>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-48 overflow-y-auto rounded-xl border border-zinc-100 dark:border-zinc-800 px-3">
                {(selectedOrder.orderItems || selectedOrder.items || []).length > 0 ? (
                  (selectedOrder.orderItems || selectedOrder.items || []).map(
                    (item, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.productName || item.product?.name || `Item #${idx + 1}`}
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Qty: {item.quantity} &times;{' '}
                            {formatCurrency(item.unitPrice || item.price || 0)}
                          </p>
                        </div>
                        <span className="font-bold text-zinc-900 dark:text-white font-mono">
                          {formatCurrency(
                            item.subtotal || (item.unitPrice || item.price || 0) * item.quantity
                          )}
                        </span>
                      </div>
                    )
                  )
                ) : (
                  <p className="py-4 text-center text-xs text-zinc-400">
                    No individual line items found.
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center text-sm">
              <span className="font-bold text-zinc-700 dark:text-zinc-300">Total Amount:</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono text-base">
                {formatCurrency(
                  selectedOrder.totalAmount || selectedOrder.total || 0
                )}
              </span>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deletingOrder && (
        <Modal
          isOpen={!!deletingOrder}
          onClose={() => setDeletingOrder(null)}
          title="Confirm Delete Order"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <div className="text-xs">
                <p className="font-bold">
                  Are you sure you want to permanently delete this order record?
                </p>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  Order ID: <strong className="text-zinc-900 dark:text-white">#{deletingOrder.id}</strong>{' '}
                  ({deletingOrder.orderNumber || 'N/A'}) &bull; Total:{' '}
                  {formatCurrency(deletingOrder.totalAmount || 0)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(deletingOrder.id)}
                disabled={deleteMutation.isPending}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Delete Order</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
