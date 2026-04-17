'use client';

import Link from 'next/link';
import { ArrowRight, MapPin, Calendar, Shield, Zap, Star, Users } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuthStore();
  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.15),_transparent_50%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border-accent bg-accent-muted text-accent text-sm font-medium mb-8">
              <Zap className="w-4 h-4" />
              Now Live — Book your first court today
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight mb-6">
              Book Badminton Courts{' '}
              <span className="gradient-text">Effortlessly</span>
            </h1>

            <p className="text-lg text-text-secondary mb-10 max-w-2xl mx-auto leading-relaxed">
              Discover, book, and play at premium badminton venues near you.
              Real-time availability, instant confirmations, and seamless payments.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/venues"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-accent hover:bg-accent-hover text-white font-semibold rounded-xl transition-all neon-glow hover:scale-[1.02]"
              >
                Browse Venues <ArrowRight className="w-5 h-5" />
              </Link>
              {isAuthenticated ? (
                <Link
                  href={user?.role === 'admin' ? '/admin/dashboard' : user?.role === 'owner' ? '/owner/dashboard' : '/dashboard'}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 border border-border hover:border-accent text-text-primary font-semibold rounded-xl transition-all hover:bg-bg-tertiary"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 border border-border hover:border-accent text-text-primary font-semibold rounded-xl transition-all hover:bg-bg-tertiary"
                >
                  Create Account
                </Link>
              )}
            </div>

            <div className="grid grid-cols-3 gap-8 mt-16 pt-8 border-t border-border max-w-lg mx-auto">
              {[
                { val: '10+', label: 'Venues' },
                { val: '30+', label: 'Courts' },
                { val: '500+', label: 'Players' },
              ].map((s) => (
                <div key={s.label}>
                  <div className="text-2xl font-bold text-accent">{s.val}</div>
                  <div className="text-xs text-text-muted mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-bg-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-text-secondary max-w-lg mx-auto">Book a court in under 2 minutes.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: MapPin, title: 'Find a Venue', desc: 'Search by location, amenities, price, or rating. View real-time slot availability.', step: '01' },
              { icon: Calendar, title: 'Pick a Slot', desc: 'Choose your preferred date, time, and court. Lock your slot with one click.', step: '02' },
              { icon: Shield, title: 'Pay & Play', desc: 'Complete payment securely. Receive instant confirmation and QR code receipt.', step: '03' },
            ].map((item) => (
              <div key={item.step} className="glass-card glass-card-hover p-8 relative group cursor-default">
                <span className="absolute top-4 right-4 text-5xl font-black text-accent/5 group-hover:text-accent/10 transition-colors">{item.step}</span>
                <div className="w-12 h-12 rounded-xl bg-accent-muted flex items-center justify-center mb-5">
                  <item.icon className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Built for Players & Venue Owners</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Calendar, title: 'Real-time Slots', desc: 'Live availability updates. No double-bookings.' },
              { icon: Star, title: 'Reviews & Ratings', desc: 'Honest reviews from verified players.' },
              { icon: Users, title: 'Split Payments', desc: 'Split costs with up to 3 friends.' },
              { icon: MapPin, title: 'Map Search', desc: 'Find venues near you with interactive maps.' },
              { icon: Shield, title: 'Secure Payments', desc: 'HMAC-verified mock payment gateway.' },
              { icon: Zap, title: 'Recurring Bookings', desc: 'Book weekly slots in one go.' },
            ].map((item) => (
              <div key={item.title} className="glass-card p-6 hover:border-accent/20 transition-colors">
                <item.icon className="w-5 h-5 text-accent mb-3" />
                <h3 className="font-semibold mb-1.5">{item.title}</h3>
                <p className="text-sm text-text-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-bg-secondary">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">{isAuthenticated ? 'Ready to Book?' : 'Ready to Play?'}</h2>
          <p className="text-text-secondary mb-8">{isAuthenticated ? 'Browse venues and book your next court.' : 'Join CourtSync today and start booking courts near you.'}</p>
          <Link
            href={isAuthenticated ? '/venues' : '/signup'}
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-accent hover:bg-accent-hover text-white font-semibold rounded-xl transition-all neon-glow"
          >
            {isAuthenticated ? 'Browse Venues' : 'Get Started Free'} <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
