'use client';

import { Loader2 } from 'lucide-react';

interface SkeletonCardProps {
  count?: number;
  className?: string;
}

export default function SkeletonCard({ count = 1, className = '' }: SkeletonCardProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="glass-card p-6 flex items-center justify-center min-h-[120px]"
        >
          <Loader2 className="w-6 h-6 text-text-muted animate-spin" />
        </div>
      ))}
    </div>
  );
}
