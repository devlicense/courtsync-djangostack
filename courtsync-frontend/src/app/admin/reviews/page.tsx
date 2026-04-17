'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Flag, CheckCircle, EyeOff, Star, User, MessageSquare } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, Review } from '@/types';

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['flaggedReviews'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Review[]>>('/admin/reviews?flagged=true');
      return res.data.data;
    },
  });

  const approveReview = useMutation({
    mutationFn: async (reviewId: string) => {
      const res = await api.put(`/admin/reviews/${reviewId}/approve`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flaggedReviews'] });
    },
  });

  const hideReview = useMutation({
    mutationFn: async (reviewId: string) => {
      const res = await api.put(`/admin/reviews/${reviewId}/hide`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flaggedReviews'] });
    },
  });

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${
            star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-text-muted'
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Review Moderation</h1>
        <p className="text-text-secondary text-sm mt-1">
          Manage flagged and reported reviews
        </p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="glass-card p-6 animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-bg-tertiary" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 bg-bg-tertiary rounded" />
                  <div className="h-3 w-20 bg-bg-tertiary rounded" />
                  <div className="h-4 w-full bg-bg-tertiary rounded mt-3" />
                </div>
              </div>
            </div>
          ))
        ) : reviews && reviews.length > 0 ? (
          reviews.map((review) => (
            <div key={review._id} className="glass-card p-6 border-yellow-400/20">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-text-muted" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="text-sm font-medium text-text-primary">
                      {typeof review.user === 'object' ? review.user.name : 'Unknown User'}
                    </p>
                    {renderStars(review.rating)}
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-400/10 text-yellow-400">
                      <Flag className="w-3 h-3 inline mr-1" />
                      Flagged
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mb-2">
                    Venue: {typeof review.venue === 'object' ? review.venue.name : review.venue}
                  </p>
                  <p className="text-sm text-text-secondary leading-relaxed mb-2">
                    {review.comment}
                  </p>
                  {review.flagReason && (
                    <p className="text-xs text-yellow-400 mb-3">
                      Flag reason: {review.flagReason}
                    </p>
                  )}
                  <p className="text-xs text-text-muted mb-4">
                    {new Date(review.createdAt).toLocaleString()}
                  </p>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => approveReview.mutate(review._id)}
                      disabled={approveReview.isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-400/10 text-emerald-400 text-sm font-medium hover:bg-emerald-400/20 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => hideReview.mutate(review._id)}
                      disabled={hideReview.isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-400/10 text-red-400 text-sm font-medium hover:bg-red-400/20 transition-colors disabled:opacity-50"
                    >
                      <EyeOff className="w-4 h-4" /> Hide
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-card p-12 text-center">
            <MessageSquare className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No flagged reviews</p>
            <p className="text-text-muted text-xs mt-1">All reviews are in good standing</p>
          </div>
        )}
      </div>
    </div>
  );
}
