import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-border bg-bg-secondary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center">
                <span className="text-white font-bold text-sm">CS</span>
              </div>
              <span className="text-xl font-bold gradient-text">CourtSync</span>
            </div>
            <p className="text-text-muted text-sm max-w-md">
              The premium badminton court booking platform. Find, book, and play at the best venues near you.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold text-text-primary mb-3">Platform</h4>
            <div className="space-y-2">
              <Link href="/venues" className="block text-sm text-text-muted hover:text-text-secondary transition-colors">Browse Venues</Link>
              <Link href="/search" className="block text-sm text-text-muted hover:text-text-secondary transition-colors">Search</Link>
              <Link href="/dashboard" className="block text-sm text-text-muted hover:text-text-secondary transition-colors">Dashboard</Link>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-text-primary mb-3">Support</h4>
            <div className="space-y-2">
              <Link href="/mock/emails" className="block text-sm text-text-muted hover:text-text-secondary transition-colors">Email Dashboard</Link>
              <Link href="/mock/payment" className="block text-sm text-text-muted hover:text-text-secondary transition-colors">Test Payments</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-text-muted">
            &copy; {new Date().getFullYear()} CourtSync by DevLicense. Built for learning.
          </p>
          <p className="text-xs text-text-muted">
            A <span className="text-accent">DevLicense</span> project
          </p>
        </div>
      </div>
    </footer>
  );
}
