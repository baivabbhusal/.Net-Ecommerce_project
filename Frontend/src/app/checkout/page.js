'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useQueryClient } from '@tanstack/react-query';
import { orderApi } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';
import PaymentModal from '@/components/common/PaymentModal';
import {
  printBill,
  buildInvoiceData,
  buildBillPreviewHtml,
} from '@/utils/printBill';
import {
  MapPin,
  ShieldCheck,
  ShoppingBag,
  CreditCard,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Printer,
  FileText,
  Receipt,
  Eye,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { items, totalAmount, clearCart, refetchCart } = useCart();

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState(null);
  const [printFormat, setPrintFormat] = useState('pos80'); // 'pos80' | '4x6' | 'a4'
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [checkoutFormData, setCheckoutFormData] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || 'Valued Customer',
      email: user?.email || '',
      shippingAddress: '123 Main St, Suite 400',
      city: 'Kathmandu',
      postalCode: '44600',
      country: 'Nepal',
      phone: '+977 9800000000',
    },
  });

  useEffect(() => {
    if (user) {
      setValue('fullName', user.fullName || '');
      setValue('email', user.email || '');
    }
  }, [user, setValue]);

  // Auth Guard
  if (!authLoading && !isAuthenticated && !completedInvoice) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold">Authentication Required</h2>
        <p className="text-sm text-zinc-500">
          Please log in to proceed with your checkout.
        </p>
        <Link
          href="/auth/login?redirect=/checkout"
          className="inline-flex rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // LAST WINDOW: BILL / INVOICE CONFIRMATION SCREEN AFTER PAYMENT
  // ══════════════════════════════════════════════════════════════════════════
  if (completedInvoice) {
    const handlePrint = async () => {
      try {
        setIsPrinting(true);
        await printBill(completedInvoice, printFormat);
        toast.success(`Printed in ${printFormat.toUpperCase()} format!`);
      } catch (err) {
        toast.error('Failed to trigger print dialog: ' + err.message);
      } finally {
        setIsPrinting(false);
      }
    };

    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-300">
        {/* Success Header */}
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 dark:border-emerald-900/50 dark:bg-emerald-950/30 text-center space-y-3 shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-500/30">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
            Payment Successful & Order Confirmed!
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto">
            Thank you for shopping with{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              DanfeShop
            </strong>
            . Your official tax invoice has been generated and is ready for
            printing.
          </p>
        </div>

        {/* Print Control Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
              Print Format:
            </span>
            <div className="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1">
              <button
                type="button"
                onClick={() => setPrintFormat('pos80')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  printFormat === 'pos80'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>POS 80mm Roll</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('4x6')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  printFormat === '4x6'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>4" x 6" Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  printFormat === 'a4'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>A4 Invoice</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowHtmlPreview(!showHtmlPreview)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition"
            >
              <Eye className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                {showHtmlPreview ? 'Hide HTML Preview' : 'Live Print Preview'}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting}
              id="print-invoice-btn"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition disabled:opacity-50"
            >
              {isPrinting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              <span>Print Bill ({printFormat.toUpperCase()})</span>
            </button>
          </div>
        </div>

        {/* Live Thermal/Card Iframe Preview */}
        {showHtmlPreview && (
          <div className="rounded-3xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 shadow-md space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                Raw Thermal / Card Render Frame ({printFormat})
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                1:1 Print Output
              </span>
            </div>
            <iframe
              srcDoc={buildBillPreviewHtml(completedInvoice, printFormat)}
              title="Bill Preview"
              className="w-full h-96 rounded-xl border border-zinc-100 bg-white shadow-inner"
            />
          </div>
        )}

        {/* Bill Receipt Card Display */}
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm space-y-6">
          {/* Bill Top Header */}
          <div className="text-center space-y-1 pb-4 border-b border-dashed border-zinc-300 dark:border-zinc-700">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
              {completedInvoice.shopName}
            </h2>
            <p className="text-xs text-zinc-500">
              {completedInvoice.shopAddress}
            </p>
            <p className="text-xs text-zinc-500">
              Phone: {completedInvoice.shopPhone} | PAN/VAT:{' '}
              {completedInvoice.panNumber}
            </p>
            <span className="inline-block mt-2 rounded-md bg-zinc-100 dark:bg-zinc-800 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-zinc-800 dark:text-zinc-200">
              TAX INVOICE
            </span>
          </div>

          {/* Customer & Order Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <p className="text-zinc-500">
                Customer:{' '}
                <strong className="text-zinc-900 dark:text-white">
                  {completedInvoice.clientName}
                </strong>
              </p>
              <p className="text-zinc-500">
                Phone:{' '}
                <strong className="text-zinc-900 dark:text-white">
                  {completedInvoice.clientPhone}
                </strong>
              </p>
              <p className="text-zinc-500">
                Shipping Address:{' '}
                <strong className="text-zinc-900 dark:text-white">
                  {completedInvoice.clientAddress}
                </strong>
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-zinc-500">
                Invoice No:{' '}
                <strong className="text-zinc-900 dark:text-white font-mono">
                  {completedInvoice.invoiceNo}
                </strong>
              </p>
              <p className="text-zinc-500">
                Date & Time:{' '}
                <strong className="text-zinc-900 dark:text-white">
                  {completedInvoice.date} {completedInvoice.time}
                </strong>
              </p>
              <p className="text-zinc-500">
                Payment:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {completedInvoice.paymentType}
                </strong>
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-700 text-zinc-500 font-bold uppercase text-[10px]">
                  <th className="py-2 pr-2">SN</th>
                  <th className="py-2">Item Description</th>
                  <th className="py-2">HS/SKU</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-zinc-200 dark:divide-zinc-800">
                {completedInvoice.items.map((it, idx) => (
                  <tr key={idx} className="text-zinc-800 dark:text-zinc-200">
                    <td className="py-2.5 pr-2 font-mono text-zinc-400">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 font-medium">{it.description}</td>
                    <td className="py-2.5 font-mono text-zinc-400">
                      {it.hsCode}
                    </td>
                    <td className="py-2.5 text-right font-mono">
                      {it.quantity}
                    </td>
                    <td className="py-2.5 text-right font-mono">
                      Rs. {Number(it.rate).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold">
                      Rs. {Number(it.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="pt-4 border-t border-dashed border-zinc-300 dark:border-zinc-700 space-y-1.5 text-xs">
            <div className="flex justify-between text-zinc-500">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                Rs. {Number(completedInvoice.subtotal).toFixed(2)}
              </span>
            </div>
            {completedInvoice.taxAmount > 0 && (
              <div className="flex justify-between text-zinc-500">
                <span>Tax (13% VAT)</span>
                <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                  Rs. {Number(completedInvoice.taxAmount).toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-zinc-200 dark:border-zinc-700 text-sm">
              <span className="font-bold text-zinc-900 dark:text-white">
                Net Total Amount
              </span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base font-mono">
                Rs. {Number(completedInvoice.total).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center pt-4 border-t border-dashed border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-400 space-y-1">
            <p className="font-bold text-zinc-700 dark:text-zinc-300">
              Thank you for shopping with DanfeShop!
            </p>
            <p>
              For inquiries or returns, please keep this invoice number:{' '}
              <span className="font-mono font-bold text-zinc-600 dark:text-zinc-400">
                {completedInvoice.invoiceNo}
              </span>
            </p>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={handlePrint}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 transition"
          >
            <Printer className="h-4 w-4" />
            <span>Print Receipt Now</span>
          </button>
          <Link
            href="/orders"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 transition"
          >
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
            <span>View All My Orders</span>
          </Link>
          <Link
            href="/products"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 transition"
          >
            <RotateCcw className="h-4 w-4 text-zinc-400" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0 && !createdOrder) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <ShoppingBag className="mx-auto h-12 w-12 text-zinc-400" />
        <h2 className="text-2xl font-bold">Your Cart is Empty</h2>
        <p className="text-sm text-zinc-500">
          Please add items to your cart before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="inline-flex rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const shipping = totalAmount > 50 || totalAmount === 0 ? 0 : 5.0;
  const grandTotal = totalAmount + shipping;

  const onSubmit = async (data) => {
    setIsPlacingOrder(true);
    setCheckoutFormData(data);
    try {
      const formattedAddress = `${data.shippingAddress}, ${data.city}, ${data.postalCode}, ${data.country}`;

      const order = await orderApi.checkout({
        shippingAddress: formattedAddress,
      });

      const orderData = order || { id: Date.now(), totalAmount: grandTotal };
      setCreatedOrder(orderData);
      setShowPaymentModal(true);
      toast.success('Order created! Please complete payment.');
    } catch (err) {
      toast.error(err?.message || 'Failed to create order');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handlePaymentSuccess = async (paymentResult) => {
    try {
      const invoice = buildInvoiceData({
        shopName: 'DanfeShop',
        shopAddress: 'Kathmandu, Bagmati, Nepal',
        shopPhone: '+977 1-4567890',
        invoiceNo: `INV-${createdOrder?.id || Date.now()}`,
        invoiceNumber: `INV-${createdOrder?.id || Date.now()}`,
        clientName:
          checkoutFormData?.fullName || user?.fullName || 'Valued Customer',
        clientPhone:
          checkoutFormData?.phone || user?.phone || '+977 98XXXXXXXX',
        clientAddress: checkoutFormData
          ? `${checkoutFormData.shippingAddress}, ${checkoutFormData.city}, ${checkoutFormData.country}`
          : 'Kathmandu, Nepal',
        paymentType: paymentResult?.paymentMethod || 'Online Payment (Verified)',
        items: items.map((it) => ({
          description: it.product?.name || it.name || 'Product Item',
          hsCode: it.product?.sku || it.sku || 'ECOM-SKU',
          quantity: it.quantity || 1,
          rate: it.unitPrice || it.product?.price || it.price || 0,
          amount:
            (it.unitPrice || it.product?.price || it.price || 0) *
            (it.quantity || 1),
        })),
        subtotal: totalAmount,
        taxAmount: totalAmount * 0.13,
        total: grandTotal,
        panNumber: '601234567',
      });

      setCompletedInvoice(invoice);
      setShowPaymentModal(false);

      await clearCart();
      await refetchCart();
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      toast.success('🎉 Payment successful! Here is your official receipt.');
    } catch (err) {
      console.error('Failed to generate bill after payment:', err);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Checkout
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Enter your delivery details and verify your payment
          </p>
        </div>

        <Link
          href="/cart"
          className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Cart
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Shipping Form */}
        <div className="lg:col-span-2 space-y-6">
          <form
            id="checkout-form"
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 space-y-6 shadow-sm"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-bold text-base text-zinc-900 dark:text-white">
                Shipping Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Recipient Full Name
                </label>
                <input
                  type="text"
                  required
                  {...register('fullName', { required: 'Name is required' })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  {...register('email', { required: 'Email is required' })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+977 98XXXXXXXX"
                  {...register('phone', { required: 'Phone is required' })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  id="shipping-address-input"
                  required
                  placeholder="123 Main St, Apartment 4B"
                  {...register('shippingAddress', {
                    required: 'Street address is required',
                  })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  City
                </label>
                <input
                  type="text"
                  required
                  {...register('city', { required: 'City is required' })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Postal / ZIP Code
                </label>
                <input
                  type="text"
                  required
                  {...register('postalCode', {
                    required: 'Postal Code is required',
                  })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  required
                  {...register('country', { required: 'Country is required' })}
                  className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 p-2.5 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="submit"
                disabled={isPlacingOrder}
                id="place-order-btn"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 transition"
              >
                {isPlacingOrder ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating Order...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    <span>Proceed to Payment</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Order Review Sidebar */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-zinc-900 dark:text-white pb-3 border-b border-zinc-100 dark:border-zinc-800">
              Items in Order ({items.length})
            </h3>

            <div className="max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800 space-y-2">
              {items.map((item) => {
                const product = item.product || {};
                const price =
                  item.unitPrice || product.price || item.price || 0;
                return (
                  <div
                    key={item.id}
                    className="pt-2 flex items-center justify-between text-xs"
                  >
                    <div className="truncate max-w-44">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {product.name || 'Product'}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-zinc-900 dark:text-white font-mono">
                      {formatCurrency(price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              <div className="flex justify-between text-zinc-500">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900 dark:text-white font-mono">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Shipping</span>
                <span className="font-semibold text-zinc-900 dark:text-white font-mono">
                  {shipping === 0 ? 'FREE' : formatCurrency(shipping)}
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex justify-between text-sm">
                <span className="font-bold text-zinc-900 dark:text-white">
                  Total
                </span>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base font-mono">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 text-[11px] text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Safe SSL checkout powered by .NET 10 API</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Processing Modal */}
      {showPaymentModal && createdOrder && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          orderId={createdOrder.id || createdOrder.orderId || 1}
          amount={createdOrder.totalAmount || grandTotal}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
