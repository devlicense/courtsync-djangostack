'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useNotificationStore } from '@/stores/notification-store';
import { cn } from '@/lib/utils';
import {
  Menu, X, Bell, User, LogOut, ChevronDown,
  LayoutDashboard, Settings, Wallet, Search
} from 'lucide-react';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    router.push('/');
  };
  const { unreadCount } = useNotificationStore();
  const [profileOpen, setProfileOpen] = useState(false);

  const navLinks = [
    { href: '/venues', label: 'Venues' },
    { href: '/search', label: 'Search' },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <nav className="glass-nav sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center">
              <span className="text-white font-bold text-sm">CS</span>
            </div>
            <span className="text-xl font-bold gradient-text hidden sm:block">
              CourtSync
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive(link.href)
                    ? 'text-accent bg-accent-muted'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                {/* Notifications */}
                <Link
                  href="/notifications"
                  className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-error rounded-full text-[10px] font-bold flex items-center justify-center text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Profile dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-bg-tertiary transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-bg-tertiary border border-border flex items-center justify-center">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <User className="w-4 h-4 text-text-secondary" />
                      )}
                    </div>
                    <span className="text-sm font-medium text-text-primary">{user.name.split(' ')[0]}</span>
                    <ChevronDown className="w-4 h-4 text-text-muted" />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 glass-card p-2 animate-fade-in">
                      <div className="px-3 py-2 border-b border-border mb-2">
                        <p className="text-sm font-medium">{user.name}</p>
                        <p className="text-xs text-text-muted">{user.email}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-accent-muted text-accent">
                          {user.role}
                        </span>
                      </div>
                      <Link href="/dashboard" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors">
                        <LayoutDashboard className="w-4 h-4" /> Dashboard
                      </Link>
                      {user.role === 'owner' && (
                        <Link href="/owner/dashboard" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors">
                          <LayoutDashboard className="w-4 h-4" /> Owner Dashboard
                        </Link>
                      )}
                      {user.role === 'admin' && (
                        <Link href="/admin/dashboard" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors">
                          <LayoutDashboard className="w-4 h-4" /> Admin Panel
                        </Link>
                      )}
                      <Link href="/profile" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors">
                        <Settings className="w-4 h-4" /> Profile
                      </Link>
                      <Link href="/wallet" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors">
                        <Wallet className="w-4 h-4" /> Wallet
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-error/10 rounded-lg w-full transition-colors"
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 text-sm font-medium bg-accent hover:bg-accent-hover text-white rounded-lg transition-colors neon-glow"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-text-secondary hover:bg-bg-tertiary"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border animate-slide-up">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'block px-3 py-2 rounded-lg text-sm',
                  isActive(link.href) ? 'text-accent bg-accent-muted' : 'text-text-secondary hover:bg-bg-tertiary'
                )}
              >
                {link.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link href="/dashboard" className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-bg-tertiary">Dashboard</Link>
                <Link href="/bookings" className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-bg-tertiary">My Bookings</Link>
                {user?.role === 'owner' && (
                  <Link href="/owner/dashboard" className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-bg-tertiary">Owner Dashboard</Link>
                )}
                {user?.role === 'admin' && (
                  <Link href="/admin/dashboard" className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-bg-tertiary">Admin Panel</Link>
                )}
                <Link href="/notifications" className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-bg-tertiary">
                  Notifications {unreadCount > 0 && `(${unreadCount})`}
                </Link>
                <button onClick={handleLogout} className="block w-full text-left px-3 py-2 rounded-lg text-sm text-error hover:bg-error/10">
                  Sign Out
                </button>
              </>
            ) : (
              <div className="pt-2 flex gap-2">
                <Link href="/login" className="flex-1 text-center px-3 py-2 rounded-lg text-sm text-text-secondary border border-border">Sign In</Link>
                <Link href="/signup" className="flex-1 text-center px-3 py-2 rounded-lg text-sm bg-accent text-white">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
