'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Wallet, Plus, ArrowUpRight, ArrowDownLeft, CreditCard, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse } from '@/types';

interface WalletData {
  balance: number;
  transactions: {
    _id: string;
    type: 'credit' | 'debit';
    amount: number;
    description: string;
    createdAt: string;
  }[];
}

export default function WalletPage() {
  const queryClient = useQueryClient();
  const [topUpAmount, setTopUpAmount] = useState('');
  const [showTopUp, setShowTopUp] = useState(false);

  const { data: wallet, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<WalletData>>('/wallet');
      return res.data.data;
    },
  });

  const topUp = useMutation({
    mutationFn: async (amount: number) => {
      const res = await api.post<ApiResponse<WalletData>>('/wallet/topup', { amount });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      setTopUpAmount('');
      setShowTopUp(false);
    },
  });

  const handleTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);
    if (amount > 0) {
      topUp.mutate(amount);
    }
  };

  const presetAmounts = [100, 250, 500, 1000];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Wallet</h1>
        <p className="text-text-secondary text-sm mt-1">Manage your CourtSync balance</p>
      </div>

      {/* Balance Card */}
      <div className="glass-card p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-accent-muted flex items-center justify-center">
              <Wallet className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">Available Balance</p>
              <p className="text-3xl font-bold gradient-text">
                {isLoading ? '...' : `₹${(wallet?.balance ?? 0).toFixed(2)}`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowTopUp(!showTopUp)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-xl transition-all text-sm"
          >
            <Plus className="w-4 h-4" /> Top Up
          </button>
        </div>
      </div>

      {/* Top Up Form */}
      {showTopUp && (
        <div className="glass-card p-6 mb-8 animate-slide-up">
          <h2 className="text-lg font-semibold mb-4">Add Money</h2>
          <form onSubmit={handleTopUp} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Amount (₹)</label>
              <input
                type="number"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
                placeholder="Enter amount"
                min="1"
                required
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {presetAmounts.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setTopUpAmount(amount.toString())}
                  className="px-4 py-2 rounded-lg bg-bg-tertiary border border-border text-sm text-text-secondary hover:border-accent hover:text-accent transition-colors"
                >
                  ₹{amount}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={topUp.isPending}
                className="flex-1 py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {topUp.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" /> Add Money
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowTopUp(false)}
                className="px-5 py-2.5 border border-border rounded-lg text-text-secondary hover:bg-bg-tertiary transition-colors text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction History */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-6">Transaction History</h2>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-4 p-4 rounded-lg bg-bg-tertiary">
                <div className="w-10 h-10 rounded-lg bg-bg-elevated" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 bg-bg-elevated rounded" />
                  <div className="h-3 w-24 bg-bg-elevated rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : wallet?.transactions && wallet.transactions.length > 0 ? (
          <div className="space-y-3">
            {wallet.transactions.map((tx) => (
              <div
                key={tx._id}
                className="flex items-center gap-4 p-4 rounded-lg bg-bg-tertiary"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    tx.type === 'credit' ? 'bg-emerald-400/10' : 'bg-red-400/10'
                  }`}
                >
                  {tx.type === 'credit' ? (
                    <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 text-red-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary">{tx.description}</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {new Date(tx.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <p
                  className={`text-sm font-semibold ${
                    tx.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Wallet className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No transactions yet</p>
            <p className="text-text-muted text-xs mt-1">Top up your wallet to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
