'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, Flag, MessageSquare, User } from 'lucide-react';
import api from '@/lib/api';
import type { ApiResponse, Review } from '@/types';

export default function VenueReviewsPage() {
  const params = useParams();
  const venueId = params.id as string;
  const queryClient = useQueryClient();

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['venueReviews', venueId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Review[]>>(`/venues/${venueId}/reviews`);
      return res.data.data.reviews;
    },
  });

  const flagReview = useMutation({
    mutationFn: async ({ reviewId, reason }: { reviewId: string; reason: string }) => {
      const res = await api.post(`/reviews/${reviewId}/flag`, { reason });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venueReviews', venueId] });
    },
  });

  const handleFlag = (reviewId: string) => {
    const reason = prompt('Reason for flagging this review:');
    if (reason) {
      flagReview.mutate({ reviewId, reason });
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-text-muted'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Venue Reviews</h1>
        <p className="text-text-secondary text-sm mt-1">
          {reviews ? `${reviews.length} review${reviews.length !== 1 ? 's' : ''}` : 'Loading...'}
        </p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="glass-card p-6 animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-bg-tertiary" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-bg-tertiary rounded" />
                  <div className="h-3 w-24 bg-bg-tertiary rounded" />
                  <div className="h-4 w-full bg-bg-tertiary rounded mt-3" />
                  <div className="h-4 w-3/4 bg-bg-tertiary rounded" />
                </div>
              </div>
            </div>
          ))
        ) : reviews && reviews.length > 0 ? (
          reviews.map((review) => (
            <div
              key={review._id}
              className={`glass-card p-6 ${review.isFlagged ? 'border-yellow-400/30' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-text-muted" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <p className="text-sm font-medium text-text-primary">
                        {typeof review.user === 'object' ? review.user.name : 'Anonymous'}
                      </p>
                      {review.isFlagged && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-400/10 text-yellow-400">
                          Flagged
                        </span>
                      )}
                    </div>
                    {renderStars(review.rating)}
                    <p className="text-sm text-text-secondary mt-3 leading-relaxed">
                      {review.comment}
                    </p>
                    <p className="text-xs text-text-muted mt-2">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {!review.isFlagged && (
                  <button
                    onClick={() => handleFlag(review._id)}
                    disabled={flagReview.isPending}
                    className="flex-shrink-0 p-2 rounded-lg text-text-muted hover:text-yellow-400 hover:bg-yellow-400/10 transition-colors"
                    title="Flag as inappropriate"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="glass-card p-12 text-center">
            <MessageSquare className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary text-sm">No reviews yet</p>
            <p className="text-text-muted text-xs mt-1">Reviews will appear once players book and rate your venue</p>
          </div>
        )}
      </div>
    </div>
  );
}
