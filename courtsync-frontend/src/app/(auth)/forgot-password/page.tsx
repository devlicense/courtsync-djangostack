'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForgotPassword } from '@/hooks/use-auth';
import { ArrowLeft, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const forgotPassword = useForgotPassword();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    forgotPassword.mutate(email);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 animate-fade-in">
      <div className="glass-card w-full max-w-md p-8">
        <Link href="/login" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text-secondary mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to login
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Forgot Password</h1>
          <p className="text-text-secondary text-sm">Enter your email to receive a reset link</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-bg-tertiary border border-border rounded-lg text-text-primary placeholder-text-muted focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-colors"
              placeholder="you@example.com"
              required
            />
          </div>

          <button
            type="submit"
            disabled={forgotPassword.isPending}
            className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {forgotPassword.isPending ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Mail className="w-4 h-4" /> Send Reset Link
              </>
            )}
          </button>
        </form>

        {forgotPassword.isSuccess && (
          <div className="mt-4 p-4 rounded-lg bg-success/10 border border-success/20 text-success text-sm">
            Check the <Link href="/mock/emails" className="underline font-medium">Mock Email Dashboard</Link> for your reset link.
          </div>
        )}
      </div>
    </div>
  );
}
