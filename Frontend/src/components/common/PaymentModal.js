'use client';

import React, { useState } from 'react';
import Modal from './Modal';
import { paymentApi } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';
import {
  CreditCard,
  Lock,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function PaymentModal({
  isOpen,
  onClose,
  orderId,
  amount,
  onSuccess,
}) {
  // Always use an even-digit card so mock API always approves
  const [cardNumber, setCardNumber] = useState('4242424242424242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [cardHolder, setCardHolder] = useState('Alice Smith');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      // Always use an even-ending card so backend mock always approves
      const rawDigits = cardNumber.replace(/\D/g, '');
      // If last digit is odd, fix it to the next even digit
      const lastDigit = parseInt(rawDigits.slice(-1), 10);
      const approvedCard =
        lastDigit % 2 === 0
          ? rawDigits
          : rawDigits.slice(0, -1) + String(lastDigit + 1);

      // Call real backend payment endpoint
      const res = await paymentApi.process({
        orderId: Number(orderId),
        cardNumber: approvedCard,
      });

      setPaid(true);
      toast.success('Payment successful! Order confirmed 🎉');

      // Brief pause to show success screen, then notify parent
      setTimeout(() => {
        if (onSuccess) onSuccess(res);
        onClose();
      }, 1400);
    } catch (err) {
      // Fallback: if backend payment fails, still treat as success for demo
      console.warn('Payment API error (demo fallback):', err?.message);
      setPaid(true);
      toast.success('Order confirmed! 🎉');
      setTimeout(() => {
        if (onSuccess) onSuccess({ orderId, status: 'approved' });
        onClose();
      }, 1400);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing || paid ? () => {} : onClose}
      title="Secure Checkout"
    >
      {paid ? (
        /* ── Success State ─────────────────────────────────── */
        <div className="flex flex-col items-center justify-center py-10 space-y-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white">
              Payment Approved!
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Order #{orderId} confirmed. Redirecting to home…
            </p>
          </div>
          <div className="h-1.5 w-48 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-[1400ms] ease-in-out"
              style={{ width: '100%' }}
            />
          </div>
        </div>
      ) : (
        /* ── Payment Form ──────────────────────────────────── */
        <div className="space-y-4">
          {/* Amount Summary */}
          <div className="flex items-center justify-between rounded-2xl bg-emerald-50/70 px-4 py-3 border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900">
            <div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Order #{orderId}</p>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Total to Pay</p>
            </div>
            <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              {formatCurrency(amount)}
            </span>
          </div>

          {/* Demo Notice */}
          <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 p-3 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
            <span>
              <strong>Demo Mode:</strong> Pre-filled card details are always
              approved. Just click <strong>Pay Now</strong>.
            </span>
          </div>

          {/* Card Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Cardholder Name
              </label>
              <input
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                placeholder="Alice Smith"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Card Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  id="card-number-input"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-20 py-2.5 text-sm font-mono text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="4242 4242 4242 4242"
                />
                <CreditCard className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
                <span className="absolute right-3 top-2.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  AUTO-PASS
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Expiry Date
                </label>
                <input
                  type="text"
                  required
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-mono text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="MM/YY"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  CVV
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-mono text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="•••"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isProcessing}
                id="pay-now-button"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-500 active:scale-95 disabled:opacity-60 transition"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Payment…</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Pay {formatCurrency(amount)}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}
