'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { CreditCard, Lock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import api from '@/lib/api';

export default function MockPaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-[80vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>}>
      <MockPaymentContent />
    </Suspense>
  );
}

function MockPaymentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = searchParams.get('orderId') || '';
  const amount = searchParams.get('amount') || '0';
  const callbackUrl = searchParams.get('callback') || '/bookings';

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [result, setResult] = useState<'success' | 'failure' | null>(null);

  const processPayment = useMutation({
    mutationFn: async () => {
      const res = await api.post('/mock/payment/process', {
        orderId,
        amount: parseFloat(amount),
        cardNumber: cardNumber.replace(/\s/g, ''),
        expiry,
        cvv,
        cardName,
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      setResult('success');
      setTimeout(() => {
        const separator = callbackUrl.includes('?') ? '&' : '?';
        router.push(
          `${callbackUrl}${separator}paymentId=${data.paymentId}&status=success&orderId=${orderId}`
        );
      }, 2000);
    },
    onError: () => {
      setResult('failure');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processPayment.mutate();
  };

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 2) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  if (result === 'success') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 animate-fade-in">
        <div className="glass-card w-full max-w-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-400/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-xl font-bold mb-2">Payment Successful</h1>
          <p className="text-text-secondary text-sm mb-4">
            Your payment of ₹{parseFloat(amount).toFixed(2)} has been processed.
          </p>
          <p className="text-text-muted text-xs">Redirecting back...</p>
        </div>
      </div>
    );
  }

  if (result === 'failure') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 animate-fade-in">
        <div className="glass-card w-full max-w-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-400/10 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-8 h-8 text-red-400" />
          </div>
          <h1 className="text-xl font-bold mb-2">Payment Failed</h1>
          <p className="text-text-secondary text-sm mb-6">
            Your payment could not be processed. Please try again.
          </p>
          <button
            onClick={() => setResult(null)}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors text-sm"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="glass-card p-6 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-muted flex items-center justify-center">
                <Lock className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-xs text-text-muted">CourtSync Mock Payment</p>
                <p className="text-sm font-medium text-text-primary">Secure Checkout</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-text-muted">Amount</p>
              <p className="text-lg font-bold gradient-text">₹{parseFloat(amount).toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Card Form */}
        <div className="glass-card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Card Number</label>
              <div className="relative">
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors pr-10"
                  placeholder="4111 1111 1111 1111"
                  required
                />
                <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Cardholder Name</label>
              <input
                type="text"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                placeholder="John Doe"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Expiry</label>
                <input
                  type="text"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="MM/YY"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">CVV</label>
                <input
                  type="password"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                  placeholder="123"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={processPayment.isPending}
              className="w-full py-3 bg-accent hover:bg-accent-hover text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 neon-glow"
            >
              {processPayment.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Lock className="w-4 h-4" /> Pay ₹{parseFloat(amount).toFixed(2)}
                </>
              )}
            </button>
          </form>

          {/* Test cards */}
          <div className="mt-6 p-4 rounded-lg bg-bg-tertiary border border-border">
            <p className="text-xs text-text-muted mb-2 font-medium">Test Cards:</p>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setCardNumber('4111 1111 1111 1111');
                  setCardName('Test User');
                  setExpiry('12/28');
                  setCvv('123');
                }}
                className="block w-full text-left px-3 py-1.5 rounded text-xs text-text-secondary hover:bg-bg-elevated transition-colors"
              >
                <span className="text-emerald-400 font-medium">Success:</span> 4111 1111 1111 1111
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardNumber('4000 0000 0000 0002');
                  setCardName('Test User');
                  setExpiry('12/28');
                  setCvv('123');
                }}
                className="block w-full text-left px-3 py-1.5 rounded text-xs text-text-secondary hover:bg-bg-elevated transition-colors"
              >
                <span className="text-red-400 font-medium">Failure:</span> 4000 0000 0000 0002
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
